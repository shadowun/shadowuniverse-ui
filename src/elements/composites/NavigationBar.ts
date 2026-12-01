// src/elements/composites/NavigationBar.ts
const sharedLocalTimeFormatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

export interface NavigationItem {
    id: string;
    type: 'page' | 'app';
    label: string;
    href: string;
    icon: string;
    external: boolean;
}

const DEFAULT_PAGE_ITEMS: readonly NavigationItem[] = [
    { id: 'home', type: 'page', label: 'SHADOW UNIVERSE', href: 'https://www.shadowuniverse.xyz', icon: 'icon-home', external: false },
    { id: 'wtf', type: 'page', label: 'UNIVERSE.wtf', href: 'https://www.universe.wtf', icon: 'image-universewtf', external: false },
    { id: 'la', type: 'page', label: 'UNIVERSE.la', href: 'https://www.universe.la', icon: 'image-universela', external: false },
    { id: 'zmom', type: 'page', label: 'z.mom', href: 'https://z.mom', icon: 'icon-zmom', external: false },
    { id: 'eight-axis', type: 'page', label: '8x.is', href: 'https://8x.is', icon: 'icon-8xis', external: false }
];

const DEFAULT_APP_ITEMS: readonly NavigationItem[] = [
    { id: 'vimeo', type: 'app', label: 'Vimeo', href: 'https://www.vimeo.com/shadowuniverse', icon: 'icon-vimeo', external: true },
    { id: 'youtube', type: 'app', label: 'YouTube', href: 'https://www.youtube.com/channel/shadow-universe', icon: 'icon-youtube', external: true },
    { id: 'instagram', type: 'app', label: 'Instagram', href: 'https://www.instagram.com/shadowuniverse.xyz', icon: 'icon-instagram', external: true },
    { id: 'discord', type: 'app', label: 'Discord', href: 'https://discord.gg/JFtxx959', icon: 'icon-discord', external: true }
];

export class UiNavigationBar extends HTMLElement {
    private clockIntervalId?: number;

    static get observedAttributes(): string[] {
        return ['active-tab', 'pages-config', 'apps-config', 'active-app', 'notified-apps'];
    }

    connectedCallback(): void {
        this.render();
        this.startClock();
    }

    disconnectedCallback(): void {
        if (this.clockIntervalId !== undefined) {
            window.clearInterval(this.clockIntervalId);
            this.clockIntervalId = undefined;
        }
    }

    attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null): void {
        if (oldValue !== newValue && this.isConnected) {
            this.render();
            this.startClock();
        }
    }

    private startClock(): void {
        if (this.clockIntervalId !== undefined) window.clearInterval(this.clockIntervalId);
        const clockDisplay = this.querySelector('.ui-nav-clock-display');
        const updateClock = (): void => {
            if (clockDisplay) {
                const formattedTime = sharedLocalTimeFormatter.format(new Date());
                if (clockDisplay.textContent !== formattedTime) {
                    clockDisplay.textContent = formattedTime;
                }
            }
        };
        updateClock();
        this.clockIntervalId = window.setInterval(updateClock, 1000);
    }

    private parseItemsAttribute(
        attributeName: string,
        fallback: readonly NavigationItem[]
    ): readonly NavigationItem[] {
        const rawJson = this.getAttribute(attributeName);
        if (!rawJson) return fallback;
        try {
            const parsed = JSON.parse(rawJson) as unknown;
            if (Array.isArray(parsed)) return parsed as NavigationItem[];
        } catch (error) {
            console.error(`ui-navigation-bar: Invalid JSON in ${attributeName} attribute`, error);
        }
        return fallback;
    }

    private render(): void {
        const activeTab = this.getAttribute('active-tab') || 'home';
        const activeApp = this.getAttribute('active-app') || null;
        const notifiedIds = new Set(
            (this.getAttribute('notified-apps') || '')
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
        );

        const pageItems = this.parseItemsAttribute('pages-config', DEFAULT_PAGE_ITEMS);
        const appItems = this.parseItemsAttribute('apps-config', DEFAULT_APP_ITEMS);

        const buildNavList = (
            items: readonly NavigationItem[],
            activeId: string | null
        ): HTMLUListElement => {
            const listElement = document.createElement('ul');
            for (let index = 0; index < items.length; index++) {
                const item = items[index];
                const isActive = activeId === item.id;
                const hasNotification = notifiedIds.has(item.id);

                const listItem = document.createElement('li');
                listItem.className = `ui-nav-item ui-nav-item--${item.id}`;

                const anchor = document.createElement('a');
                anchor.href = item.href;
                anchor.className = `ui-nav-link${isActive ? ' is-active' : ''}${hasNotification ? ' has-notification' : ''}`;
                anchor.setAttribute('aria-label', item.label);
                if (isActive && item.type === 'page') anchor.setAttribute('aria-current', 'page');
                if (item.external) {
                    anchor.target = '_blank';
                    anchor.rel = 'noopener noreferrer';
                } else {
                    anchor.rel = 'noreferrer';
                }

                const iconSpan = document.createElement('span');
                iconSpan.className = `ui-nav-icon ${item.icon}`;
                iconSpan.setAttribute('aria-hidden', 'true');

                const labelSpan = document.createElement('span');
                labelSpan.className = 'ui-nav-label';
                labelSpan.textContent = item.label;

                anchor.append(iconSpan, labelSpan);
                listItem.appendChild(anchor);
                listElement.appendChild(listItem);
            }
            return listElement;
        };

        const navElement = document.createElement('nav');
        navElement.className = 'ui-navigation-bar';
        navElement.setAttribute('aria-label', 'Main Navigation');

        const pagesGroup = document.createElement('div');
        pagesGroup.className = 'ui-nav-group ui-nav-group--pages';
        pagesGroup.appendChild(buildNavList(pageItems, activeTab));

        const appsGroup = document.createElement('div');
        appsGroup.className = 'ui-nav-group ui-nav-group--apps';
        appsGroup.appendChild(buildNavList(appItems, activeApp));

        const clockWrapper = document.createElement('div');
        clockWrapper.className = 'ui-nav-clock';
        clockWrapper.setAttribute('aria-hidden', 'true');
        const clockSpan = document.createElement('span');
        clockSpan.className = 'ui-nav-clock-display';
        clockWrapper.appendChild(clockSpan);
        appsGroup.appendChild(clockWrapper);

        navElement.append(pagesGroup, appsGroup);
        this.replaceChildren(navElement);
    }
}

export function registerUiNavigationBar(): void {
    if (!customElements.get('ui-navigation-bar')) {
        customElements.define('ui-navigation-bar', UiNavigationBar);
    }
}