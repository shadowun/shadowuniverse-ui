// src/elements/basic/Svg.ts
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
    anchor: 'start' | 'middle' | 'end' = 'start'
): SVGTextElement {
    return createSvgNode({
        tag: 'text',
        className: 'ui-svg-label',
        attributes: { x, y, fill: fillColor, 'text-anchor': anchor },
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