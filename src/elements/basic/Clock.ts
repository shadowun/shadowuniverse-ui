// src/elements/basic/Clock.ts
import type { ElementHandle } from '../../contracts.ts';

export type ClockFormat = 'utc' | 'local';

export interface ClockOptions {
    format?: ClockFormat;
    className?: string;
}

const sharedLocalTimeFormatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

function formatCurrentTime(format: ClockFormat): string {
    const now = new Date();
    if (format === 'local') {
        return sharedLocalTimeFormatter.format(now);
    }
    return `${now.toISOString().substring(11, 19)} UTC`;
}

export function createClock(options: ClockOptions = {}): ElementHandle<HTMLSpanElement> {
    const format = options.format ?? 'utc';
    const element = document.createElement('span');
    element.className = options.className ? `ui-clock ${options.className}` : 'ui-clock';

    const tick = (): void => {
        element.textContent = formatCurrentTime(format);
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);

    return {
        element,
        dispose: (): void => {
            window.clearInterval(intervalId);
            element.remove();
        }
    };
}

export class UiClock extends HTMLElement {
    private intervalId?: number;

    static get observedAttributes(): string[] {
        return ['format'];
    }

    connectedCallback(): void {
        this.classList.add('ui-clock');
        this.startTimer();
    }

    disconnectedCallback(): void {
        if (this.intervalId !== undefined) {
            window.clearInterval(this.intervalId);
            this.intervalId = undefined;
        }
    }

    attributeChangedCallback(): void {
        if (this.isConnected) this.startTimer();
    }

    private startTimer(): void {
        if (this.intervalId !== undefined) window.clearInterval(this.intervalId);
        const format: ClockFormat = this.getAttribute('format') === 'local' ? 'local' : 'utc';
        const tick = (): void => {
            this.textContent = formatCurrentTime(format);
        };
        tick();
        this.intervalId = window.setInterval(tick, 1000);
    }
}

export function registerUiClock(): void {
    if (!customElements.get('ui-clock')) {
        customElements.define('ui-clock', UiClock);
    }
}