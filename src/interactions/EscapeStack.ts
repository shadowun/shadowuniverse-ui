// src/interactions/EscapeStack.ts

interface EscapeEntry {
    readonly id: string;
    readonly priority: number;
    readonly onEscape: () => boolean;
}

const activeEntries: EscapeEntry[] = [];
let listenerAttached = false;

function handleWindowKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || activeEntries.length === 0) return;

    for (let index = 0; index < activeEntries.length; index++) {
        if (activeEntries[index].onEscape()) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
    }
}

function ensureKeyListener(): void {
    if (listenerAttached || typeof window === 'undefined') return;
    listenerAttached = true;
    window.addEventListener('keydown', handleWindowKeyDown, true);
}

/**
 * Registers a prioritized Escape-key handler. Higher `priority` numbers run first
 * (e.g. Modal = 100, Popover = 50). Returns an unregister function.
 */
export function registerEscapeHandler(
    id: string,
    priority: number,
    onEscape: () => boolean
): () => void {
    ensureKeyListener();

    const existingIndex = activeEntries.findIndex((entry) => entry.id === id);
    if (existingIndex >= 0) activeEntries.splice(existingIndex, 1);

    const nextEntry: EscapeEntry = { id, priority, onEscape };
    activeEntries.push(nextEntry);
    activeEntries.sort((first, second) => second.priority - first.priority);

    return (): void => {
        const removeIndex = activeEntries.indexOf(nextEntry);
        if (removeIndex >= 0) activeEntries.splice(removeIndex, 1);
    };
}