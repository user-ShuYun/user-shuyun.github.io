const paths = {
  orbit: '<ellipse cx="12" cy="12" rx="10.3" ry="4.8" transform="rotate(-40 12 12)"/><ellipse cx="12" cy="12" rx="6.8" ry="8.1" transform="rotate(-40 12 12)"/><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/>',
  grid: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.4"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.4"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.4"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.4"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>',
  moon: '<path d="M20.5 14.3A8.8 8.8 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8Z"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .9a11.1 11.1 0 0 0-3.51 21.64c.56.1.76-.24.76-.54v-2.06c-3.09.67-3.74-1.32-3.74-1.32-.51-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.7 1.15 1.7 1.15 1 1.7 2.6 1.2 3.24.92.1-.72.39-1.21.71-1.49-2.47-.28-5.06-1.23-5.06-5.48 0-1.21.43-2.19 1.14-2.97-.12-.28-.49-1.41.11-2.94 0 0 .93-.3 3.05 1.13a10.62 10.62 0 0 1 5.55 0c2.12-1.43 3.05-1.13 3.05-1.13.6 1.53.23 2.66.11 2.94.71.78 1.14 1.76 1.14 2.97 0 4.26-2.59 5.19-5.07 5.47.4.35.76 1.02.76 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  external: '<path d="M6 18 18 6M7 6h11v11"/>',
  play: '<path d="m8 4 12 8-12 8z"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-2 18"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
  game: '<path d="M7.5 8h9c2 0 3 1.4 3.7 4.3l.8 3.3c.8 3.6-1.1 4.8-3.5 2.6L15.2 16H8.8l-2.3 2.2C4 20.4 2.2 19.2 3 15.6l.8-3.3C4.5 9.4 5.5 8 7.5 8Z"/><path d="M8.5 10.8v3.7m-1.9-1.9h3.8m5.2-.8h.1m2.1 1.8h.1"/>',
  shield: '<path d="m12 2 8 3v6c0 5-3.3 8.5-8 11-4.7-2.5-8-6-8-11V5z"/><path d="m8.6 11.8 2.5 2.5 4.8-5.2"/>',
  flask: '<path d="M9 3h6m-5 0v6l-6 9.3A1.8 1.8 0 0 0 5.5 21h13a1.8 1.8 0 0 0 1.5-2.7L14 9V3m-7 12h10"/>',
  scan: '<circle cx="10.5" cy="10.5" r="6.6"/><path d="m16 16 4.7 4.7"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15.5 8V5.2A2.2 2.2 0 0 0 13.3 3H5.2A2.2 2.2 0 0 0 3 5.2v8.1a2.2 2.2 0 0 0 2.2 2.2H8"/>',
  link: '<path d="m10 13 4-4m-5.8 6.8-1 1a3.6 3.6 0 0 1-5.1-5.1l4.1-4.1a3.6 3.6 0 0 1 5.1 0m.4 8.7a3.6 3.6 0 0 0 5.1 0l4.1-4.1a3.6 3.6 0 0 0-5.1-5.1l-1 1"/>',
  bell: '<path d="M5 16c2-2 2-3 2-6a5 5 0 0 1 10 0c0 3 0 4 2 6l1 1H4zM10 20c1 1 3 1 4 0"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  mail: '<rect x="2.8" y="5" width="18.4" height="14" rx="2.5"/><path d="m3.5 6 8.5 6 8.5-6"/>',
  bilibili: '<rect x="3" y="6.5" width="18" height="14.5" rx="3"/><path d="m7 3 3 3m7-3-3 3m-7 6h2m6 0h2m-7 3q2 2 4 0"/>',
  xiaohongshu: '<path d="M4 5h11v14H4zM15 8h3l2 2v9h-5M7 9h5m-5 4h5"/>',
  qr: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h4m-8 4h4m4-2v2"/>',
  video: '<rect x="2.8" y="5" width="18.4" height="14" rx="2.6"/><path d="m10 9.2 5.2 2.8L10 14.8z"/>',
  slides: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8 20h8m-4-3.5V20M7.5 8.5h4.5m-4.5 3h9"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M4.5 17.5v1.3A1.7 1.7 0 0 0 6.2 20.5h11.6a1.7 1.7 0 0 0 1.7-1.7v-1.3"/>',
  chevronLeft: '<path d="m14.5 6-6 6 6 6"/>',
  chevronRight: '<path d="m9.5 6 6 6-6 6"/>',
  expand: '<path d="M4 9V4h5m11 5V4h-5M4 15v5h5m11-5v5h-5"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M12 12 4 7.5m8 4.5 8-4.5M12 12v9"/>',
  book: '<path d="M3.5 6A2.5 2.5 0 0 1 6 3.5h4.5A1.5 1.5 0 0 1 12 5v15.5a1.5 1.5 0 0 0-1.5-1.5H6A2.5 2.5 0 0 0 3.5 21V6Zm17 0A2.5 2.5 0 0 0 18 3.5h-4.5A1.5 1.5 0 0 0 12 5v15.5a1.5 1.5 0 0 1 1.5-1.5H18a2.5 2.5 0 0 1 2.5 2V6Z"/>',
} as const

export type IconName = keyof typeof paths

export function icon(name: IconName, extra = ''): string {
  return `<svg class="icon ${extra}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`
}
