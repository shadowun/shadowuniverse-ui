// src/elements/basic/Icon.ts
import type { ColorValue, ControlSize } from '../../contracts.ts';
import { setElementColor } from './ColorSwatch.ts';
import { createSvgNode, type SvgTagMap } from './Svg.ts';

export type IconName =
    | 'select' | 'hand' | 'draw' | 'rotate' | 'grid' | 'lock' | 'unlock' | 'mask'
    | 'plus' | 'trash' | 'copy' | 'up' | 'down' | 'chevron-right' | 'chevron-down'
    | 'play' | 'pause' | 'save' | 'reset' | 'gear' | 'close' | 'return' | 'dots'
    | 'timeline' | 'wave-linear' | 'wave-saw' | 'wave-tri' | 'wave-sine';

type IconPrimitiveTag = Extract<keyof SvgTagMap, 'path' | 'rect' | 'circle' | 'line' | 'polyline' | 'polygon'>;
type IconShapeSpec = readonly [tag: IconPrimitiveTag, attributes: Record<string, string | number>];

const ICON_SHAPES: Record<IconName, readonly IconShapeSpec[]> = {
    select: [['path', { d: 'M4 3l6 18 3-7 7-3L4 3z' }]],
    hand: [['path', { d: 'M19 12V8a1.5 1.5 0 0 0-3 0v3M16 11V5.5a1.5 1.5 0 0 0-3 0V11M13 11V6.5a1.5 1.5 0 0 0-3 0V14l-2-2a1.5 1.5 0 0 0-2.1 2.1L9.5 19A4.5 4.5 0 0 0 13 21h1.5a4.5 4.5 0 0 0 4.5-4.5V12z' }]],
    draw: [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2, 'stroke-dasharray': '5 3.5' }]],
    mask: [
        ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
        ['circle', { cx: 12, cy: 12, r: 4 }]
    ],
    grid: [
        ['rect', { x: 3, y: 3, width: 7, height: 7 }],
        ['rect', { x: 14, y: 3, width: 7, height: 7 }],
        ['rect', { x: 14, y: 14, width: 7, height: 7 }],
        ['rect', { x: 3, y: 14, width: 7, height: 7 }]
    ],
    lock: [
        ['rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }],
        ['path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }]
    ],
    unlock: [
        ['rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }],
        ['path', { d: 'M8 11V7a4 4 0 0 1 7.5-2' }]
    ],
    plus: [
        ['line', { x1: 12, y1: 4, x2: 12, y2: 20 }],
        ['line', { x1: 4, y1: 12, x2: 20, y2: 12 }]
    ],
    trash: [
        ['line', { x1: 3, y1: 6, x2: 21, y2: 6 }],
        ['path', { d: 'M18 6v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6' }],
        ['path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' }]
    ],
    copy: [
        ['rect', { x: 9, y: 9, width: 12, height: 12, rx: 2 }],
        ['path', { d: 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1' }]
    ],
    up: [['polyline', { points: '18 15 12 9 6 15' }]],
    down: [['polyline', { points: '6 9 12 15 18 9' }]],
    'chevron-right': [['polyline', { points: '9 18 15 12 9 6' }]],
    'chevron-down': [['polyline', { points: '6 9 12 15 18 9' }]],
    play: [['polygon', { points: '6 4 20 12 6 20 6 4', fill: 'currentColor', stroke: 'none' }]],
    pause: [
        ['rect', { x: 5, y: 4, width: 4.5, height: 16, rx: 1, fill: 'currentColor', stroke: 'none' }],
        ['rect', { x: 14.5, y: 4, width: 4.5, height: 16, rx: 1, fill: 'currentColor', stroke: 'none' }]
    ],
    save: [
        ['path', { d: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z' }],
        ['polyline', { points: '16 21 16 14 8 14 8 21' }],
        ['line', { x1: 8, y1: 7, x2: 14, y2: 7 }]
    ],
    reset: [
        ['polyline', { points: '3 4 3 10 9 10' }],
        ['path', { d: 'M4.5 15a8.5 8.5 0 1 0 1.5-8.5L3 10' }]
    ],
    gear: [
        ['circle', { cx: 12, cy: 12, r: 4.5 }],
        ['line', { x1: 12, y1: 2.5, x2: 12, y2: 5.5 }],
        ['line', { x1: 12, y1: 18.5, x2: 12, y2: 21.5 }],
        ['line', { x1: 2.5, y1: 12, x2: 5.5, y2: 12 }],
        ['line', { x1: 18.5, y1: 12, x2: 21.5, y2: 12 }],
        ['line', { x1: 5.3, y1: 5.3, x2: 7.5, y2: 7.5 }],
        ['line', { x1: 16.5, y1: 16.5, x2: 18.7, y2: 18.7 }],
        ['line', { x1: 18.7, y1: 5.3, x2: 16.5, y2: 7.5 }],
        ['line', { x1: 7.5, y1: 16.5, x2: 5.3, y2: 18.7 }]
    ],
    close: [
        ['line', { x1: 18, y1: 6, x2: 6, y2: 18 }],
        ['line', { x1: 6, y1: 6, x2: 18, y2: 18 }]
    ],
    return: [
        ['polyline', { points: '9 14 4 9 9 4' }],
        ['path', { d: 'M20 20v-7a4 4 0 0 0-4-4H4' }]
    ],
    rotate: [
        ['polyline', { points: '21 3 21 9 15 9' }],
        ['path', { d: 'M19.5 15a8.5 8.5 0 1 1-1.5-8.5L21 9' }]
    ],
    dots: [
        ['circle', { cx: 12, cy: 4, r: 2.5, fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: 12, cy: 12, r: 2.5, fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: 12, cy: 20, r: 2.5, fill: 'currentColor', stroke: 'none' }]
    ],
    timeline: [
        ['line', { x1: 8, y1: 3, x2: 8, y2: 21 }],
        ['rect', { x: 3, y: 6, width: 11, height: 4, rx: 1, fill: 'currentColor', stroke: 'none' }],
        ['rect', { x: 10, y: 14, width: 11, height: 4, rx: 1, fill: 'currentColor', stroke: 'none' }]
    ],
    'wave-linear': [['line', { x1: 4, y1: 18, x2: 20, y2: 6 }]],
    'wave-saw': [['polyline', { points: '4 18 18 6 18 18' }]],
    'wave-tri': [['polyline', { points: '3 18 12 6 21 18' }]],
    'wave-sine': [['path', { d: 'M2 12C6 3 9 3 12 12C15 21 18 21 22 12' }]]
};

export interface IconOptions {
    name: IconName;
    size?: ControlSize;
    color?: ColorValue;
    className?: string;
}

export function createIcon(options: IconOptions): SVGSVGElement {
    const size = options.size ?? 'sm';
    const shapes = ICON_SHAPES[options.name] ?? [];
    const children: SVGElement[] = [];

    for (let index = 0; index < shapes.length; index++) {
        const [tag, attributes] = shapes[index];
        children.push(createSvgNode({ tag, attributes }));
    }

    const svgElement = createSvgNode({
        tag: 'svg',
        className: options.className
            ? `ui-icon ui-icon--${size} ${options.className}`
            : `ui-icon ui-icon--${size}`,
        attributes: {
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 2.4,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'aria-hidden': 'true'
        },
        children
    });

    if (options.color) setElementColor(svgElement, options.color);
    return svgElement;
}