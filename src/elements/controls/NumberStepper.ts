// src/elements/controls/NumberStepper.ts
import type { BoundedValueControl, ColorValue, ControlSize } from '../../contracts.ts';
import { attachPointerAbortListener } from '../../interactions/PointerSession.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createNumberInput } from '../basic/Input.ts';
import { createSvgNode } from '../basic/Svg.ts';

export interface NumberStepperOptions {
    id?: string;
    name?: string;
    value: number;
    minimum?: number;
    maximum?: number;
    step?: number;
    size?: ControlSize;
    placeholder?: string;
    textAlign?: 'left' | 'center' | 'right';
    disabled?: boolean;
    color?: ColorValue;
    ariaLabel?: string;
    className?: string;
    onChange?: (value: number) => void;
}

export interface NumberStepperHandle extends BoundedValueControl<HTMLDivElement> {
    readonly inputElement: HTMLInputElement;
}

function computeStepPrecision(step: number): number {
    if (!Number.isFinite(step) || step <= 0 || Number.isInteger(step)) return 0;
    const text = step.toString();
    const decimalIndex = text.indexOf('.');
    return decimalIndex >= 0 ? Math.min(4, text.length - decimalIndex - 1) : 0;
}

export function createNumberStepper(options: NumberStepperOptions): NumberStepperHandle {
    const size = options.size ?? 'md';
    let currentMinimum = options.minimum ?? -Infinity;
    let currentMaximum = options.maximum ?? Infinity;
    let currentValue = options.value;

    const containerElement = document.createElement('div');
    containerElement.className = options.className
        ? `ui-number-stepper ui-number-stepper--${size} ${options.className}`
        : `ui-number-stepper ui-number-stepper--${size}`;
    if (options.color) setElementColor(containerElement, options.color);

    const inputElement = createNumberInput({
        id: options.id,
        name: options.name,
        value: options.value,
        minimum: options.minimum,
        maximum: options.maximum,
        step: options.step,
        size,
        placeholder: options.placeholder,
        textAlign: options.textAlign,
        disabled: options.disabled,
        ariaLabel: options.ariaLabel,
        onChange: (parsedValue: number): void => {
            currentValue = parsedValue;
            options.onChange?.(parsedValue);
        }
    });

    const formatForStep = (rawValue: number, activeStep: number): string => {
        const decimals = computeStepPrecision(activeStep);
        return decimals > 0 ? rawValue.toFixed(decimals) : Math.round(rawValue).toString();
    };

    const applyDeltaStep = (direction: 1 | -1, isFine: boolean, isCoarse: boolean): void => {
        if (inputElement.disabled) return;
        const baseStep = parseFloat(inputElement.step) || options.step || 1;
        const multiplier = isFine ? 0.1 : (isCoarse ? 10 : 1);
        const parsedCurrent = parseFloat(inputElement.value);
        const safeCurrent = Number.isNaN(parsedCurrent) ? currentValue : parsedCurrent;

        let nextValue = safeCurrent + (baseStep * multiplier * direction);
        if (Number.isFinite(currentMinimum) && nextValue < currentMinimum) nextValue = currentMinimum;
        if (Number.isFinite(currentMaximum) && nextValue > currentMaximum) nextValue = currentMaximum;

        const effectiveStep = baseStep * multiplier;
        const decimals = computeStepPrecision(effectiveStep);
        const roundedValue = decimals > 0 ? parseFloat(nextValue.toFixed(decimals)) : Math.round(nextValue);

        currentValue = roundedValue;
        inputElement.value = formatForStep(roundedValue, effectiveStep);
        options.onChange?.(roundedValue);
    };

    const railElement = document.createElement('div');
    railElement.className = 'ui-stepper-rail';

    const cleanupCallbacks: (() => void)[] = [];

    const createStepButton = (
        direction: 1 | -1,
        ariaLabel: string,
        pathData: string
    ): HTMLButtonElement => {
        const stepButton = document.createElement('button');
        stepButton.type = 'button';
        stepButton.tabIndex = -1;
        stepButton.disabled = Boolean(options.disabled);
        stepButton.className = 'ui-stepper-button';
        stepButton.setAttribute('aria-label', ariaLabel);
        stepButton.appendChild(
            createSvgNode({
                tag: 'svg',
                attributes: {
                    width: 7,
                    height: 5,
                    viewBox: '0 0 8 5',
                    fill: 'none',
                    stroke: 'currentColor',
                    'stroke-width': 1.6,
                    'stroke-linecap': 'round',
                    'stroke-linejoin': 'round',
                    'aria-hidden': 'true'
                },
                children: [createSvgNode({ tag: 'path', attributes: { d: pathData } })]
            })
        );

        let holdTimeoutId: ReturnType<typeof setTimeout> | null = null;
        let repeatIntervalId: ReturnType<typeof setInterval> | null = null;
        let detachAbort: (() => void) | null = null;

        const stopRepeating = (): void => {
            detachAbort?.();
            detachAbort = null;
            if (holdTimeoutId !== null) {
                clearTimeout(holdTimeoutId);
                holdTimeoutId = null;
            }
            if (repeatIntervalId !== null) {
                clearInterval(repeatIntervalId);
                repeatIntervalId = null;
            }
        };

        const handlePointerDown = (event: PointerEvent): void => {
            if (event.button !== 0 || stepButton.disabled) return;
            event.preventDefault();
            event.stopPropagation();

            const isFine = event.shiftKey;
            const isCoarse = event.altKey || event.ctrlKey || event.metaKey;
            stopRepeating();
            applyDeltaStep(direction, isFine, isCoarse);
            detachAbort = attachPointerAbortListener(stopRepeating);

            holdTimeoutId = setTimeout((): void => {
                repeatIntervalId = setInterval((): void => {
                    if (!stepButton.isConnected) {
                        stopRepeating();
                        return;
                    }
                    applyDeltaStep(direction, isFine, isCoarse);
                }, 75);
            }, 320);
        };

        stepButton.addEventListener('pointerdown', handlePointerDown);
        stepButton.addEventListener('pointerup', stopRepeating);
        stepButton.addEventListener('pointerleave', stopRepeating);
        stepButton.addEventListener('pointercancel', stopRepeating);

        cleanupCallbacks.push((): void => {
            stopRepeating();
            stepButton.removeEventListener('pointerdown', handlePointerDown);
            stepButton.removeEventListener('pointerup', stopRepeating);
            stepButton.removeEventListener('pointerleave', stopRepeating);
            stepButton.removeEventListener('pointercancel', stopRepeating);
        });

        return stepButton;
    };

    const incrementButton = createStepButton(1, 'Increment value', 'M1 4L4 1L7 4');
    const decrementButton = createStepButton(-1, 'Decrement value', 'M1 1L4 4L7 1');

    railElement.append(incrementButton, decrementButton);
    containerElement.append(inputElement, railElement);

    return {
        element: containerElement,
        inputElement,
        getValue: (): number => currentValue,
        setValue: (value: number): void => {
            let clampedValue = value;
            if (Number.isFinite(currentMinimum) && clampedValue < currentMinimum) clampedValue = currentMinimum;
            if (Number.isFinite(currentMaximum) && clampedValue > currentMaximum) clampedValue = currentMaximum;
            currentValue = clampedValue;
            const baseStep = parseFloat(inputElement.step) || options.step || 1;
            inputElement.value = formatForStep(clampedValue, baseStep);
        },
        getBounds: () => ({ minimum: currentMinimum, maximum: currentMaximum }),
        setBounds: (minimum: number, maximum: number): void => {
            currentMinimum = minimum;
            currentMaximum = maximum;
            if (Number.isFinite(minimum)) inputElement.min = minimum.toString();
            if (Number.isFinite(maximum)) inputElement.max = maximum.toString();
        },
        setDisabled: (disabled: boolean): void => {
            inputElement.disabled = disabled;
            incrementButton.disabled = disabled;
            decrementButton.disabled = disabled;
        },
        dispose: (): void => {
            for (let index = 0; index < cleanupCallbacks.length; index++) {
                cleanupCallbacks[index]();
            }
            containerElement.remove();
        }
    };
}