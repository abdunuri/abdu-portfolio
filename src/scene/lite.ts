/** Phones and tablets draw the same places in one light pass: no shadows, no glow passes, plain boxes, a small mirror. */
export const isLite = () => matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600
