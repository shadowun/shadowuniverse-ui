// src/interactions/FrameThrottle.ts

export function createFrameThrottle<TArguments extends unknown[]>(
    callback: (...args: TArguments) => void
): (...args: TArguments) => void {
    let pendingFrameId: number | null = null;
    let latestArguments: TArguments | null = null;

    return (...args: TArguments): void => {
        latestArguments = args;
        if (pendingFrameId !== null) return;

        pendingFrameId = requestAnimationFrame((): void => {
            pendingFrameId = null;
            if (latestArguments !== null) {
                const captured = latestArguments;
                latestArguments = null;
                callback(...captured);
            }
        });
    };
}

export function createNumberFrameThrottle(
    callback: (value: number) => void
): (value: number) => void {
    let pendingFrameId: number | null = null;
    let latestValue = 0;

    const flush = (): void => {
        pendingFrameId = null;
        callback(latestValue);
    };

    return (value: number): void => {
        latestValue = value;
        if (pendingFrameId === null) {
            pendingFrameId = requestAnimationFrame(flush);
        }
    };
}