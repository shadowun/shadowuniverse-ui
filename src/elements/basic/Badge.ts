// src/elements/basic/Badge.ts
import type { ColorValue, ElementHandle } from '../../contracts.ts';
import { createColorSwatch, setElementColor } from './ColorSwatch.ts';

export type BadgeVariant = 'subtle' | 'solid' | 'dashed' | 'status';

export interface BadgeOptions {
    text: string;
    variant?: BadgeVariant;
    color?: ColorValue;
    showDot?: boolean;
    title?: string;
    className?: string;
}

export interface BadgeHandle extends ElementHandle<HTMLSpanElement> {
    setText(text: string): void;
    setColor(color?: ColorValue | null): void;
}

export function createBadge(options: BadgeOptions): BadgeHandle {
    const element = document.createElement('span');
    const variant = options.variant ?? 'subtle';
    const shouldShowDot = options.showDot ?? (variant === 'status');

    element.className = options.className
        ? `ui-badge ui-badge--${variant} ${options.className}`
        : `ui-badge ui-badge--${variant}`;

    if (options.color) setElementColor(element, options.color);
    if (options.title) element.title = options.title;

    if (shouldShowDot) {
        element.appendChild(createColorSwatch({ shape: 'dot', className: 'ui-badge-dot' }));
    }

    const textNode = document.createTextNode(options.text);
    element.appendChild(textNode);

    return {
        element,
        setText: (text: string): void => {
            if (textNode.nodeValue !== text) textNode.nodeValue = text;
        },
        setColor: (color?: ColorValue | null): void => {
            setElementColor(element, color);
        },
        dispose: (): void => {
            element.remove();
        }
    };
}