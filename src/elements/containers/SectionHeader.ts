// src/elements/containers/SectionHeader.ts
import type { ColorValue, ElementHandle } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';

export interface SectionHeaderOptions {
    label: string;
    color?: ColorValue;
    trailingNodes?: readonly HTMLElement[];
    tooltip?: string;
    className?: string;
}

export interface SectionHeaderHandle extends ElementHandle<HTMLDivElement> {
    readonly labelElement: HTMLSpanElement;
    readonly trailingContainer: HTMLDivElement;
    setLabel(text: string): void;
}

export function createSectionHeader(options: SectionHeaderOptions): SectionHeaderHandle {
    const element = document.createElement('div');
    element.className = options.className
        ? `ui-section-header ${options.className}`
        : 'ui-section-header';

    const labelElement = document.createElement('span');
    labelElement.className = 'ui-field-label';
    labelElement.textContent = options.label.toUpperCase();
    if (options.color) setElementColor(labelElement, options.color);
    if (options.tooltip) labelElement.title = options.tooltip;

    const trailingContainer = document.createElement('div');
    trailingContainer.className = 'ui-flex-row ui-gap-xs';
    if (options.trailingNodes && options.trailingNodes.length > 0) {
        trailingContainer.append(...options.trailingNodes);
    }

    element.append(labelElement, trailingContainer);

    return {
        element,
        labelElement,
        trailingContainer,
        setLabel: (text: string): void => {
            labelElement.textContent = text.toUpperCase();
        },
        dispose: (): void => {
            element.remove();
        }
    };
}