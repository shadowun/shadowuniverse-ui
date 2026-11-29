// src/elements/controls/StepIndicator.ts
import type { ColorValue, ValueControl } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';

export interface StepIndicatorOptions {
    count: number;
    value?: number;
    accentStepIndex?: number;
    color?: ColorValue;
    className?: string;
}

export function createStepIndicator(
    options: StepIndicatorOptions
): ValueControl<number, HTMLDivElement> {
    const stepCount = Math.max(1, options.count);
    const accentIndex = options.accentStepIndex ?? 0;
    let activeStepIndex = options.value ?? -1;

    const containerElement = document.createElement('div');
    containerElement.className = options.className
        ? `ui-step-indicator ${options.className}`
        : 'ui-step-indicator';
    if (options.color) setElementColor(containerElement, options.color);

    const stepElements: HTMLSpanElement[] = [];
    for (let index = 0; index < stepCount; index++) {
        const boxElement = document.createElement('span');
        boxElement.className = index === accentIndex ? 'ui-step-box is-accent-step' : 'ui-step-box';
        boxElement.textContent = String(index + 1);
        stepElements.push(boxElement);
        containerElement.appendChild(boxElement);
    }

    const setValue = (stepIndex: number): void => {
        activeStepIndex = stepIndex;
        for (let index = 0; index < stepElements.length; index++) {
            stepElements[index].classList.toggle('is-active', index === stepIndex);
        }
    };

    if (options.value !== undefined) setValue(options.value);

    return {
        element: containerElement,
        getValue: (): number => activeStepIndex,
        setValue,
        setDisabled: (disabled: boolean): void => {
            containerElement.classList.toggle('is-disabled', disabled);
        },
        dispose: (): void => {
            containerElement.remove();
        }
    };
}