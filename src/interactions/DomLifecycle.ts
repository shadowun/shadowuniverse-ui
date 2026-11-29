// src/interactions/DomLifecycle.ts

/**
 * Subscribes to an external state source and automatically unsubscribes once
 * `anchorNode` has been mounted and subsequently removed from the DOM.
 */
export function attachConnectedSubscription<TValue = void>(
    anchorNode: Node,
    subscribe: (listener: (value: TValue) => void) => () => void,
    onUpdate: (value: TValue) => void
): () => void {
    let wasMounted = anchorNode.isConnected;
    let unsubscribe: (() => void) | null = null;

    unsubscribe = subscribe((value: TValue): void => {
        if (wasMounted && !anchorNode.isConnected) {
            unsubscribe?.();
            unsubscribe = null;
            return;
        }
        if (anchorNode.isConnected) wasMounted = true;
        onUpdate(value);
    });

    queueMicrotask((): void => {
        if (anchorNode.isConnected) wasMounted = true;
    });

    return (): void => {
        unsubscribe?.();
        unsubscribe = null;
    };
}