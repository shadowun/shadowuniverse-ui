// src/elements/containers/Field.ts
import type { ColorValue } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createHint } from '../basic/Hint.ts';

export interface FieldOptions {
    label: string;
    control: HTMLElement;
    htmlFor?: string;
    hint?: string;
    color?: ColorValue;
    onReset?: () => void;
    className?: string;
}

export function createField(options: FieldOptions): HTMLDivElement {
    const containerElement = document.createElement('div');
    containerElement.className = options.className ? `ui-field ${options.className}` : 'ui-field';
    if (options.color) setElementColor(containerElement, options.color);

    const labelElement = options.htmlFor
        ? document.createElement('label')
        : document.createElement('span');
    labelElement.className = options.onReset
        ? 'ui-field-label ui-slider-reset-label'
        : 'ui-field-label';

    if (labelElement instanceof HTMLLabelElement && options.htmlFor) {
        labelElement.htmlFor = options.htmlFor;
    }
    labelElement.textContent = options.label.toUpperCase();

    if (options.onReset) {
        labelElement.title = 'Double-click to reset to default';
        labelElement.addEventListener('dblclick', (event: MouseEvent): void => {
            event.preventDefault();
            options.onReset!();
        });
    }

    containerElement.append(labelElement, options.control);

    if (options.hint) {
        containerElement.appendChild(createHint({ text: options.hint }));
    }

    return containerElement;
}