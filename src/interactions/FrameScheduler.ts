// src/interactions/FrameScheduler.ts

export type FrameTask = () => void;

let pendingReads = new Set<FrameTask>();
let executingReads = new Set<FrameTask>();
let pendingWrites = new Set<FrameTask>();
let executingWrites = new Set<FrameTask>();

let scheduledFrameId: number | null = null;

function requestNextFrame(callback: FrameRequestCallback): number {
    if (typeof requestAnimationFrame === 'function') {
        return requestAnimationFrame(callback);
    }
    return setTimeout((): void => callback(performance.now()), 16) as unknown as number;
}

function flushScheduledFrame(): void {
    scheduledFrameId = null;

    if (pendingReads.size > 0) {
        const swapReads = pendingReads;
        pendingReads = executingReads;
        executingReads = swapReads;

        for (const task of executingReads) {
            task();
        }
        executingReads.clear();
    }

    if (pendingWrites.size > 0) {
        const swapWrites = pendingWrites;
        pendingWrites = executingWrites;
        executingWrites = swapWrites;

        for (const task of executingWrites) {
            task();
        }
        executingWrites.clear();
    }

    if (pendingReads.size > 0 || pendingWrites.size > 0) {
        ensureFrameScheduled();
    }
}

function ensureFrameScheduled(): void {
    if (scheduledFrameId !== null) return;
    scheduledFrameId = requestNextFrame(flushScheduledFrame);
}

/**
 * Schedules a DOM layout read (`getBoundingClientRect`, `clientWidth`) for Phase 1
 * of the upcoming animation frame before any scheduled writes mutate styles.
 */
export function scheduleFrameRead(task: FrameTask): void {
    pendingReads.add(task);
    ensureFrameScheduled();
}

/**
 * Schedules a DOM/SVG mutation for Phase 2 of the upcoming animation frame.
 * Identical `task` references scheduled multiple times within one frame coalesce in O(1).
 */
export function scheduleFrameWrite(task: FrameTask): void {
    pendingWrites.add(task);
    ensureFrameScheduled();
}

export function cancelFrameRead(task: FrameTask): void {
    pendingReads.delete(task);
}

export function cancelFrameWrite(task: FrameTask): void {
    pendingWrites.delete(task);
}