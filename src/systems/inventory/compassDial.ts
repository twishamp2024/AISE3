/**
 * The needle on screen, if the compass is showing. The frame loop turns it
 * directly, so React never re-renders for it.
 */
export const compassDial: { needle: SVGGElement | null } = { needle: null };
