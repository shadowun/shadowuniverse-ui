// src/elements/basic/Input.ts
import type { ColorValue, ControlSize } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';

let inputSequence = 0;

export interface NumberInputOptions {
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

export interface TextInputOptions {
    id?: string;
    name?: string;
    value: string;
    size?: ControlSize;
    readOnly?: boolean;
    disabled?: boolean;
    placeholder?: string;
    color?: ColorValue;
    ariaLabel?: string;
    className?: string;
    onChange?: (value: string) => void;
}

export interface TextareaOptions {
    id?: string;
    name?: string;
    value?: string;
    rows?: number;
    size?: ControlSize;
    readOnly?: boolean;
    disabled?: boolean;
    placeholder?: string;
    color?: ColorValue;
    ariaLabel?: string;
    className?: string;
    onInput?: (value: string) => void;
    onChange?: (value: string) => void;
}

function configureBaseInput(
    inputElement: HTMLInputElement,
    type: 'number' | 'text',
    options: {
        id?: string;
        name?: string;
        size?: ControlSize;
        placeholder?: string;
        disabled?: boolean;
        color?: ColorValue;
        ariaLabel?: string;
        className?: string;
    }
): void {
    const size = options.size ?? 'md';
    inputElement.type = type;
    inputElement.id = options.id || `ui-input-${++inputSequence}`;
    inputElement.name = options.name || inputElement.id;
    inputElement.disabled = Boolean(options.disabled);
    inputElement.className = options.className
        ? `ui-input ui-input--${size} ${options.className}`
        : `ui-input ui-input--${size}`;

    if (options.color) setElementColor(inputElement, options.color);
    if (options.placeholder) inputElement.placeholder = options.placeholder;
    if (options.ariaLabel) inputElement.setAttribute('aria-label', options.ariaLabel);
}

export function createNumberInput(options: NumberInputOptions): HTMLInputElement {
    const inputElement = document.createElement('input');
    configureBaseInput(inputElement, 'number', options);
    inputElement.value = options.value.toString();

    if (options.minimum !== undefined) inputElement.min = options.minimum.toString();
    if (options.maximum !== undefined) inputElement.max = options.maximum.toString();
    if (options.step !== undefined) inputElement.step = options.step.toString();
    if (options.textAlign) inputElement.classList.add(`ui-text-${options.textAlign}`);

    if (options.onChange) {
        inputElement.addEventListener('change', (event: Event): void => {
            if (!(event.target instanceof HTMLInputElement)) return;
            let parsedValue = parseFloat(event.target.value);
            if (Number.isNaN(parsedValue)) parsedValue = options.value;

            const liveMinimum = inputElement.min !== '' ? parseFloat(inputElement.min) : options.minimum;
            const liveMaximum = inputElement.max !== '' ? parseFloat(inputElement.max) : options.maximum;
            if (liveMinimum !== undefined && !Number.isNaN(liveMinimum) && parsedValue < liveMinimum) {
                parsedValue = liveMinimum;
            }
            if (liveMaximum !== undefined && !Number.isNaN(liveMaximum) && parsedValue > liveMaximum) {
                parsedValue = liveMaximum;
            }
            inputElement.value = parsedValue.toString();
            options.onChange!(parsedValue);
        });
    }
    return inputElement;
}

export function createTextInput(options: TextInputOptions): HTMLInputElement {
    const inputElement = document.createElement('input');
    configureBaseInput(inputElement, 'text', options);
    inputElement.value = options.value;
    inputElement.readOnly = Boolean(options.readOnly);

    if (options.onChange) {
        inputElement.addEventListener('change', (event: Event): void => {
            if (event.target instanceof HTMLInputElement) {
                options.onChange!(event.target.value);
            }
        });
    }
    return inputElement;
}

export function createTextarea(options: TextareaOptions = {}): HTMLTextAreaElement {
    const textareaElement = document.createElement('textarea');
    const size = options.size ?? 'md';
    textareaElement.id = options.id || `ui-textarea-${++inputSequence}`;
    textareaElement.name = options.name || textareaElement.id;
    textareaElement.rows = options.rows ?? 4;
    textareaElement.value = options.value ?? '';
    textareaElement.readOnly = Boolean(options.readOnly);
    textareaElement.disabled = Boolean(options.disabled);
    textareaElement.className = options.className
        ? `ui-textarea ui-textarea--${size} ${options.className}`
        : `ui-textarea ui-textarea--${size}`;

    if (options.color) setElementColor(textareaElement, options.color);
    if (options.placeholder) textareaElement.placeholder = options.placeholder;
    if (options.ariaLabel) textareaElement.setAttribute('aria-label', options.ariaLabel);

    if (options.onInput) {
        textareaElement.addEventListener('input', (event: Event): void => {
            if (event.target instanceof HTMLTextAreaElement) {
                options.onInput!(event.target.value);
            }
        });
    }
    if (options.onChange) {
        textareaElement.addEventListener('change', (event: Event): void => {
            if (event.target instanceof HTMLTextAreaElement) {
                options.onChange!(event.target.value);
            }
        });
    }
    return textareaElement;
}