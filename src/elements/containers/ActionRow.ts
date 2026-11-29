// src/elements/containers/ActionRow.ts
import { createButton, type ButtonOptions } from '../basic/Button.ts';

export type ActionRowLayout = 'grid' | 'cluster';
export type ActionRowAlign = 'start' | 'center' | 'end' | 'between';

export interface ActionRowOptions {
    actions?: readonly ButtonOptions[];
    children?: readonly HTMLElement[];
    layout?: ActionRowLayout;
    align?: ActionRowAlign;
    className?: string;
}

export function createActionRow(
    options: ActionRowOptions | readonly ButtonOptions[] = {}
): HTMLDivElement {
    const config: ActionRowOptions = Array.isArray(options)
        ? { actions: options }
        : (options as ActionRowOptions);

    const layout = config.layout ?? 'grid';
    const containerElement = document.createElement('div');
    containerElement.setAttribute('role', 'group');

    const classes = ['ui-action-row', `ui-action-row--${layout}`];
    if (config.align) classes.push(`ui-action-row--${config.align}`);
    if (config.className) classes.push(config.className);
    containerElement.className = classes.join(' ');

    if (config.actions) {
        for (let index = 0; index < config.actions.length; index++) {
            containerElement.appendChild(createButton(config.actions[index]));
        }
    }
    if (config.children) {
        containerElement.append(...config.children);
    }

    return containerElement;
}

export class UiActionRow extends HTMLElement {
    connectedCallback(): void {
        if (!this.hasAttribute('role')) {
            this.setAttribute('role', 'group');
        }
        const layout = this.getAttribute('layout') === 'grid' ? 'grid' : 'cluster';
        this.classList.add('ui-action-row', `ui-action-row--${layout}`);
    }
}

export function registerUiActionRow(): void {
    if (!customElements.get('ui-action-row')) {
        customElements.define('ui-action-row', UiActionRow);
    }
}