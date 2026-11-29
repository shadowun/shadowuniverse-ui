// src/elements/controls/Switch.ts
import type { ColorValue, ValueControl } from '../../contracts.ts';
import { createCheckbox } from '../basic/Checkbox.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createText } from '../basic/Text.ts';

export type SwitchVariant = 'inline' | 'pill';

export interface SwitchOptions {
    label: string;
    checked?: boolean;
    defaultChecked?: boolean;
    variant?: SwitchVariant;
    onText?: string;
    offText?: string;
    disabled?: boolean;
    color?: ColorValue;
    title?: string;
    className?: string;
    onChange?: (checked: boolean) => void;
}

export interface SwitchHandle extends ValueControl<boolean, HTMLDivElement> {
    readonly inputElement: HTMLInputElement;
    reset(): void;
}

export function createSwitch(options: SwitchOptions): SwitchHandle {
    const variant = options.variant ?? 'inline';
    const initialChecked = Boolean(options.checked);
    const defaultChecked = options.defaultChecked ?? initialChecked;
    const onText = options.onText ?? 'ON';
    const offText = options.offText ?? 'OFF';

    const containerElement = document.createElement('div');
    containerElement.className = options.className ? `ui-field ${options.className}` : 'ui-field';
    if (options.color) setElementColor(containerElement, options.color);
    if (options.title) containerElement.title = options.title;

    let statusTextElement: HTMLSpanElement | null = null;

    const checkboxElement = createCheckbox({
        checked: initialChecked,
        disabled: options.disabled,
        color: options.color,
        onChange: (nextChecked: boolean): void => {
            if (statusTextElement) {
                statusTextElement.textContent = nextChecked ? onText : offText;
            }
            options.onChange?.(nextChecked);
        }
    });

    if (variant === 'pill') {
        const topLabel = document.createElement('span');
        topLabel.className = 'ui-field-label';
        topLabel.textContent = options.label.toUpperCase();

        const pillLabel = document.createElement('label');
        pillLabel.className = 'ui-switch-pill';
        pillLabel.htmlFor = checkboxElement.id;

        statusTextElement = createText({
            text: initialChecked ? onText : offText,
            size: 'xs',
            bold: true,
            variant: 'mono'
        });

        pillLabel.append(statusTextElement, checkboxElement);
        containerElement.append(topLabel, pillLabel);
    } else {
        const rowLabel = document.createElement('label');
        rowLabel.className = 'ui-switch-inline';
        rowLabel.htmlFor = checkboxElement.id;

        const labelSpan = document.createElement('span');
        labelSpan.className = 'ui-field-label';
        labelSpan.textContent = options.label.toUpperCase();

        rowLabel.append(labelSpan, checkboxElement);
        containerElement.appendChild(rowLabel);
    }

    const setValue = (checked: boolean): void => {
        if (checkboxElement.checked !== checked) {
            checkboxElement.checked = checked;
        }
        if (statusTextElement) {
            statusTextElement.textContent = checked ? onText : offText;
        }
    };

    const reset = (): void => {
        if (checkboxElement.disabled || checkboxElement.checked === defaultChecked) return;
        setValue(defaultChecked);
        options.onChange?.(defaultChecked);
    };

    const handleDoubleClick = (event: MouseEvent): void => {
        if (event.target === checkboxElement) return;
        event.preventDefault();
        reset();
    };

    containerElement.addEventListener('dblclick', handleDoubleClick);

    return {
        element: containerElement,
        inputElement: checkboxElement,
        getValue: (): boolean => checkboxElement.checked,
        setValue,
        reset,
        setDisabled: (disabled: boolean): void => {
            checkboxElement.disabled = disabled;
        },
        dispose: (): void => {
            containerElement.removeEventListener('dblclick', handleDoubleClick);
            containerElement.remove();
        }
    };
}