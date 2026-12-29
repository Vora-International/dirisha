// The tick: one tap marks a home as paid.
export const tick = (on, attr = '') =>
  `<button type="button" class="tick" aria-pressed="${!!on}" ${attr}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.500 12.500 4.200 4.200L18.500 8"/></svg></button>`;
