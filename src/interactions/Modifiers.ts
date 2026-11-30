// src/interactions/Modifiers.ts
import { POINTER_BUTTON, STEP_MULTIPLIER } from '../contracts.ts';

export interface ModifierKeysLike {
    readonly shiftKey: boolean;
    readonly altKey: boolean;
    readonly ctrlKey: boolean;
    readonly metaKey: boolean;
}

export interface PointerGestureEventLike extends ModifierKeysLike {
    readonly button: number;
}

/** 0.1x precision adjustment on sliders and steppers (Shift). */
export function isFineStepModifier(event: Pick<ModifierKeysLike, 'shiftKey'>): boolean {
    return event.shiftKey;
}

/** 10x coarse adjustment on sliders and steppers (Alt / Ctrl / Cmd). */
export function isCoarseStepModifier(
    event: Pick<ModifierKeysLike, 'altKey' | 'ctrlKey' | 'metaKey'>
): boolean {
    return event.altKey || event.ctrlKey || event.metaKey;
}

/** Resolves `0.1`, `1`, or `10` step scaling from active modifier keys. */
export function resolveStepMultiplier(event: ModifierKeysLike): number {
    if (event.shiftKey) return STEP_MULTIPLIER.FINE;
    if (event.altKey || event.ctrlKey || event.metaKey) return STEP_MULTIPLIER.COARSE;
    return STEP_MULTIPLIER.NORMAL;
}

/** True when Ctrl, Cmd, or Alt is held (guards plain single-key shortcuts). */
export function hasCommandModifier(
    event: Pick<ModifierKeysLike, 'altKey' | 'ctrlKey' | 'metaKey'>
): boolean {
    return event.ctrlKey || event.metaKey || event.altKey;
}

/** Additive marquee or multi-select toggle (Shift). */
export function isAdditiveSelectionModifier(event: Pick<ModifierKeysLike, 'shiftKey'>): boolean {
    return event.shiftKey;
}

/** Cardinal angle constraint on rotation & line gestures (Ctrl / Cmd). */
export function isAngleConstraintModifier(
    event: Pick<ModifierKeysLike, 'ctrlKey' | 'metaKey'>
): boolean {
    return event.ctrlKey || event.metaKey;
}

/** Viewport 1D/2D pan gesture (Middle-Click or Alt + Primary-Drag). */
export function isViewportPanGesture(
    event: Pick<PointerGestureEventLike, 'button' | 'altKey'>
): boolean {
    return (
        event.button === POINTER_BUTTON.MIDDLE ||
        (event.button === POINTER_BUTTON.PRIMARY && event.altKey)
    );
}