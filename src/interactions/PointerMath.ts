// src/interactions/PointerMath.ts

export interface Rectangle2D {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
}

export interface Bounds2D {
    x: number;
    y: number;
    width: number;
    height: number;
}

const normalizedPointScratch = { x: 0, y: 0 };

export function clampNumber(value: number, minimum: number, maximum: number): number {
    return value < minimum ? minimum : (value > maximum ? maximum : value);
}

export function computeDragBoxRectangle(
    startX: number,
    startY: number,
    currentX: number,
    currentY: number,
    target?: Rectangle2D
): Rectangle2D {
    const left = Math.min(startX, currentX);
    const right = Math.max(startX, currentX);
    const top = Math.min(startY, currentY);
    const bottom = Math.max(startY, currentY);

    if (target) {
        target.left = left;
        target.top = top;
        target.right = right;
        target.bottom = bottom;
        target.width = right - left;
        target.height = bottom - top;
        return target;
    }

    return { left, top, right, bottom, width: right - left, height: bottom - top };
}

export function rectanglesIntersect(
    first: Rectangle2D | DOMRectReadOnly,
    second: Rectangle2D | DOMRectReadOnly
): boolean {
    return !(
        first.right < second.left ||
        first.left > second.right ||
        first.bottom < second.top ||
        first.top > second.bottom
    );
}

export function isPointInRectangle(
    x: number,
    y: number,
    rectangle: Rectangle2D | DOMRectReadOnly,
    padding: number = 0
): boolean {
    return (
        rectangle.width > 0 &&
        rectangle.height > 0 &&
        x >= rectangle.left - padding &&
        x <= rectangle.right + padding &&
        y >= rectangle.top - padding &&
        y <= rectangle.bottom + padding
    );
}

export function isPointInPolygon(
    pointX: number,
    pointY: number,
    flatPoints: ArrayLike<number>,
    vertexCount?: number
): boolean {
    const count = vertexCount !== undefined ? vertexCount : (flatPoints.length >>> 1);
    if (count < 3) return false;

    let isInside = false;
    for (let index = 0, previous = count - 1; index < count; previous = index++) {
        const currentX = flatPoints[index * 2];
        const currentY = flatPoints[index * 2 + 1];
        const previousX = flatPoints[previous * 2];
        const previousY = flatPoints[previous * 2 + 1];

        const crossesRay = ((currentY > pointY) !== (previousY > pointY)) &&
            (pointX < ((previousX - currentX) * (pointY - currentY)) / ((previousY - currentY) || 1e-9) + currentX);
        if (crossesRay) isInside = !isInside;
    }
    return isInside;
}

export function clientToNormalizedStage(
    clientX: number,
    clientY: number,
    containerRect: DOMRectReadOnly,
    stageBounds: Bounds2D,
    outerBounds?: Bounds2D
): { x: number; y: number } {
    const safeWidth = Math.max(0.0001, stageBounds.width);
    const safeHeight = Math.max(0.0001, stageBounds.height);

    const rawX = (clientX - containerRect.left - stageBounds.x) / safeWidth;
    const rawY = 1.0 - ((clientY - containerRect.top - stageBounds.y) / safeHeight);

    let minimumX = -64.0;
    let maximumX = 65.0;
    let minimumY = -64.0;
    let maximumY = 65.0;

    if (outerBounds && outerBounds.width > 0 && outerBounds.height > 0) {
        const ratioX = Math.max(1.0, outerBounds.width / safeWidth);
        const ratioY = Math.max(1.0, outerBounds.height / safeHeight);
        minimumX = 0.5 - ratioX;
        maximumX = 0.5 + ratioX;
        minimumY = 0.5 - ratioY;
        maximumY = 0.5 + ratioY;
    }

    normalizedPointScratch.x = clampNumber(rawX, minimumX, maximumX);
    normalizedPointScratch.y = clampNumber(rawY, minimumY, maximumY);
    return normalizedPointScratch;
}

export function clientXToNormalized01(clientX: number, rectangle: DOMRectReadOnly): number {
    if (rectangle.width <= 0) return 0;
    return clampNumber((clientX - rectangle.left) / rectangle.width, 0.0, 1.0);
}