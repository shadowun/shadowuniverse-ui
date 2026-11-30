// src/elements/composites/MenuPopover.ts
import type { ControlSize, ElementHandle } from '../../contracts.ts';
import { registerEscapeHandler } from '../../interactions/EscapeStack.ts';
import { attachPointerAbortListener } from '../../interactions/PointerSession.ts';
import { createButton, type ButtonVariant } from '../basic/Button.ts';
import type { IconName } from '../basic/Icon.ts';
import { ESCAPE_PRIORITY } from '../../contracts.ts';
import { clampNumber } from '../../math/FastMath.ts';

let activePopoverCloser: (() => void) | null = null;
let popoverSequence = 0;

export interface MenuPopoverItem {
    label: string;
    icon?: IconName;
    variant?: ButtonVariant;
    onSelect: () => void;
}

export interface MenuPopoverOptions {
    items: readonly MenuPopoverItem[];
    icon?: IconName;
    size?: ControlSize;
    ariaLabel?: string;
    className?: string;
}

export interface MenuPopoverHandle extends ElementHandle<HTMLDivElement> {
    readonly triggerButton: HTMLButtonElement;
    open(): void;
    close(): void;
}

export function createMenuPopover(
    options: MenuPopoverOptions | readonly MenuPopoverItem[]
): MenuPopoverHandle {
    const config: MenuPopoverOptions = Array.isArray(options)
        ? { items: options }
        : (options as MenuPopoverOptions);

    const wrapperElement = document.createElement('div');
    wrapperElement.className = config.className
        ? `ui-popover-wrapper ${config.className}`
        : 'ui-popover-wrapper';
    const popoverId = `ui-popover-${++popoverSequence}`;

    const menuElement = document.createElement('div');
    menuElement.className = 'ui-popover-menu ui-hidden';
    menuElement.setAttribute('role', 'menu');

    let isMenuOpen = false;
    let unregisterEscape: (() => void) | null = null;
    let detachAbort: (() => void) | null = null;
    const itemButtons: HTMLButtonElement[] = [];

    const closeMenu = (shouldRestoreFocus: boolean = false): void => {
        if (activePopoverCloser === dismissWithoutFocus) activePopoverCloser = null;
        unregisterEscape?.();
        unregisterEscape = null;
        detachAbort?.();
        detachAbort = null;
        if (!isMenuOpen) return;

        isMenuOpen = false;
        menuElement.classList.add('ui-hidden');
        triggerButton.setAttribute('aria-expanded', 'false');
        if (menuElement.parentElement) menuElement.remove();

        window.removeEventListener('pointerdown', handleOutsidePointerDown);
        window.removeEventListener('scroll', dismissWithoutFocus, true);
        window.removeEventListener('resize', dismissWithoutFocus);

        if (shouldRestoreFocus) triggerButton.focus();
    };

    const dismissWithoutFocus = (): void => closeMenu(false);

    const handleOutsidePointerDown = (event: PointerEvent): void => {
        if (!wrapperElement.isConnected) {
            closeMenu(false);
            return;
        }
        const targetNode = event.target as Node;
        if (!wrapperElement.contains(targetNode) && !menuElement.contains(targetNode)) {
            closeMenu(false);
        }
    };

    const openMenu = (): void => {
        if (activePopoverCloser && activePopoverCloser !== dismissWithoutFocus) {
            activePopoverCloser();
        }
        activePopoverCloser = dismissWithoutFocus;
        isMenuOpen = true;
        triggerButton.setAttribute('aria-expanded', 'true');
        menuElement.classList.remove('ui-hidden');
        document.body.appendChild(menuElement);

        unregisterEscape?.();
        unregisterEscape = registerEscapeHandler(popoverId, ESCAPE_PRIORITY.POPOVER, (): boolean => {
            if (!isMenuOpen) return false;
            closeMenu(true);
            return true;
        });

        detachAbort?.();
        detachAbort = attachPointerAbortListener(dismissWithoutFocus);

        const triggerBounds = triggerButton.getBoundingClientRect();
        const menuWidth = Math.max(156, menuElement.offsetWidth || 156);
        const menuHeight = menuElement.offsetHeight || (config.items.length * 30 + 8);

        let left = triggerBounds.right - menuWidth;
        left = clampNumber(left, 8, window.innerWidth - menuWidth - 8);

        let top = triggerBounds.bottom + 4;
        if (top + menuHeight > window.innerHeight - 8) {
            top = Math.max(8, triggerBounds.top - menuHeight - 4);
        }

        menuElement.style.left = `${Math.round(left)}px`;
        menuElement.style.top = `${Math.round(top)}px`;

        requestAnimationFrame((): void => {
            if (!isMenuOpen) return;
            window.addEventListener('pointerdown', handleOutsidePointerDown);
            window.addEventListener('scroll', dismissWithoutFocus, true);
            window.addEventListener('resize', dismissWithoutFocus);
            itemButtons[0]?.focus();
        });
    };

    const triggerButton = createButton({
        icon: config.icon ?? 'dots',
        size: config.size ?? 'md',
        ariaLabel: config.ariaLabel ?? 'More actions',
        className: 'ui-popover-trigger',
        onClick: (event: MouseEvent): void => {
            event.preventDefault();
            event.stopPropagation();
            if (isMenuOpen) closeMenu(true);
            else openMenu();
        }
    });
    triggerButton.setAttribute('aria-haspopup', 'menu');
    triggerButton.setAttribute('aria-expanded', 'false');

    for (let index = 0; index < config.items.length; index++) {
        const item = config.items[index];
        const itemButton = createButton({
            label: item.label,
            icon: item.icon,
            size: 'sm',
            variant: item.variant ?? 'default',
            className: 'ui-popover-item',
            onClick: (event: MouseEvent): void => {
                event.stopPropagation();
                closeMenu(false);
                item.onSelect();
            }
        });
        itemButton.setAttribute('role', 'menuitem');
        itemButton.addEventListener('keydown', (event: KeyboardEvent): void => {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                itemButtons[(index + 1) % itemButtons.length]?.focus();
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                itemButtons[(index - 1 + itemButtons.length) % itemButtons.length]?.focus();
            } else if (event.key === 'Home') {
                event.preventDefault();
                itemButtons[0]?.focus();
            } else if (event.key === 'End') {
                event.preventDefault();
                itemButtons[itemButtons.length - 1]?.focus();
            }
        });
        itemButtons.push(itemButton);
        menuElement.appendChild(itemButton);
    }

    wrapperElement.appendChild(triggerButton);

    return {
        element: wrapperElement,
        triggerButton,
        open: openMenu,
        close: dismissWithoutFocus,
        dispose: (): void => {
            closeMenu(false);
            wrapperElement.remove();
        }
    };
}