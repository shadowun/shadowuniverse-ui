// src/elements/controls/Meter.ts
import type { ColorValue, ControlSize, ValueControl } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createText } from '../basic/Text.ts';

export interface MeterOptions {
    label: string;
    value?: number;
    size?: ControlSize;
    color?: ColorValue;
    className?: string;
}

export function createMeter(options: MeterOptions): ValueControl<number, HTMLDivElement> {
    const isSmall = options.size === 'sm';
    let currentValue = 0;
    let lastQuantizedStep = -1;

    const containerElement = document.createElement('div');
    const baseClass = isSmall ? 'ui-meter ui-meter--sm' : 'ui-field ui-meter';
    containerElement.className = options.className ? `${baseClass} ${options.className}` : baseClass;
    if (options.color) setElementColor(containerElement, options.color);

    const labelElement = createText({
        text: options.label.toUpperCase(),
        size: isSmall ? '2xs' : 'xs',
        bold: isSmall,
        variant: 'muted',
        className: isSmall ? 'ui-meter-label--sm' : 'ui-field-label'
    });

    const trackElement = document.createElement('div');
    trackElement.className = isSmall ? 'ui-meter-track ui-meter-track--sm' : 'ui-meter-track';

    const fillElement = document.createElement('div');
    fillElement.className = 'ui-meter-fill';

    trackElement.appendChild(fillElement);
    containerElement.append(labelElement, trackElement);

    const setValue = (value: number): void => {
        const clamped = value < 0.0 ? 0.0 : (value > 1.0 ? 1.0 : value);
        currentValue = clamped;
        const quantized = (clamped * 250) | 0;
        if (quantized === lastQuantizedStep) return;
        lastQuantizedStep = quantized;
        fillElement.style.transform = `scaleX(${clamped.toFixed(3)})`;
    };

    if (options.value !== undefined) setValue(options.value);

    return {
        element: containerElement,
        getValue: (): number => currentValue,
        setValue,
        setDisabled: (disabled: boolean): void => {
            containerElement.classList.toggle('is-disabled', disabled);
        },
        dispose: (): void => {
            containerElement.remove();
        }
    };
}