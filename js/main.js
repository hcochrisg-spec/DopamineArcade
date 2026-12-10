/* Dopamine Arcade boots here: register the offline cache, then start the arcade. */
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {
        /* offline play just stays unavailable on this browser */
      });
    });
  }

  if (!window.DA || !window.DA.start) {
    document.querySelector('#view').textContent = 'The arcade failed to load. Reload the page.';
    return;
  }
  window.DA.start();
})();
