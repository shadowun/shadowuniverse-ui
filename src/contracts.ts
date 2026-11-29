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