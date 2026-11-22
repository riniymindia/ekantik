/* Runs in <head>, before first paint: restore a saved Night choice so
   the page never flashes the light theme first. Kept as a file, not an
   inline script, so the Content-Security-Policy can stay strict. */
try {
  if (localStorage.getItem('ekantik-mood') === 'night') {
    document.documentElement.setAttribute('data-mood', 'night');
  }
} catch (e) { /* storage blocked: the light default stands */ }
