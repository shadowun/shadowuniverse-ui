// src/elements/basic/Divider.ts
export interface DividerOptions {
    className?: string;
}

export function createDivider(options: DividerOptions = {}): HTMLHRElement {
    const dividerElement = document.createElement('hr');
    dividerElement.className = options.className ? `ui-divider ${options.className}` : 'ui-divider';
    return dividerElement;
}