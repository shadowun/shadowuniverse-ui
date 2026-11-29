// src/elements/basic/Checkbox.ts
import type { ColorValue } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';

let checkboxSequence = 0;

export interface CheckboxOptions {
    id?: string;
    name?: string;
    checked?: boolean;
    disabled?: boolean;
    color?: ColorValue;
    ariaLabel?: string;
    className?: string;
    onChange?: (checked: boolean) => void;
}

export function createCheckbox(options: CheckboxOptions = {}): HTMLInputElement {
    const inputElement = document.createElement('input');
    inputElement.type = 'checkbox';
    inputElement.id = options.id || `ui-checkbox-${++checkboxSequence}`;
    inputElement.name = options.name || inputElement.id;
    inputElement.checked = options.checked ?? false;
    inputElement.disabled = Boolean(options.disabled);
    inputElement.className = options.className ? `ui-checkbox ${options.className}` : 'ui-checkbox';

    if (options.color) setElementColor(inputElement, options.color);
    if (options.ariaLabel) inputElement.setAttribute('aria-label', options.ariaLabel);

    if (options.onChange) {
        inputElement.addEventListener('change', (event: Event): void => {
            if (event.target instanceof HTMLInputElement) {
                options.onChange!(event.target.checked);
            }
        });
    }
    return inputElement;
}