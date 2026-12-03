/* A refresh opens at the beginning, at the light: not where the last visit
   stopped, and not at a #section left in the address by a link clicked
   earlier (Reserve yours adds #order). */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) {
  history.replaceState(null, '', location.pathname + location.search);
  /* the browser still jumps to the old #section as the page is built */
  var toTop = function () { scrollTo(0, 0); };
  addEventListener('DOMContentLoaded', toTop);
  addEventListener('load', toTop);
}

/* Runs in <head>, before first paint. A saved choice (Day or Night) wins;
   with none saved, the CSS follows the device's own light or dark setting.
   Kept as a file, not an inline script, so a strict CSP can stay strict. */
try {
  var saved = localStorage.getItem('ekantik-mood');
  if (saved === 'night' || saved === 'day') {
    document.documentElement.setAttribute('data-mood', saved);
  }
} catch (e) { /* storage blocked: the device setting decides */ }
