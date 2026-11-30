// src/elements/basic/Svg.ts
import type { Bounds2D } from '../../interactions/PointerMath.ts';
import { POINTER_BUTTON } from '../../contracts.ts';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export interface SvgTagMap {
    svg: SVGSVGElement;
    path: SVGPathElement;
    polygon: SVGPolygonElement;
    rect: SVGRectElement;
    circle: SVGCircleElement;
    line: SVGLineElement;
    text: SVGTextElement;
    g: SVGGElement;
    polyline: SVGPolylineElement;
}

export interface SvgNodeOptions<TTag extends keyof SvgTagMap> {
    tag: TTag;
    attributes?: Record<string, string | number>;
    style?: Partial<CSSStyleDeclaration>;
    children?: readonly SVGElement[];
    textContent?: string;
    className?: string;
    onPointerDown?: (event: PointerEvent) => void;
}

export function createSvgNode<TTag extends keyof SvgTagMap>(
    options: SvgNodeOptions<TTag>
): SvgTagMap[TTag] {
    const node = document.createElementNS(SVG_NAMESPACE, options.tag) as unknown as SvgTagMap[TTag];

    if (options.className) {
        node.setAttribute('class', options.className);
    }
    if (options.attributes) {
        for (const [key, value] of Object.entries(options.attributes)) {
            node.setAttribute(key, value.toString());
        }
    }
    if (options.style) {
        Object.assign(node.style, options.style);
    }
    if (options.textContent !== undefined) {
        node.textContent = options.textContent;
    }
    if (options.children) {
        for (let index = 0; index < options.children.length; index++) {
            node.appendChild(options.children[index]);
        }
    }
    if (options.onPointerDown) {
        node.addEventListener('pointerdown', (rawEvent: Event): void => {
            options.onPointerDown!(rawEvent as PointerEvent);
        });
    }

    return node;
}

export function createSvgLabel(
    x: number,
    y: number,
    text: string,
    fillColor: string = 'currentColor',
    anchor: 'start' | 'middle' | 'end' = 'start',
    fontSize?: string
): SVGTextElement {
    const attributes: Record<string, string | number> = {
        x,
        y,
        fill: fillColor,
        'text-anchor': anchor
    };
    if (fontSize) attributes['font-size'] = fontSize;
    return createSvgNode({
        tag: 'text',
        className: 'ui-svg-label',
        attributes,
        textContent: text
    });
}

export function createSvgPolyline(
    points: string,
    strokeColor: string,
    dashArray?: string,
    strokeWidth: number | string = 1
): SVGPolylineElement {
    const attributes: Record<string, string | number> = {
        points,
        fill: 'none',
        stroke: strokeColor,
        'stroke-width': strokeWidth
    };
    if (dashArray) attributes['stroke-dasharray'] = dashArray;
    return createSvgNode({
        tag: 'polyline',
        className: 'ui-svg-noninteractive',
        attributes
    });
}

export interface SvgHandleOptions {
    cx: number;
    cy: number;
    radius?: number;
    fill?: string;
    stroke?: string;
    strokeWidth?: number | string;
    cursor?: string;
    className?: string;
    onPointerDown?: (event: PointerEvent) => void;
}

export function createSvgHandle(options: SvgHandleOptions): SVGCircleElement {
    return createSvgNode({
        tag: 'circle',
        className: options.className,
        attributes: {
            cx: options.cx,
            cy: options.cy,
            r: options.radius ?? 6,
            fill: options.fill ?? '#ffffff',
            stroke: options.stroke ?? 'var(--ui-color, var(--ui-color-accent))',
            'stroke-width': options.strokeWidth ?? 2,
            'data-interactive': '1'
        },
        style: options.onPointerDown
            ? { cursor: options.cursor ?? 'move' }
            : { pointerEvents: 'none' },
        onPointerDown: options.onPointerDown
    });
}

export interface SvgPolygonMidpointsOptions {
    parentGroup: SVGGElement;
    points: ArrayLike<number>;
    baseOffset?: number;
    vertexCount: number;
    bounds: Bounds2D;
    fill?: string;
    stroke?: string;
    radius?: number;
    cursor?: string;
    onInsertMidpoint: (event: PointerEvent, insertAfterIndex: number, midU: number, midV: number) => void;
}

export function appendSvgPolygonMidpoints(options: SvgPolygonMidpointsOptions): void {
    const { parentGroup, points, vertexCount, bounds, onInsertMidpoint } = options;
    const base = options.baseOffset ?? 0;
    const fill = options.fill ?? 'var(--ui-color, var(--ui-color-accent))';
    const stroke = options.stroke ?? '#000000';
    const radius = options.radius ?? 4;
    const cursor = options.cursor ?? 'copy';

    for (let index = 0; index < vertexCount; index++) {
        const nextIndex = (index + 1) % vertexCount;
        const midU = (points[base + index * 2] + points[base + nextIndex * 2]) * 0.5;
        const midV = (points[base + index * 2 + 1] + points[base + nextIndex * 2 + 1]) * 0.5;
        const cx = bounds.x + midU * bounds.width;
        const cy = bounds.y + (1.0 - midV) * bounds.height;

        parentGroup.appendChild(
            createSvgNode({
                tag: 'circle',
                attributes: {
                    cx,
                    cy,
                    r: radius,
                    fill,
                    stroke,
                    'stroke-width': 1,
                    'data-interactive': '1'
                },
                style: { cursor },
                onPointerDown: (event: PointerEvent): void => {
                    if (event.button !== POINTER_BUTTON.PRIMARY || event.altKey) return;
                    onInsertMidpoint(event, index, midU, midV);
                }
            })
        );
    }
}