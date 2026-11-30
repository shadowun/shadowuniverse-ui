// src/interactions/PointerDrag.ts
import { POINTER_BUTTON } from '../contracts.ts';
import { attachPointerAbortListener } from './PointerSession.ts';

export interface PointerDragSessionOptions {
    target: Element;
    pointerId: number;
    captureTarget?: boolean;
    virtualPointerId?: number;
    onMove: (event: PointerEvent) => void;
    onEnd?: (event?: PointerEvent) => void;
}

export interface AttachPointerDragOptions {
    button?: number;
    stopPropagation?: boolean;
    preventDefault?: boolean;
    virtualPointerId?: number;
    filter?: (event: PointerEvent) => boolean;
    onStart?: (event: PointerEvent) => boolean | void;
    onMove: (event: PointerEvent) => void;
    onEnd?: (event?: PointerEvent) => void;
}

export function startPointerDragSession(options: PointerDragSessionOptions): () => void {
    const { target, pointerId, onMove, onEnd } = options;
    const isVirtualPointer = options.virtualPointerId !== undefined && pointerId === options.virtualPointerId;
    const shouldCapture = (options.captureTarget ?? true) && !isVirtualPointer;
    let hasNativeCapture = false;
    let hasEnded = false;

    if (shouldCapture) {
        try {
            target.setPointerCapture(pointerId);
            hasNativeCapture = target.hasPointerCapture(pointerId);
        } catch {
            hasNativeCapture = false;
        }
    }

    const eventHost: EventTarget = hasNativeCapture ? target : window;
    const useCapturePhase = !hasNativeCapture;

    const handlePointerMove = (rawEvent: Event): void => {
        if (hasEnded) return;
        const pointerEvent = rawEvent as PointerEvent;
        if (pointerEvent.pointerId !== pointerId) return;
        onMove(pointerEvent);
    };

    let detachAbort: (() => void) | null = null;

    const finishSession = (rawEvent?: Event): void => {
        if (hasEnded) return;
        const pointerEvent = rawEvent as PointerEvent | undefined;
        if (
            rawEvent &&
            rawEvent.type !== 'lostpointercapture' &&
            rawEvent.type !== 'pointercancel' &&
            pointerEvent?.pointerId !== undefined &&
            pointerEvent.pointerId !== pointerId
        ) {
            return;
        }

        hasEnded = true;
        detachAbort?.();
        detachAbort = null;

        if (hasNativeCapture) {
            try {
                if (target.hasPointerCapture(pointerId)) {
                    target.releasePointerCapture(pointerId);
                }
            } catch {
                // Ignore released capture errors
            }
        }

        eventHost.removeEventListener('pointermove', handlePointerMove, useCapturePhase);
        eventHost.removeEventListener('pointerup', finishSession, useCapturePhase);
        eventHost.removeEventListener('pointercancel', finishSession, useCapturePhase);
        if (hasNativeCapture) {
            target.removeEventListener('lostpointercapture', finishSession);
        }
        onEnd?.(pointerEvent);
    };

    detachAbort = attachPointerAbortListener((): void => finishSession());

    eventHost.addEventListener('pointermove', handlePointerMove, useCapturePhase);
    eventHost.addEventListener('pointerup', finishSession, useCapturePhase);
    eventHost.addEventListener('pointercancel', finishSession, useCapturePhase);
    if (hasNativeCapture) {
        target.addEventListener('lostpointercapture', finishSession);
    }

    return (): void => finishSession();
}

export function attachPointerDrag(target: Element, options: AttachPointerDragOptions): () => void {
    const allowedButton = options.button ?? POINTER_BUTTON.PRIMARY;
    let cancelCurrentSession: (() => void) | null = null;

    const handlePointerDown = (rawEvent: Event): void => {
        const pointerEvent = rawEvent as PointerEvent;
        if (allowedButton >= 0 && pointerEvent.button !== allowedButton) return;
        if (options.filter && !options.filter(pointerEvent)) return;

        if (options.preventDefault ?? true) pointerEvent.preventDefault();
        if (options.stopPropagation ?? true) pointerEvent.stopPropagation();

        if (options.onStart && options.onStart(pointerEvent) === false) return;

        cancelCurrentSession?.();
        cancelCurrentSession = startPointerDragSession({
            target,
            pointerId: pointerEvent.pointerId,
            virtualPointerId: options.virtualPointerId,
            onMove: options.onMove,
            onEnd: (endEvent?: PointerEvent): void => {
                cancelCurrentSession = null;
                options.onEnd?.(endEvent);
            }
        });
    };

    target.addEventListener('pointerdown', handlePointerDown);

    return (): void => {
        cancelCurrentSession?.();
        cancelCurrentSession = null;
        target.removeEventListener('pointerdown', handlePointerDown);
    };
}