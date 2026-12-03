// src/contracts.ts

export type PaletteColor =
    | 'amber'
    | 'cyan'
    | 'magenta'
    | 'blue'
    | 'purple'
    | 'green'
    | 'red'
    | 'indigo';

export type ContextColor =
    | 'primary'
    | 'accent'
    | 'positive'
    | 'warning'
    | 'danger'
    | 'info';

export type UiColor = PaletteColor | ContextColor;
export type ColorValue = UiColor | (string & {});

export type ControlSize = 'sm' | 'md' | 'lg';

export const THEME_MODES = {
    DARK: 'dark',
    LIGHT: 'light',
    SYSTEM: 'system'
} as const;

export type ThemeMode = (typeof THEME_MODES)[keyof typeof THEME_MODES];

export const DENSITY_MODES = {
    COMPACT: 'compact',
    COMFORTABLE: 'comfortable',
    TOUCH: 'touch'
} as const;

export type DensityMode = (typeof DENSITY_MODES)[keyof typeof DENSITY_MODES];

export const CONTRAST_MODES = {
    NORMAL: 'normal',
    HIGH: 'high'
} as const;

export type ContrastMode = (typeof CONTRAST_MODES)[keyof typeof CONTRAST_MODES];

export const ESCAPE_PRIORITY = {
    MODAL: 100,
    POPOVER: 90,
    CAPTURE: 80,
    SELECTION: 60,
    OVERLAY: 40,
    SHELL: 10
} as const;

export type EscapePriorityLevel = (typeof ESCAPE_PRIORITY)[keyof typeof ESCAPE_PRIORITY];

export const POINTER_BUTTON = {
    PRIMARY: 0,
    MIDDLE: 1,
    SECONDARY: 2,
    BACK: 3,
    FORWARD: 4
} as const;

export const STEP_MULTIPLIER = {
    FINE: 0.1,
    NORMAL: 1,
    COARSE: 10
} as const;

export const STEPPER_TIMING = {
    HOLD_DELAY_MS: 320,
    REPEAT_INTERVAL_MS: 75
} as const;

export const UI_EVENTS = {
    CONSENT_CHANGE: 'ui-consent-change',
    THEME_CHANGE: 'ui-theme-change'
} as const;

export type ControlTaper =
    | { readonly kind: 'linear' }
    | { readonly kind: 'exponential'; readonly exponent: number; readonly bipolar?: boolean }
    | { readonly kind: 'logarithmic'; readonly minimumPositive?: number }
    | { readonly kind: 'decibel'; readonly minimumDecibels?: number };

export interface ElementHandle<TElement extends Element = HTMLElement> {
    readonly element: TElement;
    dispose(): void;
}

export interface ValueControl<TValue, TElement extends Element = HTMLElement>
    extends ElementHandle<TElement> {
    getValue(): TValue;
    setValue(value: TValue): void;
    setDisabled(disabled: boolean): void;
}

export interface BoundedValueControl<TElement extends Element = HTMLElement>
    extends ValueControl<number, TElement> {
    getBounds(): { readonly minimum: number; readonly maximum: number };
    setBounds(minimum: number, maximum: number): void;
}

export interface LiveValueDisplay {
    setLiveNormalized(normalized0to1: number | null): void;
}

export interface LiveColorDisplay {
    setLiveColor(cssColor: string | null): void;
}