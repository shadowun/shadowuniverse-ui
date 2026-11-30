// src/elements/basic/ColorSwatch.ts
import type { ColorValue, ContextColor, PaletteColor, UiColor } from '../../contracts.ts';

const PALETTE_COLOR_SET = new Set<string>([
    'amber', 'cyan', 'magenta', 'blue', 'purple', 'green', 'red', 'indigo'
]);

const CONTEXT_COLOR_SET = new Set<string>([
    'primary', 'accent', 'positive', 'warning', 'danger', 'info'
]);

const REGISTERED_COLOR_ALIASES = new Map<string, string>();

/**
 * Registers host-application semantic color tokens (e.g. `{ signal: 'var(--domain-signal)' }`)
 * so `setElementColor(element, 'signal')` sets `data-color="signal"` natively without host shims.
 */
export function registerColorAliases(aliases: Readonly<Record<string, string>>): void {
    for (const [alias, cssExpression] of Object.entries(aliases)) {
        const cleanAlias = alias.trim();
        if (cleanAlias) {
            REGISTERED_COLOR_ALIASES.set(cleanAlias, cssExpression);
        }
    }
}

export function isPaletteColor(value: string): value is PaletteColor {
    return PALETTE_COLOR_SET.has(value);
}

export function isContextColor(value: string): value is ContextColor {
    return CONTEXT_COLOR_SET.has(value);
}

export function isUiColorToken(value: string): value is UiColor {
    return PALETTE_COLOR_SET.has(value) || CONTEXT_COLOR_SET.has(value);
}

export function isRegisteredColorAlias(value: string): boolean {
    return REGISTERED_COLOR_ALIASES.has(value);
}

export function setElementColor(
    element: HTMLElement | SVGElement,
    color?: ColorValue | null
): void {
    if (!color) {
        delete element.dataset.color;
        element.style.removeProperty('--ui-color');
        return;
    }

    if (isUiColorToken(color) || REGISTERED_COLOR_ALIASES.has(color)) {
        element.dataset.color = color;
        element.style.removeProperty('--ui-color');
    } else {
        element.dataset.color = 'custom';
        element.style.setProperty('--ui-color', color);
    }
}

export function getElementColor(element: HTMLElement | SVGElement): ColorValue | undefined {
    const token = element.dataset.color;
    if (!token) return undefined;
    if (token === 'custom') {
        return element.style.getPropertyValue('--ui-color').trim() || undefined;
    }
    return token as ColorValue;
}

export function resolveColorExpression(color: ColorValue): string {
    if (PALETTE_COLOR_SET.has(color)) return `var(--ui-palette-${color})`;
    if (CONTEXT_COLOR_SET.has(color)) return `var(--ui-color-${color})`;
    const aliasExpression = REGISTERED_COLOR_ALIASES.get(color);
    if (aliasExpression) return aliasExpression;
    return color;
}

export type SwatchShape = 'dot' | 'pill' | 'square';

export interface ColorSwatchOptions {
    color?: ColorValue;
    shape?: SwatchShape;
    title?: string;
    className?: string;
}

export function createColorSwatch(options: ColorSwatchOptions = {}): HTMLSpanElement {
    const element = document.createElement('span');
    const shape = options.shape ?? 'dot';
    element.className = options.className
        ? `ui-color-swatch ui-color-swatch--${shape} ${options.className}`
        : `ui-color-swatch ui-color-swatch--${shape}`;

    if (options.title) element.title = options.title;
    if (options.color) setElementColor(element, options.color);
    return element;
}