const FULL = { brush: 1400, wheel: 1000, console: 1800, foam: 1800, seats: 1400, dogs: 1400, glass: 1920, warsaw: 1920 }

export type PhotoName = keyof typeof FULL

export const srcSet = (name: PhotoName) =>
  [`/img/${name}-800.webp 800w`, FULL[name] > 1400 ? `/img/${name}-1400.webp 1400w` : '', `/img/${name}-full.webp ${FULL[name]}w`].filter(Boolean).join(', ')

export const src = (name: PhotoName) => `/img/${name}-full.webp`
