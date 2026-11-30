// src/interactions/PointerMarquee.ts
import type { ColorValue } from '../contracts.ts';
import { setElementColor } from '../elements/basic/ColorSwatch.ts';
import { attachPointerDrag } from './PointerDrag.ts';
import { computeDragBoxRectangle, type Rectangle2D } from './PointerMath.ts';
import { POINTER_BUTTON } from '../contracts.ts';
import { isAdditiveSelectionModifier } from './Modifiers.ts';

export interface MarqueeSelectionModifiers {
    shiftKey: boolean;
    isFinal: boolean;
}

export interface MarqueeSelectionOptions {
    ignoreSelector?: string;
    minimumDragDistancePx?: number;
    color?: ColorValue;
    filter?: (event: PointerEvent) => boolean;
    onSelectionChange: (rectangle: Rectangle2D, modifiers: MarqueeSelectionModifiers) => void;
    onClearSelection?: () => void;
}

export function attachMarqueeSelection(
    container: Element,
    options: MarqueeSelectionOptions
): () => void {
    const color = options.color ?? 'accent';
    const minimumDistanceSquared = (options.minimumDragDistancePx ?? 4) ** 2;

    const marqueeBox = document.createElement('div');
    marqueeBox.className = 'ui-marquee-box ui-hidden';
    setElementColor(marqueeBox, color);

    let startClientX = 0;
    let startClientY = 0;
    let isMarqueeActive = false;
    let activeShiftKey = false;

    const rectangleScratch: Rectangle2D = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    const modifiersScratch: MarqueeSelectionModifiers = { shiftKey: false, isFinal: false };

    const detachDrag = attachPointerDrag(container, {
        button: POINTER_BUTTON.PRIMARY,
        preventDefault: false,
        stopPropagation: false,
        filter: (event: PointerEvent): boolean => {
            if (event.altKey) return false;
            if (options.filter && !options.filter(event)) return false;
            if (options.ignoreSelector && event.target instanceof Element && event.target.closest(options.ignoreSelector)) {
                return false;
            }
            return true;
        },
        onStart: (event: PointerEvent): void => {
            startClientX = event.clientX;
            startClientY = event.clientY;
            activeShiftKey = isAdditiveSelectionModifier(event);
            isMarqueeActive = false;
        },
        onMove: (event: PointerEvent): void => {
            activeShiftKey = isAdditiveSelectionModifier(event);
            const deltaX = event.clientX - startClientX;
            const deltaY = event.clientY - startClientY;

            if (!isMarqueeActive) {
                if ((deltaX * deltaX + deltaY * deltaY) < minimumDistanceSquared) return;
                isMarqueeActive = true;
                if (!marqueeBox.parentElement) document.body.appendChild(marqueeBox);
                marqueeBox.classList.remove('ui-hidden');
            }

            computeDragBoxRectangle(startClientX, startClientY, event.clientX, event.clientY, rectangleScratch);
            marqueeBox.style.left = `${Math.round(rectangleScratch.left)}px`;
            marqueeBox.style.top = `${Math.round(rectangleScratch.top)}px`;
            marqueeBox.style.width = `${Math.round(rectangleScratch.width)}px`;
            marqueeBox.style.height = `${Math.round(rectangleScratch.height)}px`;

            modifiersScratch.shiftKey = activeShiftKey;
            modifiersScratch.isFinal = false;
            options.onSelectionChange(rectangleScratch, modifiersScratch);
        },
        onEnd: (event?: PointerEvent): void => {
            const finalShift = (event ? isAdditiveSelectionModifier(event) : false) || activeShiftKey;
            if (!isMarqueeActive) {
                if (!finalShift) options.onClearSelection?.();
                return;
            }

            isMarqueeActive = false;
            marqueeBox.classList.add('ui-hidden');
            marqueeBox.remove();

            const endX = event?.clientX ?? startClientX;
            const endY = event?.clientY ?? startClientY;
            computeDragBoxRectangle(startClientX, startClientY, endX, endY, rectangleScratch);

            modifiersScratch.shiftKey = finalShift;
            modifiersScratch.isFinal = true;
            options.onSelectionChange(rectangleScratch, modifiersScratch);
        }
    });

    return (): void => {
        detachDrag();
        marqueeBox.remove();
    };
}