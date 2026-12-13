const paths = {
  plus:'M12 5v14M5 12h14',
  minus:'M5 12h14',
  reset:'M4 5v5h5 M4.2 10a8 8 0 1 1 .5 6',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  exit:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  door:'M4 20v-9l6-7h10v16zM4 11h16m-6 3h3',
  spin:'M3 13a9 9 0 1 0 2.8-7.5L3 8m0-5v5h5M10 9l5 3-5 3z',
  orbit:'M5 7C2 8 1 10 1 12c0 3 4 5 11 5s11-2 11-5c0-2-1-4-5-5M9 14l3 3-3 3M11 8a1 1 0 1 1 2 0 1 1 0 1 1-2 0',
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  external:'M6 18 18 6M7 6h11v11',
  close:'M6 6l12 12M18 6 6 18',
  github:'M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.41-4.04-1.41-.55-1.38-1.34-1.75-1.34-1.75-1.09-.75.08-.74.08-.74 1.21.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49.99.11-.77.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.29-1.23 3.29-1.23.66 1.65.24 2.87.12 3.18a4.64 4.64 0 0 1 1.24 3.22c0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z'
}
export function icon(el, name) {
  el.innerHTML = '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
}
for (const el of document.querySelectorAll('[data-i]')) icon(el, el.dataset.i)
