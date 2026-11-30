// src/elements/composites/Modal.ts
import type { ElementHandle } from '../../contracts.ts';
import { registerEscapeHandler } from '../../interactions/EscapeStack.ts';
import type { ButtonOptions } from '../basic/Button.ts';
import { createTextInput } from '../basic/Input.ts';
import { createText, type TextVariant } from '../basic/Text.ts';
import { createActionRow } from '../containers/ActionRow.ts';
import { createField } from '../containers/Field.ts';
import { ESCAPE_PRIORITY } from '../../contracts.ts';

let modalSequence = 0;

const FOCUSABLE_QUERY =
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ModalOptions {
    title: string;
    titleVariant?: TextVariant;
    mode?: 'blocking' | 'quick';
    leadText?: string;
    subText?: string;
    calloutTitle?: string;
    calloutLines?: readonly string[];
    bodyNodes?: readonly HTMLElement[];
    actions?: readonly ButtonOptions[];
    onCancel?: () => void;
    className?: string;
}

export interface ModalHandle extends ElementHandle<HTMLDivElement> {
    readonly dialogElement: HTMLDivElement;
}

export function createModal(options: ModalOptions): ModalHandle {
    const previouslyFocused = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const isQuick = options.mode === 'quick';
    const isDanger = options.titleVariant === 'danger';
    const titleId = `ui-modal-title-${++modalSequence}`;

    const backdropElement = document.createElement('div');
    backdropElement.className = isQuick
        ? 'ui-modal-backdrop ui-modal-backdrop--quick'
        : 'ui-modal-backdrop';

    const dialogElement = document.createElement('div');
    const dialogClasses = ['ui-modal'];
    if (isQuick) dialogClasses.push('ui-modal--quick');
    if (isDanger) dialogClasses.push('ui-modal--danger');
    if (options.className) dialogClasses.push(options.className);
    dialogElement.className = dialogClasses.join(' ');
    dialogElement.setAttribute('role', 'dialog');
    dialogElement.setAttribute('aria-modal', 'true');
    dialogElement.setAttribute('aria-labelledby', titleId);

    const titleElement = createText({
        text: options.title,
        variant: options.titleVariant ?? 'emphasis',
        size: isQuick ? 'lg' : 'xl',
        bold: true,
        className: 'ui-modal-title'
    });
    titleElement.id = titleId;

    const bodyContainer = document.createElement('div');
    bodyContainer.className = 'ui-modal-body';

    if (options.leadText) {
        const leadParagraph = document.createElement('p');
        leadParagraph.className = 'ui-modal-lead';
        leadParagraph.textContent = options.leadText;
        bodyContainer.appendChild(leadParagraph);
    }

    if (options.calloutTitle || (options.calloutLines && options.calloutLines.length > 0)) {
        const calloutElement = document.createElement('div');
        calloutElement.className = 'ui-modal-callout';
        if (options.calloutTitle) {
            const headingElement = document.createElement('strong');
            headingElement.textContent = options.calloutTitle;
            calloutElement.appendChild(headingElement);
        }
        if (options.calloutLines) {
            for (let index = 0; index < options.calloutLines.length; index++) {
                const lineElement = document.createElement('div');
                lineElement.textContent = `\u2022 ${options.calloutLines[index]}`;
                calloutElement.appendChild(lineElement);
            }
        }
        bodyContainer.appendChild(calloutElement);
    }

    if (options.subText) {
        const subParagraph = document.createElement('p');
        subParagraph.className = 'ui-modal-subtext';
        subParagraph.textContent = options.subText;
        bodyContainer.appendChild(subParagraph);
    }

    if (options.bodyNodes) {
        bodyContainer.append(...options.bodyNodes);
    }

    dialogElement.append(titleElement, bodyContainer);

    if (options.actions && options.actions.length > 0) {
        dialogElement.appendChild(
            createActionRow({
                layout: 'grid',
                actions: options.actions
            })
        );
    }

    const handleFocusTrap = (event: KeyboardEvent): void => {
        if (event.key !== 'Tab') return;
        const focusableElements = Array.from(dialogElement.querySelectorAll<HTMLElement>(FOCUSABLE_QUERY));
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    };
    dialogElement.addEventListener('keydown', handleFocusTrap);

    backdropElement.appendChild(dialogElement);
    document.body.appendChild(backdropElement);

    let unregisterEscape: (() => void) | null = null;
    if (options.onCancel) {
        backdropElement.addEventListener('pointerdown', (event: PointerEvent): void => {
            if (event.target === backdropElement) options.onCancel!();
        });
        unregisterEscape = registerEscapeHandler(`ui-modal-${modalSequence}`, ESCAPE_PRIORITY.MODAL, (): boolean => {
            if (!backdropElement.isConnected) return false;
            options.onCancel!();
            return true;
        });
    }

    requestAnimationFrame((): void => {
        if (!backdropElement.isConnected) return;
        dialogElement.querySelector<HTMLElement>(FOCUSABLE_QUERY)?.focus();
    });

    const dispose = (): void => {
        unregisterEscape?.();
        unregisterEscape = null;
        dialogElement.removeEventListener('keydown', handleFocusTrap);
        backdropElement.remove();
        if (previouslyFocused && previouslyFocused.isConnected) {
            previouslyFocused.focus();
        }
    };

    return { element: backdropElement, dialogElement, dispose };
}

export interface ConfirmModalOptions {
    title: string;
    message: string;
    subText?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'accent';
}

export function confirmModal(options: ConfirmModalOptions): Promise<boolean> {
    return new Promise((resolve): void => {
        let isSettled = false;
        const confirmVariant = options.variant ?? 'danger';

        const settle = (accepted: boolean): void => {
            if (isSettled) return;
            isSettled = true;
            window.removeEventListener('keydown', handleEnterKey, true);
            modalHandle.dispose();
            resolve(accepted);
        };

        const handleEnterKey = (event: KeyboardEvent): void => {
            if (event.key !== 'Enter') return;
            if (document.activeElement instanceof HTMLButtonElement) return;
            event.preventDefault();
            event.stopPropagation();
            settle(true);
        };

        const modalHandle = createModal({
            title: options.title,
            titleVariant: confirmVariant,
            mode: 'quick',
            leadText: options.message,
            subText: options.subText,
            onCancel: (): void => settle(false),
            actions: [
                { label: options.cancelLabel ?? 'CANCEL', variant: 'default', onClick: (): void => settle(false) },
                { label: options.confirmLabel ?? 'CONFIRM', variant: confirmVariant, onClick: (): void => settle(true) }
            ]
        });

        window.addEventListener('keydown', handleEnterKey, true);
    });
}

export interface PromptModalOptions {
    title: string;
    label?: string;
    placeholder?: string;
    defaultValue?: string;
    confirmLabel?: string;
    cancelLabel?: string;
}

export function promptModal(options: PromptModalOptions): Promise<string | null> {
    return new Promise((resolve): void => {
        let isSettled = false;

        const textInput = createTextInput({
            value: options.defaultValue ?? '',
            placeholder: options.placeholder ?? 'Enter value...',
            className: 'ui-modal-prompt-input'
        });

        const fieldElement = options.label
            ? createField({ label: options.label, htmlFor: textInput.id, control: textInput, className: 'ui-text-left' })
            : textInput;

        const settle = (rawResult: string | null): void => {
            if (isSettled) return;
            isSettled = true;
            modalHandle.dispose();
            const trimmed = rawResult !== null ? rawResult.trim() : '';
            resolve(trimmed.length > 0 ? trimmed : null);
        };

        textInput.addEventListener('keydown', (event: KeyboardEvent): void => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                settle(null);
            } else if (event.key === 'Enter') {
                event.preventDefault();
                event.stopPropagation();
                settle(textInput.value);
            }
        });

        const modalHandle = createModal({
            title: options.title,
            titleVariant: 'accent',
            mode: 'quick',
            bodyNodes: [fieldElement],
            onCancel: (): void => settle(null),
            actions: [
                { label: options.cancelLabel ?? 'CANCEL', variant: 'default', onClick: (): void => settle(null) },
                { label: options.confirmLabel ?? 'SAVE', variant: 'accent', onClick: (): void => settle(textInput.value) }
            ]
        });

        requestAnimationFrame((): void => {
            textInput.focus();
            textInput.select();
        });
    });
}