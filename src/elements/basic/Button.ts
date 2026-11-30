// src/elements/basic/Button.ts
import type { ColorValue, ControlSize } from '../../contracts.ts';
import { attachPointerAbortListener } from '../../interactions/PointerSession.ts';
import { getElementColor, setElementColor } from './ColorSwatch.ts';
import { createIcon, type IconName } from './Icon.ts';
import { POINTER_BUTTON } from '../../contracts.ts';

export type ButtonVariant = 'default' | 'primary' | 'accent' | 'danger' | 'ghost';

export interface ButtonOptions {
    label?: string;
    icon?: IconName;
    iconPosition?: 'left' | 'right';
    variant?: ButtonVariant;
    size?: ControlSize;
    color?: ColorValue;
    fill?: boolean;
    disabled?: boolean;
    title?: string;
    ariaLabel?: string;
    className?: string;
    onClick?: (event: MouseEvent) => void;
    onPressStart?: () => void;
    onPressEnd?: () => void;
}

export function createButton(options: ButtonOptions = {}): HTMLButtonElement {
    const buttonElement = document.createElement('button');
    buttonElement.type = 'button';

    const size = options.size ?? 'md';
    const variant = options.variant ?? 'default';
    const classes = ['ui-button', `ui-button--${size}`];

    if (variant !== 'default') classes.push(`ui-button--${variant}`);
    if (options.fill) classes.push('ui-fill');
    if (options.className) classes.push(options.className);
    buttonElement.className = classes.join(' ');

    if (options.color) setElementColor(buttonElement, options.color);
    if (options.disabled !== undefined) buttonElement.disabled = options.disabled;
    if (options.title) buttonElement.title = options.title;

    if (options.ariaLabel) {
        buttonElement.setAttribute('aria-label', options.ariaLabel);
    } else if (options.title && !options.label) {
        buttonElement.setAttribute('aria-label', options.title);
    }

    const iconSize: ControlSize = size === 'sm' ? 'sm' : 'md';
    const iconElement = options.icon
        ? createIcon({ name: options.icon, size: iconSize, color: options.color })
        : null;
    const textNode = options.label ? document.createTextNode(options.label) : null;

    if (iconElement && textNode) {
        buttonElement.classList.add('ui-button--has-icon');
        if (options.iconPosition === 'right') buttonElement.append(textNode, iconElement);
        else buttonElement.append(iconElement, textNode);
    } else if (iconElement) {
        buttonElement.classList.add('ui-button--icon-only');
        buttonElement.appendChild(iconElement);
    } else if (textNode) {
        buttonElement.appendChild(textNode);
    }

    if (options.onPressStart || options.onPressEnd) {
        let isPressed = false;
        let detachAbort: (() => void) | null = null;

        const finishPress = (): void => {
            detachAbort?.();
            detachAbort = null;
            if (!isPressed) return;
            isPressed = false;
            options.onPressEnd?.();
        };

        const startPress = (): void => {
            if (buttonElement.disabled || isPressed) return;
            isPressed = true;
            detachAbort?.();
            detachAbort = attachPointerAbortListener(finishPress);
            options.onPressStart?.();
        };

        buttonElement.addEventListener('pointerdown', (event: PointerEvent): void => {
            if (event.button === POINTER_BUTTON.PRIMARY) startPress();
        });
        buttonElement.addEventListener('pointerup', finishPress);
        buttonElement.addEventListener('pointerleave', finishPress);
        buttonElement.addEventListener('pointercancel', finishPress);
        buttonElement.addEventListener('lostpointercapture', finishPress);

        buttonElement.addEventListener('keydown', (event: KeyboardEvent): void => {
            if (event.repeat) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                startPress();
            }
        });
        buttonElement.addEventListener('keyup', (event: KeyboardEvent): void => {
            if (event.key === 'Enter' || event.key === ' ') {
                finishPress();
            }
        });
        buttonElement.addEventListener('blur', finishPress);
    }

    if (options.onClick) {
        buttonElement.addEventListener('click', (event: MouseEvent): void => {
            if (!buttonElement.disabled) options.onClick!(event);
        });
    }

    return buttonElement;
}

export function setButtonContent(
    buttonElement: HTMLButtonElement,
    label: string,
    icon?: IconName
): void {
    const color = getElementColor(buttonElement);
    const isSmall = buttonElement.classList.contains('ui-button--sm');
    buttonElement.replaceChildren();

    if (icon) {
        buttonElement.classList.add('ui-button--has-icon');
        buttonElement.append(
            createIcon({ name: icon, size: isSmall ? 'sm' : 'md', color }),
            document.createTextNode(label)
        );
    } else {
        buttonElement.classList.remove('ui-button--has-icon');
        buttonElement.appendChild(document.createTextNode(label));
    }
}

export class UiButton extends HTMLElement {
    static get observedAttributes(): string[] {
        return ['variant', 'size', 'color', 'disabled'];
    }

    private handleKeyDown = (event: KeyboardEvent): void => {
        if (this.hasAttribute('disabled')) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.click();
        }
    };

    connectedCallback(): void {
        this.setAttribute('role', 'button');
        this.applyAttributes();
        this.addEventListener('keydown', this.handleKeyDown);
    }

    disconnectedCallback(): void {
        this.removeEventListener('keydown', this.handleKeyDown);
    }

    attributeChangedCallback(): void {
        if (this.isConnected) this.applyAttributes();
    }

    private applyAttributes(): void {
        const variant = (this.getAttribute('variant') as ButtonVariant | null) ?? 'primary';
        const size = (this.getAttribute('size') as ControlSize | null) ?? 'lg';
        const color = this.getAttribute('color');
        const isDisabled = this.hasAttribute('disabled');

        this.classList.add('ui-button');
        this.classList.toggle('ui-button--sm', size === 'sm');
        this.classList.toggle('ui-button--md', size === 'md');
        this.classList.toggle('ui-button--lg', size === 'lg');

        this.classList.toggle('ui-button--primary', variant === 'primary');
        this.classList.toggle('ui-button--accent', variant === 'accent');
        this.classList.toggle('ui-button--danger', variant === 'danger');
        this.classList.toggle('ui-button--ghost', variant === 'ghost');

        setElementColor(this, color);
        this.setAttribute('aria-disabled', String(isDisabled));
        if (isDisabled) {
            this.removeAttribute('tabindex');
        } else if (!this.hasAttribute('tabindex')) {
            this.setAttribute('tabindex', '0');
        }
    }
}

export function registerUiButton(): void {
    if (!customElements.get('ui-button')) {
        customElements.define('ui-button', UiButton);
    }
}