const TONES = ["cyan", "indigo", "violet", "magenta", "orange"] as const;

/** Tone name for the i-th item (same cycle as chipTone). */
export const toneName = (i: number) => TONES[i % TONES.length];

/** Icon chip classes for the i-th item, cycling through the logo colours (see globals.css). */
export const chipTone = (i: number) => `chip chip-${TONES[i % TONES.length]}`;
