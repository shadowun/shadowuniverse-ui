// src/elements/containers/Cluster.ts
export type ClusterGap = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface ClusterOptions {
    gap?: ClusterGap;
    wrap?: boolean;
    direction?: 'row' | 'column';
    className?: string;
}

export function createCluster(
    children: readonly HTMLElement[] = [],
    options: ClusterOptions = {}
): HTMLDivElement {
    const gap = options.gap ?? 'xs';
    const direction = options.direction ?? 'row';
    const classes = [
        direction === 'column' ? 'ui-flex-col' : 'ui-flex-row',
        `ui-gap-${gap}`
    ];
    if (options.wrap) classes.push('ui-flex-wrap');
    if (options.className) classes.push(options.className);

    const element = document.createElement('div');
    element.className = classes.join(' ');
    if (children.length > 0) element.append(...children);
    return element;
}