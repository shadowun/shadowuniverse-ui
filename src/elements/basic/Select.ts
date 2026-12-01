// src/elements/basic/Select.ts
import type { ColorValue, ControlSize } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';

let selectSequence = 0;

export interface SelectOptionEntry {
    label: string;
    value: string | number;
}

export interface SelectOptions {
    id?: string;
    name?: string;
    options: Record<string, number | string> | readonly SelectOptionEntry[];
    value?: number | string;
    size?: ControlSize;
    disabled?: boolean;
    color?: ColorValue;
    ariaLabel?: string;
    className?: string;
    onChange?: (value: string) => void;
}

export function setSelectValue(selectElement: HTMLSelectElement, value: number | string): void {
    const targetValue = value.toString();
    if (selectElement.value === targetValue) return;
    const optionsList = selectElement.options;
    for (let index = 0; index < optionsList.length; index++) {
        if (optionsList[index].value === targetValue) {
            selectElement.value = targetValue;
            return;
        }
    }
}

export function setSelectOptions(
    selectElement: HTMLSelectElement,
    options: Record<string, number | string> | readonly SelectOptionEntry[],
    selectedValue?: number | string
): void {
    const targetValue = selectedValue !== undefined ? selectedValue.toString() : undefined;
    selectElement.replaceChildren();

    const normalizedEntries: SelectOptionEntry[] = Array.isArray(options)
        ? options
        : Object.entries(options).map(([label, value]) => ({ label, value }));

    for (let index = 0; index < normalizedEntries.length; index++) {
        const entry = normalizedEntries[index];
        const optionElement = document.createElement('option');
        const valueString = entry.value.toString();
        optionElement.value = valueString;
        optionElement.textContent = entry.label;
        if (targetValue !== undefined && valueString === targetValue) {
            optionElement.selected = true;
        }
        selectElement.appendChild(optionElement);
    }

    if (targetValue !== undefined) {
        setSelectValue(selectElement, targetValue);
    }
}

export function createSelect(options: SelectOptions): HTMLSelectElement {
    const selectElement = document.createElement('select');
    const size = options.size ?? 'md';
    selectElement.id = options.id || `ui-select-${++selectSequence}`;
    selectElement.name = options.name || selectElement.id;
    selectElement.disabled = Boolean(options.disabled);
    selectElement.className = options.className
        ? `ui-select ui-select--${size} ${options.className}`
        : `ui-select ui-select--${size}`;

    if (options.color) setElementColor(selectElement, options.color);
    if (options.ariaLabel) selectElement.setAttribute('aria-label', options.ariaLabel);

    setSelectOptions(selectElement, options.options, options.value);

    if (options.onChange) {
        selectElement.addEventListener('change', (event: Event): void => {
            if (event.target instanceof HTMLSelectElement) {
                options.onChange!(event.target.value);
            }
        });
    }
    return selectElement;
}