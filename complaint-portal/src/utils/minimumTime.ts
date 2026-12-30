/** Shortest time the loading screen stays up, so it never just flickers. */
export const MIN_LOADING_MS = 900;

export const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
