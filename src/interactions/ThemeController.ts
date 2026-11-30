// src/interactions/ThemeController.ts
import {
    CONTRAST_MODES,
    DENSITY_MODES,
    THEME_MODES,
    UI_EVENTS,
    type ContrastMode,
    type DensityMode,
    type ThemeMode
} from '../contracts.ts';

export interface ThemeStorageKeys {
    readonly theme?: string;
    readonly density?: string;
    readonly contrast?: string;
}

export interface ThemeStateSnapshot {
    readonly theme: ThemeMode;
    readonly effectiveTheme: 'dark' | 'light';
    readonly density: DensityMode;
    readonly contrast: ContrastMode;
}

export interface ThemeControllerOptions {
    targetElement?: HTMLElement;
    defaultTheme?: ThemeMode;
    defaultDensity?: DensityMode;
    defaultContrast?: ContrastMode;
    persist?: boolean;
    storageKeys?: ThemeStorageKeys;
    onChange?: (state: ThemeStateSnapshot) => void;
}

export interface ThemeControllerHandle {
    getState(): ThemeStateSnapshot;
    setTheme(theme: ThemeMode): void;
    setDensity(density: DensityMode): void;
    setContrast(contrast: ContrastMode): void;
    refresh(): void;
    subscribe(listener: (state: ThemeStateSnapshot) => void): () => void;
    dispose(): void;
}

const DEFAULT_KEYS: Required<ThemeStorageKeys> = {
    theme: 'ui_theme_mode',
    density: 'ui_density_mode',
    contrast: 'ui_contrast_mode'
};

function readStorageValue(key: string): string | null {
    if (typeof localStorage === 'undefined') return null;
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStorageValue(key: string, value: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(key, value);
    } catch {
        // Ignore restricted storage or quota errors
    }
}

function parseThemeMode(raw: string | null, fallback: ThemeMode): ThemeMode {
    if (raw === THEME_MODES.DARK || raw === THEME_MODES.LIGHT || raw === THEME_MODES.SYSTEM) {
        return raw;
    }
    return fallback;
}

function parseDensityMode(raw: string | null, fallback: DensityMode): DensityMode {
    if (raw === DENSITY_MODES.COMPACT || raw === DENSITY_MODES.COMFORTABLE || raw === DENSITY_MODES.TOUCH) {
        return raw;
    }
    return fallback;
}

function parseContrastMode(raw: string | null, fallback: ContrastMode): ContrastMode {
    if (raw === CONTRAST_MODES.HIGH || raw === CONTRAST_MODES.NORMAL) {
        return raw;
    }
    if (raw === '1' || raw === 'true') return CONTRAST_MODES.HIGH;
    if (raw === '0' || raw === 'false') return CONTRAST_MODES.NORMAL;
    return fallback;
}

export function resolveEffectiveTheme(mode: ThemeMode): 'dark' | 'light' {
    if (mode === THEME_MODES.LIGHT) return 'light';
    if (mode === THEME_MODES.DARK) return 'dark';
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return 'dark';
}

export function createThemeController(options: ThemeControllerOptions = {}): ThemeControllerHandle {
    const targetElement = options.targetElement ?? (typeof document !== 'undefined' ? document.documentElement : null);
    const shouldPersist = options.persist ?? true;
    const storageKeys: Required<ThemeStorageKeys> = {
        theme: options.storageKeys?.theme ?? DEFAULT_KEYS.theme,
        density: options.storageKeys?.density ?? DEFAULT_KEYS.density,
        contrast: options.storageKeys?.contrast ?? DEFAULT_KEYS.contrast
    };

    const defaultTheme = options.defaultTheme ?? THEME_MODES.DARK;
    const defaultDensity = options.defaultDensity ?? DENSITY_MODES.COMFORTABLE;
    const defaultContrast = options.defaultContrast ?? CONTRAST_MODES.NORMAL;

    let currentTheme: ThemeMode = shouldPersist
        ? parseThemeMode(readStorageValue(storageKeys.theme), defaultTheme)
        : defaultTheme;
    let currentDensity: DensityMode = shouldPersist
        ? parseDensityMode(readStorageValue(storageKeys.density), defaultDensity)
        : defaultDensity;
    let currentContrast: ContrastMode = shouldPersist
        ? parseContrastMode(readStorageValue(storageKeys.contrast), defaultContrast)
        : defaultContrast;

    const listeners = new Set<(state: ThemeStateSnapshot) => void>();
    if (options.onChange) listeners.add(options.onChange);

    const buildSnapshot = (): ThemeStateSnapshot => ({
        theme: currentTheme,
        effectiveTheme: resolveEffectiveTheme(currentTheme),
        density: currentDensity,
        contrast: currentContrast
    });

    const applyToDom = (emitEvent: boolean): void => {
        const snapshot = buildSnapshot();
        if (targetElement) {
            targetElement.dataset.theme = snapshot.effectiveTheme;
            targetElement.dataset.density = snapshot.density;
            targetElement.dataset.contrast = snapshot.contrast;
            targetElement.style.colorScheme = snapshot.effectiveTheme;

            if (emitEvent && typeof CustomEvent === 'function') {
                targetElement.dispatchEvent(
                    new CustomEvent<ThemeStateSnapshot>(UI_EVENTS.THEME_CHANGE, {
                        detail: snapshot,
                        bubbles: true
                    })
                );
            }
        }

        if (emitEvent) {
            for (const listener of listeners) {
                listener(snapshot);
            }
        }
    };

    const mediaQuery = (typeof window !== 'undefined' && typeof window.matchMedia === 'function')
        ? window.matchMedia('(prefers-color-scheme: light)')
        : null;

    const handleSystemThemeChange = (): void => {
        if (currentTheme === THEME_MODES.SYSTEM) {
            applyToDom(true);
        }
    };

    const handleStorageEvent = (storageEvent: StorageEvent): void => {
        if (!shouldPersist) return;
        const changedKey = storageEvent.key;
        if (
            changedKey !== null &&
            changedKey !== storageKeys.theme &&
            changedKey !== storageKeys.density &&
            changedKey !== storageKeys.contrast
        ) {
            return;
        }
        currentTheme = parseThemeMode(readStorageValue(storageKeys.theme), defaultTheme);
        currentDensity = parseDensityMode(readStorageValue(storageKeys.density), defaultDensity);
        currentContrast = parseContrastMode(readStorageValue(storageKeys.contrast), defaultContrast);
        applyToDom(true);
    };

    mediaQuery?.addEventListener('change', handleSystemThemeChange);
    if (typeof window !== 'undefined' && shouldPersist) {
        window.addEventListener('storage', handleStorageEvent);
    }

    applyToDom(false);

    return {
        getState: buildSnapshot,
        setTheme: (theme: ThemeMode): void => {
            if (currentTheme === theme) return;
            currentTheme = theme;
            if (shouldPersist) writeStorageValue(storageKeys.theme, theme);
            applyToDom(true);
        },
        setDensity: (density: DensityMode): void => {
            if (currentDensity === density) return;
            currentDensity = density;
            if (shouldPersist) writeStorageValue(storageKeys.density, density);
            applyToDom(true);
        },
        setContrast: (contrast: ContrastMode): void => {
            if (currentContrast === contrast) return;
            currentContrast = contrast;
            if (shouldPersist) writeStorageValue(storageKeys.contrast, contrast);
            applyToDom(true);
        },
        refresh: (): void => {
            if (shouldPersist) {
                currentTheme = parseThemeMode(readStorageValue(storageKeys.theme), currentTheme);
                currentDensity = parseDensityMode(readStorageValue(storageKeys.density), currentDensity);
                currentContrast = parseContrastMode(readStorageValue(storageKeys.contrast), currentContrast);
            }
            applyToDom(true);
        },
        subscribe: (listener: (state: ThemeStateSnapshot) => void): (() => void) => {
            listeners.add(listener);
            listener(buildSnapshot());
            return (): void => {
                listeners.delete(listener);
            };
        },
        dispose: (): void => {
            mediaQuery?.removeEventListener('change', handleSystemThemeChange);
            if (typeof window !== 'undefined' && shouldPersist) {
                window.removeEventListener('storage', handleStorageEvent);
            }
            listeners.clear();
        }
    };
}