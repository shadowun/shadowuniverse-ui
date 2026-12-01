// src/elements/containers/Panel.ts
import type { ColorValue, ElementHandle } from '../../contracts.ts';
import { setElementColor } from '../basic/ColorSwatch.ts';
import { createText, type TextSize, type TextVariant } from '../basic/Text.ts';
import { createActionRow } from './ActionRow.ts';

export interface PanelOptions {
    title: string;
    open?: boolean;
    titleVariant?: TextVariant;
    titleSize?: TextSize;
    color?: ColorValue;
    headerContent?: HTMLElement;
    headerActions?: readonly HTMLElement[];
    className?: string;
}

export interface PanelHandle extends ElementHandle<HTMLDivElement> {
    readonly headerElement: HTMLDivElement;
    readonly contentElement: HTMLDivElement;
    readonly titleElement: HTMLSpanElement;
    isOpen(): boolean;
    setOpen(open: boolean): void;
}

export function createPanel(options: PanelOptions): PanelHandle {
    const panelElement = document.createElement('div');
    const panelClasses = ['ui-panel'];
    let isOpenState = options.open ?? true;
    if (isOpenState) panelClasses.push('is-open');
    if (options.className) panelClasses.push(options.className);
    panelElement.className = panelClasses.join(' ');
    if (options.color) setElementColor(panelElement, options.color);

    const headerElement = document.createElement('div');
    headerElement.className = 'ui-panel-header';

    const toggleButton = document.createElement('button');
    toggleButton.type = 'button';
    toggleButton.className = 'ui-panel-toggle';
    toggleButton.setAttribute('aria-expanded', String(isOpenState));

    const titleElement = createText({
        text: options.title,
        variant: options.titleVariant ?? 'accent',
        size: options.titleSize,
        bold: true,
        color: options.color
    });

    if (options.headerContent) {
        toggleButton.appendChild(options.headerContent);
    } else {
        toggleButton.appendChild(titleElement);
    }
    headerElement.appendChild(toggleButton);

    if (options.headerActions && options.headerActions.length > 0) {
        const actionsContainer = document.createElement('div');
        actionsContainer.className = 'ui-panel-actions';
        actionsContainer.append(...options.headerActions);
        headerElement.appendChild(actionsContainer);
    }

    const contentElement = document.createElement('div');
    contentElement.className = 'ui-panel-content';

    const setOpen = (open: boolean): void => {
        isOpenState = open;
        panelElement.classList.toggle('is-open', open);
        toggleButton.setAttribute('aria-expanded', String(open));
    };

    const handleToggleClick = (): void => {
        setOpen(!isOpenState);
    };

    toggleButton.addEventListener('click', handleToggleClick);
    panelElement.append(headerElement, contentElement);

    return {
        element: panelElement,
        headerElement,
        contentElement,
        titleElement,
        isOpen: (): boolean => isOpenState,
        setOpen,
        dispose: (): void => {
            toggleButton.removeEventListener('click', handleToggleClick);
            panelElement.remove();
        }
    };
}

export interface PanelEmptyStateOptions {
    title: string;
    actionLabel: string;
    removeLabel?: string;
    onAction: () => void;
    onRemove: () => void;
}

export function setPanelEmptyState(
    panelHandle: PanelHandle,
    options: PanelEmptyStateOptions
): void {
    panelHandle.headerElement.querySelector('.ui-panel-actions')?.remove();
    panelHandle.contentElement.replaceChildren();
    panelHandle.element.classList.add('ui-panel--empty');
    panelHandle.setOpen(true);

    panelHandle.titleElement.textContent = options.title;
    panelHandle.titleElement.className = 'ui-text ui-text--muted ui-text--bold';

    panelHandle.contentElement.appendChild(
        createActionRow({
            actions: [
                { label: options.actionLabel, icon: 'plus', variant: 'ghost', onClick: options.onAction },
                { label: options.removeLabel ?? 'REMOVE', icon: 'close', variant: 'ghost', onClick: options.onRemove }
            ]
        })
    );
}