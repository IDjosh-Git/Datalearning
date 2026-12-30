/* Subject shortcuts open the same library with a fresh set of filters. */
(() => {
  'use strict';
  const library = window.DALP_HUB;
  if (!library) return;

  for (const button of document.querySelectorAll('[data-arena-subject]')) {
    button.addEventListener('click', () => library.open(button.dataset.arenaSubject));
  }
})();
