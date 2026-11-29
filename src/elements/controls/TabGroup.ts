// src/elements/controls/TabGroup.ts
import type { ColorValue, ControlSize, ValueControl } from '../../contracts.ts';
import { createButton } from '../basic/Button.ts';
import type { IconName } from '../basic/Icon.ts';

export interface TabItem<TId extends string = string> {
    id: TId;
    label: string;
    icon?: IconName;
    color?: ColorValue;
}

export interface TabGroupOptions<TId extends string = string> {
    tabs: readonly TabItem<TId>[];
    value: TId | null;
    size?: ControlSize;
    orientation?: 'horizontal' | 'vertical';
    disabled?: boolean;
    className?: string;
    onChange?: (activeId: TId) => void;
}

export interface TabGroupHandle<TId extends string = string>
    extends ValueControl<TId | null, HTMLDivElement> { }

export function createTabGroup<TId extends string = string>(
    options: TabGroupOptions<TId>
): TabGroupHandle<TId> {
    const orientation = options.orientation ?? 'horizontal';
    const size = options.size ?? 'md';

    const containerElement = document.createElement('div');
    containerElement.setAttribute('role', 'tablist');
    containerElement.setAttribute('aria-orientation', orientation);

    const classes = ['ui-tab-group', `ui-tab-group--${orientation}`, `ui-tab-group--${size}`];
    if (options.className) classes.push(options.className);
    containerElement.className = classes.join(' ');

    const buttonMap = new Map<TId, HTMLButtonElement>();
    const orderedIds: TId[] = [];
    let currentActiveId: TId | null = options.value;

    const applyActiveTab = (activeId: TId | null): void => {
        currentActiveId = activeId;
        let hasSelectedButton = false;

        for (const [id, buttonElement] of buttonMap.entries()) {
            const isSelected = activeId !== null && id === activeId;
            if (isSelected) hasSelectedButton = true;
            buttonElement.setAttribute('aria-selected', String(isSelected));
            buttonElement.tabIndex = isSelected ? 0 : -1;
            buttonElement.classList.toggle('is-active', isSelected);
        }

        if (!hasSelectedButton && orderedIds.length > 0) {
            const firstButton = buttonMap.get(orderedIds[0]);
            if (firstButton) firstButton.tabIndex = 0;
        }
    };

    const selectTabByIndex = (targetIndex: number): void => {
        if (orderedIds.length === 0) return;
        const wrappedIndex = ((targetIndex % orderedIds.length) + orderedIds.length) % orderedIds.length;
        const nextId = orderedIds[wrappedIndex];
        applyActiveTab(nextId);
        buttonMap.get(nextId)?.focus();
        options.onChange?.(nextId);
    };

    for (let index = 0; index < options.tabs.length; index++) {
        const tab = options.tabs[index];
        orderedIds.push(tab.id);

        const buttonElement = createButton({
            label: tab.label,
            icon: tab.icon,
            size: size === 'sm' ? 'sm' : 'md',
            color: tab.color,
            disabled: options.disabled,
            className: 'ui-tab-button',
            onClick: (): void => {
                if (currentActiveId === tab.id) return;
                applyActiveTab(tab.id);
                options.onChange?.(tab.id);
            }
        });
        buttonElement.setAttribute('role', 'tab');

        buttonElement.addEventListener('keydown', (event: KeyboardEvent): void => {
            const forwardKey = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
            const backwardKey = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';

            if (event.key === forwardKey) {
                event.preventDefault();
                selectTabByIndex(index + 1);
            } else if (event.key === backwardKey) {
                event.preventDefault();
                selectTabByIndex(index - 1);
            } else if (event.key === 'Home') {
                event.preventDefault();
                selectTabByIndex(0);
            } else if (event.key === 'End') {
                event.preventDefault();
                selectTabByIndex(orderedIds.length - 1);
            }
        });

        buttonMap.set(tab.id, buttonElement);
        containerElement.appendChild(buttonElement);
    }

    applyActiveTab(options.value);

    return {
        element: containerElement,
        getValue: (): TId | null => currentActiveId,
        setValue: (value: TId | null): void => {
            applyActiveTab(value);
        },
        setDisabled: (disabled: boolean): void => {
            for (const buttonElement of buttonMap.values()) {
                buttonElement.disabled = disabled;
            }
        },
        dispose: (): void => {
            containerElement.remove();
        }
    };
}