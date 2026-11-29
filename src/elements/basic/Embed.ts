// src/elements/basic/Embed.ts
export type EmbedAspectRatio = '16-9' | '21-9' | '4-3' | '1-1' | 'golden';

export interface EmbedOptions {
    ratio?: EmbedAspectRatio;
    child?: HTMLElement;
    className?: string;
}

export function createEmbed(options: EmbedOptions = {}): HTMLDivElement {
    const ratio = options.ratio ?? '16-9';
    const element = document.createElement('div');
    element.className = options.className
        ? `ui-embed ui-embed--${ratio} ${options.className}`
        : `ui-embed ui-embed--${ratio}`;
    if (options.child) element.appendChild(options.child);
    return element;
}

export class UiEmbed extends HTMLElement {
    static get observedAttributes(): string[] {
        return ['ratio'];
    }

    connectedCallback(): void {
        this.applyRatio();
    }

    attributeChangedCallback(): void {
        if (this.isConnected) this.applyRatio();
    }

    private applyRatio(): void {
        const ratio = (this.getAttribute('ratio') as EmbedAspectRatio | null) ?? '16-9';
        this.classList.add('ui-embed');
        this.classList.toggle('ui-embed--16-9', ratio === '16-9');
        this.classList.toggle('ui-embed--21-9', ratio === '21-9');
        this.classList.toggle('ui-embed--4-3', ratio === '4-3');
        this.classList.toggle('ui-embed--1-1', ratio === '1-1');
        this.classList.toggle('ui-embed--golden', ratio === 'golden');
    }
}

export function registerUiEmbed(): void {
    if (!customElements.get('ui-embed')) {
        customElements.define('ui-embed', UiEmbed);
    }
}