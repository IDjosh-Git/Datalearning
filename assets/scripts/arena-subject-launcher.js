/* The Arena has one editor selector. The challenge library browses independently. */
(() => {
  'use strict';
  const selector = document.querySelector('.arena-selector-buttons');
  selector?.addEventListener('click', event => {
    const button = event.target.closest('[data-arena-subject]');
    if (button) document.dispatchEvent(new CustomEvent('dalp:workspace-subject', {
      detail: button.dataset.arenaSubject
    }));
  });
})();
