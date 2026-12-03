// src/elements/controls/Slider.ts
import type {
    BoundedValueControl,
    ColorValue,
    ControlTaper,
    LiveColorDisplay,
    LiveValueDisplay
} from '../../contracts.ts';
import { cancelFrameWrite, scheduleFrameWrite } from '../../interactions/FrameScheduler.ts';
import { createNumberFrameThrottle } from '../../interactions/FrameThrottle.ts';
import {
    isCoarseStepModifier,
    isFineStepModifier,
    resolveStepMultiplier
} from '../../interactions/Modifiers.ts';
import { clampNumber } from '../../math/FastMath.ts';
import { formatStepValue, quantizeToStep } from '../../math/StepMath.ts';
import {
    LINEAR_TAPER,
    taperedNormalizedToValue,
    valueToTaperedNormalized
} from '../../math/TaperMath.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createNumberInput } from '../basic/Input.ts';
import { createRange } from '../basic/Range.ts';

export interface SliderOptions {
    label: string;
    minimum: number;
    maximum: number;
    step: number;
    value: number;
    defaultValue?: number;
    taper?: ControlTaper;
    disabled?: boolean;
    color?: ColorValue;
    appearance?: 'default' | 'hue';
    headerPrefixNode?: HTMLElement;
    headerSuffixNode?: HTMLElement;
    footerNode?: HTMLElement;
    className?: string;
    onChange?: (value: number) => void;
    onReset?: () => void;
}

export interface SliderHandle
    extends BoundedValueControl<HTMLDivElement>, LiveValueDisplay, LiveColorDisplay {
    readonly rangeInput: HTMLInputElement;
    readonly numberInput: HTMLInputElement;
    setTaper(taper?: ControlTaper): void;
    setLiveValue(value: number | null): void;
    reset(): void;
}

export function createSlider(options: SliderOptions): SliderHandle {
    const containerElement = document.createElement('div');
    const containerClasses = ['ui-field'];
    if (options.appearance === 'hue') containerClasses.push('ui-slider--hue');
    if (options.className) containerClasses.push(options.className);
    containerElement.className = containerClasses.join(' ');
    if (options.color) setElementColor(containerElement, options.color);

    const headerRow = document.createElement('div');
    headerRow.className = 'ui-slider-header';

    const labelGroup = document.createElement('div');
    labelGroup.className = 'ui-slider-label-group';

    const liveColorSwatch = document.createElement('span');
    liveColorSwatch.className = 'ui-live-color-swatch ui-hidden';
    liveColorSwatch.setAttribute('aria-hidden', 'true');

    const labelElement = document.createElement('span');
    labelElement.className = 'ui-field-label ui-slider-reset-label';
    labelElement.textContent = options.label.toUpperCase();
    labelGroup.append(liveColorSwatch, labelElement);

    if (options.headerPrefixNode) labelGroup.appendChild(options.headerPrefixNode);

    const defaultResetValue = options.defaultValue ?? options.value;

    let currentMinimum = options.minimum;
    let currentMaximum = options.maximum;
    let currentValue = options.value;
    let currentTaper: ControlTaper = options.taper ?? LINEAR_TAPER;

    const formatReadout = (value: number): string => formatStepValue(value, options.step);

    const rangeHandle = createRange({
        minimum: currentMinimum,
        maximum: currentMaximum,
        step: options.step,
        value: options.value,
        taper: currentTaper,
        disabled: options.disabled,
        color: options.color,
        ariaLabel: options.label,
        onInput: (rawValue: number): void => {
            const clamped = clampNumber(rawValue, currentMinimum, currentMaximum);
            if (clamped === currentValue) return;
            currentValue = clamped;
            options.onChange?.(clamped);
            scheduleReadoutUpdate(clamped);
        }
    });

    const numberInput = createNumberInput({
        value: options.value,
        minimum: currentMinimum,
        maximum: currentMaximum,
        step: options.step,
        size: 'sm',
        disabled: options.disabled,
        color: options.color,
        ariaLabel: `${options.label} numeric value`,
        className: 'ui-slider-value-input',
        onChange: (parsedValue: number): void => {
            const clamped = clampNumber(parsedValue, currentMinimum, currentMaximum);
            const formatted = formatReadout(clamped);
            lastFormattedReadout = formatted;
            numberInput.value = formatted;
            if (clamped === currentValue) return;
            currentValue = clamped;
            rangeHandle.setValue(clamped);
            if (liveNormalizedValue !== null) scheduleFrameWrite(flushLiveLine);
            options.onChange?.(clamped);
        }
    });
    let lastFormattedReadout = formatReadout(options.value);
    numberInput.value = lastFormattedReadout;

    const trackStageElement = document.createElement('div');
    trackStageElement.className = 'ui-slider-track-stage';

    const liveOverlayElement = document.createElement('div');
    liveOverlayElement.className = 'ui-live-overlay';
    liveOverlayElement.setAttribute('aria-hidden', 'true');

    const liveExcursionElement = document.createElement('div');
    liveExcursionElement.className = 'ui-live-excursion';

    const liveMarkerElement = document.createElement('div');
    liveMarkerElement.className = 'ui-live-marker';

    liveOverlayElement.append(liveExcursionElement, liveMarkerElement);
    trackStageElement.append(rangeHandle.element, liveOverlayElement);

    let liveNormalizedValue: number | null = null;
    let liveColorCss: string | null = null;
    let lastLiveQuantized = -2;

    const flushLiveLine = (): void => {
        if (liveNormalizedValue === null) {
            liveOverlayElement.classList.remove('is-active');
            return;
        }
        liveOverlayElement.classList.add('is-active');
        liveMarkerElement.style.transform = `translate3d(${(liveNormalizedValue * 100).toFixed(2)}%, 0, 0)`;

        const baseNormalized = valueToTaperedNormalized(
            currentValue,
            currentMinimum,
            currentMaximum,
            currentTaper
        );
        const startNormalized = Math.min(baseNormalized, liveNormalizedValue);
        const spanNormalized = Math.abs(liveNormalizedValue - baseNormalized);
        liveExcursionElement.style.transform =
            `translate3d(${(startNormalized * 100).toFixed(2)}%, 0, 0) scaleX(${spanNormalized.toFixed(4)})`;
    };

    const flushLiveColor = (): void => {
        if (liveColorCss === null) {
            liveColorSwatch.classList.add('ui-hidden');
            containerElement.style.removeProperty('--ui-live-color');
            return;
        }
        liveColorSwatch.classList.remove('ui-hidden');
        containerElement.style.setProperty('--ui-live-color', liveColorCss);
    };

    const setLiveNormalized = (normalized0to1: number | null): void => {
        if (normalized0to1 === null || !Number.isFinite(normalized0to1)) {
            if (liveNormalizedValue === null) return;
            liveNormalizedValue = null;
            lastLiveQuantized = -2;
            scheduleFrameWrite(flushLiveLine);
            return;
        }
        const clamped = clampNumber(normalized0to1, 0.0, 1.0);
        const quantized = Math.round(clamped * 400);
        if (quantized === lastLiveQuantized) return;
        lastLiveQuantized = quantized;
        liveNormalizedValue = clamped;
        scheduleFrameWrite(flushLiveLine);
    };

    const setLiveColor = (cssColor: string | null): void => {
        const normalized = cssColor && cssColor.trim().length > 0 ? cssColor.trim() : null;
        if (normalized === liveColorCss) return;
        liveColorCss = normalized;
        scheduleFrameWrite(flushLiveColor);
    };

    const scheduleReadoutUpdate = createNumberFrameThrottle((value: number): void => {
        rangeHandle.setValue(value);
        if (liveNormalizedValue !== null) scheduleFrameWrite(flushLiveLine);
        if (document.activeElement !== numberInput) {
            const formatted = formatReadout(value);
            if (formatted !== lastFormattedReadout) {
                lastFormattedReadout = formatted;
                numberInput.value = formatted;
            }
        }
    });

    const commitExternalChange = (rawValue: number): void => {
        const clamped = clampNumber(rawValue, currentMinimum, currentMaximum);
        if (clamped === currentValue) return;
        currentValue = clamped;
        scheduleReadoutUpdate(clamped);
        options.onChange?.(clamped);
    };

    const reset = (): void => {
        if (rangeHandle.element.disabled) return;
        if (options.onReset) {
            options.onReset();
        } else {
            commitExternalChange(defaultResetValue);
        }
    };

    headerRow.append(labelGroup, numberInput);
    if (options.headerSuffixNode) headerRow.appendChild(options.headerSuffixNode);

    containerElement.title = 'Double-click to reset to default';

    const handleDoubleClick = (event: MouseEvent): void => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;
        if (
            target === numberInput ||
            target.closest('button') ||
            (options.footerNode && options.footerNode.contains(target))
        ) {
            return;
        }
        event.preventDefault();
        reset();
    };

    const handleWheel = (event: WheelEvent): void => {
        if (rangeHandle.element.disabled) return;
        const isInputFocused =
            document.activeElement === numberInput ||
            document.activeElement === rangeHandle.element;
        const hasStepModifier = isFineStepModifier(event) || isCoarseStepModifier(event);
        if (!hasStepModifier && !isInputFocused) return;

        event.preventDefault();
        const multiplier = resolveStepMultiplier(event);
        const direction = event.deltaY > 0 ? -1 : 1;

        if (currentTaper.kind !== 'linear') {
            const currentNormalized = valueToTaperedNormalized(
                currentValue,
                currentMinimum,
                currentMaximum,
                currentTaper
            );
            const nextNormalized = clampNumber(
                currentNormalized + 0.01 * multiplier * direction,
                0.0,
                1.0
            );
            const mappedValue = taperedNormalizedToValue(
                nextNormalized,
                currentMinimum,
                currentMaximum,
                currentTaper
            );
            commitExternalChange(
                quantizeToStep(mappedValue, currentMinimum, currentMaximum, options.step)
            );
            return;
        }

        commitExternalChange(
            quantizeToStep(
                currentValue + options.step * multiplier * direction,
                currentMinimum,
                currentMaximum,
                options.step * multiplier
            )
        );
    };

    containerElement.addEventListener('dblclick', handleDoubleClick);
    containerElement.addEventListener('wheel', handleWheel, { passive: false });

    containerElement.append(headerRow, trackStageElement);
    if (options.footerNode) containerElement.appendChild(options.footerNode);

    return {
        element: containerElement,
        rangeInput: rangeHandle.element,
        numberInput,
        getValue: (): number => currentValue,
        setValue: (value: number): void => {
            const clamped = clampNumber(value, currentMinimum, currentMaximum);
            if (clamped === currentValue) return;
            currentValue = clamped;
            scheduleReadoutUpdate(clamped);
        },
        getBounds: (): { readonly minimum: number; readonly maximum: number } => ({
            minimum: currentMinimum,
            maximum: currentMaximum
        }),
        setBounds: (minimum: number, maximum: number): void => {
            currentMinimum = minimum;
            currentMaximum = maximum;
            numberInput.min = minimum.toString();
            numberInput.max = maximum.toString();
            rangeHandle.setBounds(minimum, maximum);
            const clamped = clampNumber(currentValue, currentMinimum, currentMaximum);
            currentValue = clamped;
            scheduleReadoutUpdate(clamped);
        },
        setTaper: (taper?: ControlTaper): void => {
            currentTaper = taper ?? LINEAR_TAPER;
            rangeHandle.setTaper(currentTaper);
            scheduleReadoutUpdate(currentValue);
        },
        reset,
        setLiveNormalized,
        setLiveValue: (value: number | null): void => {
            if (value === null || !Number.isFinite(value)) {
                setLiveNormalized(null);
                return;
            }
            setLiveNormalized(valueToTaperedNormalized(value, currentMinimum, currentMaximum, currentTaper));
        },
        setLiveColor,
        setDisabled: (disabled: boolean): void => {
            rangeHandle.setDisabled(disabled);
            numberInput.disabled = disabled;
        },
        dispose: (): void => {
            cancelFrameWrite(flushLiveLine);
            cancelFrameWrite(flushLiveColor);
            containerElement.removeEventListener('dblclick', handleDoubleClick);
            containerElement.removeEventListener('wheel', handleWheel);
            rangeHandle.dispose();
            containerElement.remove();
        }
    };
}