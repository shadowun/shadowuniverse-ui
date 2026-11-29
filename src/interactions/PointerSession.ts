// src/interactions/PointerSession.ts

const abortListeners = new Set<() => void>();
let abortListenersInstalled = false;

export function abortActivePointerSessions(): void {
    for (const listener of Array.from(abortListeners)) {
        listener();
    }
}

function ensureGlobalAbortListeners(): void {
    if (abortListenersInstalled || typeof window === 'undefined') return;
    abortListenersInstalled = true;

    window.addEventListener('blur', abortActivePointerSessions);
    document.addEventListener('visibilitychange', (): void => {
        if (document.visibilityState === 'hidden') {
            abortActivePointerSessions();
        }
    });
}

export function attachPointerAbortListener(onAbort: () => void): () => void {
    ensureGlobalAbortListeners();
    abortListeners.add(onAbort);
    return (): void => {
        abortListeners.delete(onAbort);
    };
}