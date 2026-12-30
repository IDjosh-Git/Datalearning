/* The subject shortcuts reflect the loaded workspace, independently of browsing filters. */
(() => {
  'use strict';
  const buttons = document.querySelectorAll('[data-arena-subject]');
  const workspace = document.getElementById('practiceDetail');

  function sync() {
    for (const button of buttons) {
      const active = button.dataset.arenaSubject === workspace?.dataset.activeEditor;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('is-active', active);
    }
  }

  document.addEventListener('dalp:arena-editor-selected', sync);
  sync();
})();
