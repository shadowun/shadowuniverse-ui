// src/interactions/ViewportZoomPan.ts
import { startPointerDragSession } from './PointerDrag.ts';
import { clampNumber } from './PointerMath.ts';

export interface Viewport2DState {
    viewZoom: number;
    viewPanX: number;
    viewPanY: number;
    resetViewport: () => void;
}

export interface AttachViewportZoomPanOptions {
    minimumZoom?: number;
    maximumZoom?: number;
    zoomStepFactor?: number;
    onViewportChanged: () => void;
}

const anchoredZoom1DScratch = { zoom: 1.0, start: 0 };

export function computeAnchoredZoom1D(
    previousZoom: number,
    nextZoom: number,
    totalSpan: number,
    minimumVisibleSpan: number,
    currentStart: number,
    anchorPosition: number,
    fallbackAnchorNormalized: number = 0.25
): { zoom: number; start: number } {
    const previousSpan = Math.max(minimumVisibleSpan, Math.floor(totalSpan / Math.max(1.0, previousZoom)));
    const nextSpan = Math.max(minimumVisibleSpan, Math.floor(totalSpan / Math.max(1.0, nextZoom)));

    const isAnchorVisible =
        anchorPosition >= currentStart &&
        anchorPosition <= (currentStart + previousSpan);

    const anchorNormalized = isAnchorVisible
        ? (anchorPosition - currentStart) / Math.max(1, previousSpan)
        : fallbackAnchorNormalized;

    const maximumStart = Math.max(0, totalSpan - nextSpan);
    anchoredZoom1DScratch.zoom = nextZoom;
    anchoredZoom1DScratch.start = clampNumber(Math.round(anchorPosition - anchorNormalized * nextSpan), 0, maximumStart);
    return anchoredZoom1DScratch;
}

export function attachViewportZoomPan(
    element: HTMLElement | SVGSVGElement,
    state: Viewport2DState,
    options: AttachViewportZoomPanOptions
): () => void {
    const minimumZoom = options.minimumZoom ?? 1.0;
    const maximumZoom = options.maximumZoom ?? 16.0;
    const stepFactor = options.zoomStepFactor ?? 1.18;

    let cancelActivePan: (() => void) | null = null;

    const handleWheel = (rawEvent: Event): void => {
        const wheelEvent = rawEvent as WheelEvent;
        wheelEvent.preventDefault();
        const bounds = element.getBoundingClientRect();
        const cursorX = wheelEvent.clientX - bounds.left - bounds.width * 0.5;
        const cursorY = wheelEvent.clientY - bounds.top - bounds.height * 0.5;

        const previousZoom = state.viewZoom;
        const factor = wheelEvent.deltaY < 0 ? stepFactor : (1.0 / stepFactor);
        const nextZoom = clampNumber(previousZoom * factor, minimumZoom, maximumZoom);
        if (Math.abs(nextZoom - previousZoom) < 0.001) return;

        if (minimumZoom >= 1.0 && nextZoom <= minimumZoom + 0.01) {
            state.resetViewport();
        } else {
            const ratio = nextZoom / previousZoom;
            state.viewPanX = cursorX - (cursorX - state.viewPanX) * ratio;
            state.viewPanY = cursorY - (cursorY - state.viewPanY) * ratio;
            state.viewZoom = nextZoom;
        }
        options.onViewportChanged();
    };

    const handlePointerDownCapture = (rawEvent: Event): void => {
        const pointerEvent = rawEvent as PointerEvent;
        const isPanGesture = pointerEvent.button === 1 || (pointerEvent.button === 0 && pointerEvent.altKey);
        if (!isPanGesture) return;

        pointerEvent.preventDefault();
        pointerEvent.stopPropagation();

        const startX = pointerEvent.clientX;
        const startY = pointerEvent.clientY;
        const originPanX = state.viewPanX;
        const originPanY = state.viewPanY;

        cancelActivePan?.();
        cancelActivePan = startPointerDragSession({
            target: element,
            pointerId: pointerEvent.pointerId,
            onMove: (moveEvent: PointerEvent): void => {
                state.viewPanX = originPanX + (moveEvent.clientX - startX);
                state.viewPanY = originPanY + (moveEvent.clientY - startY);
                options.onViewportChanged();
            },
            onEnd: (): void => {
                cancelActivePan = null;
            }
        });
    };

    element.addEventListener('wheel', handleWheel, { passive: false });
    element.addEventListener('pointerdown', handlePointerDownCapture, true);

    return (): void => {
        cancelActivePan?.();
        cancelActivePan = null;
        element.removeEventListener('wheel', handleWheel);
        element.removeEventListener('pointerdown', handlePointerDownCapture, true);
    };
}