const paths = {
  right: 'm9 6 6 6-6 6',
  history: 'M3 4v6h6M3 10a9 9 0 1 1 1 7m8-10v5l3 2',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  sliders: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  down: 'm6 9 6 6 6-6',
  copy: 'M9 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2ZM5 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2',
  company: 'M3 21h18M5 21V4q0-2 2-2h7q2 0 2 2v17m0-12h3q2 0 2 2v10M9 21v-4h3v4M9 6h.4m3 0h.4M9 10h.4m3 0h.4M9 13.5h.4m3 0h.4',
  print: 'M6 8V3h12v5M6 18H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 11h.1',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  truck: 'M3 17H2V5h13v12H8m7-9h4l3 5v4h-1m-6 0h1M8 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm13 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.4',
  check: 'm5 12 4 4L19 6',
  close: 'M6 6l12 12M6 18 18 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2'
};

export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
