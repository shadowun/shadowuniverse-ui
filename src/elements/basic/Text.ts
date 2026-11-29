// src/elements/basic/Text.ts
import type { ColorValue } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';

export type TextVariant = 'default' | 'muted' | 'emphasis' | 'accent' | 'danger' | 'mono';
export type TextSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

export interface TextOptions {
    text: string;
    variant?: TextVariant;
    size?: TextSize;
    bold?: boolean;
    color?: ColorValue;
    className?: string;
}

export function createText(options: TextOptions): HTMLSpanElement {
    const spanElement = document.createElement('span');
    const classes = ['ui-text'];

    if (options.variant && options.variant !== 'default') {
        classes.push(`ui-text--${options.variant}`);
    }
    if (options.size) classes.push(`ui-text--${options.size}`);
    if (options.bold) classes.push('ui-text--bold');
    if (options.className) classes.push(options.className);

    spanElement.className = classes.join(' ');
    spanElement.textContent = options.text;

    if (options.color) setElementColor(spanElement, options.color);
    return spanElement;
}

export function attachInlineRename(
    targetElement: HTMLElement,
    getInitialValue: () => string,
    onCommit: (nextName: string) => void
): () => void {
    targetElement.title = 'Double-click to rename';
    targetElement.classList.add('ui-text--editable');

    let isEditing = false;

    const handleDoubleClick = (event: MouseEvent): void => {
        event.preventDefault();
        event.stopPropagation();
        if (isEditing || targetElement.closest('.ui-panel--empty')) return;
        isEditing = true;

        const fallbackText = targetElement.textContent ?? '';
        const initialValue = getInitialValue();

        const inputElement = document.createElement('input');
        inputElement.type = 'text';
        inputElement.maxLength = 32;
        inputElement.className = 'ui-input ui-inline-rename-input';
        inputElement.value = initialValue;
        inputElement.placeholder = fallbackText;

        const stopPropagation = (innerEvent: Event): void => innerEvent.stopPropagation();
        inputElement.addEventListener('pointerdown', stopPropagation);
        inputElement.addEventListener('click', stopPropagation);
        inputElement.addEventListener('dblclick', stopPropagation);

        targetElement.textContent = '';
        targetElement.appendChild(inputElement);

        let isClosed = false;
        const finalize = (shouldCommit: boolean): void => {
            if (isClosed) return;
            isClosed = true;
            isEditing = false;
            const nextValue = inputElement.value;
            if (inputElement.parentElement === targetElement) inputElement.remove();
            targetElement.textContent = fallbackText;
            if (shouldCommit) onCommit(nextValue);
        };

        inputElement.addEventListener('keydown', (keyboardEvent: KeyboardEvent): void => {
            keyboardEvent.stopPropagation();
            if (keyboardEvent.key === 'Enter') {
                keyboardEvent.preventDefault();
                finalize(true);
            } else if (keyboardEvent.key === 'Escape') {
                keyboardEvent.preventDefault();
                finalize(false);
            }
        });

        inputElement.addEventListener('blur', (): void => finalize(true));

        requestAnimationFrame((): void => {
            inputElement.focus();
            inputElement.select();
        });
    };

    targetElement.addEventListener('dblclick', handleDoubleClick);

    return (): void => {
        targetElement.removeEventListener('dblclick', handleDoubleClick);
        targetElement.classList.remove('ui-text--editable');
    };
}