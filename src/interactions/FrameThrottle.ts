// src/interactions/FrameThrottle.ts
import { scheduleFrameWrite } from './FrameScheduler.ts';

export function createVoidFrameThrottle(callback: () => void): () => void {
    return (): void => {
        scheduleFrameWrite(callback);
    };
}

export function createFrameThrottle<TParameters extends unknown[]>(
    callback: (...parameters: TParameters) => void
): (...parameters: TParameters) => void {
    let latestParameters: TParameters | null = null;

    const flush = (): void => {
        if (latestParameters !== null) {
            const captured = latestParameters;
            latestParameters = null;
            callback(...captured);
        }
    };

    return (...parameters: TParameters): void => {
        latestParameters = parameters;
        scheduleFrameWrite(flush);
    };
}

export function createNumberFrameThrottle(
    callback: (value: number) => void
): (value: number) => void {
    let latestValue = 0;

    const flush = (): void => {
        callback(latestValue);
    };

    return (value: number): void => {
        latestValue = value;
        scheduleFrameWrite(flush);
    };
}