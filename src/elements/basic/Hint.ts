// src/elements/basic/Hint.ts
import type { ColorValue } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';

export interface HintOptions {
    text: string;
    color?: ColorValue;
    className?: string;
}

export function createHint(options: HintOptions): HTMLDivElement {
    const hintElement = document.createElement('div');
    hintElement.className = options.className ? `ui-hint ${options.className}` : 'ui-hint';
    hintElement.textContent = options.text;
    if (options.color) setElementColor(hintElement, options.color);
    return hintElement;
}