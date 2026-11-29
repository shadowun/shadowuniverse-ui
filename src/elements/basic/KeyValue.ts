// src/elements/basic/KeyValue.ts
import type { ColorValue, ElementHandle } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';

export interface KeyValueRowOptions {
    key: string;
    value: string;
    valueColor?: ColorValue;
    boldValue?: boolean;
    className?: string;
}

export interface KeyValueRowHandle extends ElementHandle<HTMLDivElement> {
    readonly keyElement: HTMLSpanElement;
    readonly valueElement: HTMLSpanElement;
    setKey(text: string): void;
    setValue(text: string, color?: ColorValue | null): void;
}

export function createKeyValueRow(options: KeyValueRowOptions): KeyValueRowHandle {
    const element = document.createElement('div');
    element.className = options.className ? `ui-kv-row ${options.className}` : 'ui-kv-row';

    const keyElement = document.createElement('span');
    keyElement.className = 'ui-kv-key';
    const keyTextNode = document.createTextNode(options.key);
    keyElement.appendChild(keyTextNode);

    const valueElement = document.createElement('span');
    valueElement.className = options.boldValue ? 'ui-kv-value ui-text--bold' : 'ui-kv-value';
    if (options.valueColor) setElementColor(valueElement, options.valueColor);

    const valueTextNode = document.createTextNode(options.value);
    valueElement.appendChild(valueTextNode);

    element.append(keyElement, valueElement);

    return {
        element,
        keyElement,
        valueElement,
        setKey: (text: string): void => {
            if (keyTextNode.nodeValue !== text) keyTextNode.nodeValue = text;
        },
        setValue: (text: string, color?: ColorValue | null): void => {
            if (valueTextNode.nodeValue !== text) valueTextNode.nodeValue = text;
            if (color !== undefined) setElementColor(valueElement, color);
        },
        dispose: (): void => {
            element.remove();
        }
    };
}

export function createKeyValueList(rows: readonly HTMLElement[] = [], className?: string): HTMLDivElement {
    const listElement = document.createElement('div');
    listElement.className = className ? `ui-kv-list ${className}` : 'ui-kv-list';
    if (rows.length > 0) listElement.append(...rows);
    return listElement;
}