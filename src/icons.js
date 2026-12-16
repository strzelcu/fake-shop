const shapes = {
  bolt: '<path d="M13 2 4.5 13h6l-.5 9L19.5 11h-6l.5-9z"/>',
  shield: '<path d="M12 22c4-2 8-5.7 8-11V5l-8-3-8 3v6c0 5.3 4 9 8 11z"/><path d="m9 12 2 2 4-4"/>',
  truck: '<path d="M3 6h12v10H3zM15 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="18" cy="17" r="2"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  bag: '<path d="M5 8h14l1.5 13h-17L5 8zM9 10V6a3 3 0 0 1 6 0v4"/>',
  arrowRight: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  arrowUpRight: '<path d="M6 18 18 6M8 6h10v10"/>',
  arrowLeft: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  tag: '<path d="M20 13.5 13.5 20a2 2 0 0 1-2.8 0L3 12.3V4h8.3l8.7 6.7a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="8" r=".8"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M10 18h4"/>',
  bank: '<path d="m3 8 9-5 9 5v2H3V8Zm1 12h16M6 10v7m6-7v7m6-7v7"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3"/>',
  aperture: '<circle cx="12" cy="12" r="9"/><path d="m8.6 3.7 6 10.4m4.7-7.9H7.4m13.6 6.7-6-10.4m.4 17.8-6-10.4m-4.7 7.9h11.9M3 11.1l6 10.4"/>',
  sound: '<path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/>',
  flower: '<path d="M12 8c-5-8-11 0-5 3-8 2-3 11 2 5 0 8 10 6 7 0 6 5 10-4 3-5 6-5-2-10-7-3z"/><circle cx="12" cy="12" r="2"/>',
  controller: '<path d="M7 7h10c2 0 3 1 3.5 3l1 5a2.7 2.7 0 0 1-4.5 2.5L15 15H9l-2 2.5a2.7 2.7 0 0 1-4.5-2.5l1-5C4 8 5 7 7 7zM8 9v4m-2-2h4m5 0h.01m3 1h.01"/>',
  mountain: '<path d="m2 19 6-9 3 4 4-8 7 13H2zm11-9 2 2 2-1"/>',
  cup: '<path d="M4 8h14v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zm14 1h2a2 2 0 0 1 0 4h-2M3 21h16M8 5V3m5 2V3"/>',
  spark: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10z"/>',
};

export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] ?? ''}</svg>`;
}
