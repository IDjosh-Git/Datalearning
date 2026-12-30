/* Accessible challenge selection for Practice Arena. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const modal = $('#challengeModal');
  const launch = $('#hubOpen');
  const close = $('#hubClose');
  if (!modal || !launch || !close) return;
  const shortcut = launch.querySelector('[data-practice-shortcut]');
  if (shortcut && /Mac|iPhone|iPad/i.test(navigator.platform || '')) shortcut.textContent = '⌘ K';


  const dialog = $('#practiceLibraryDialog');
  const search = $('#hubSearch');
  const compact = window.matchMedia('(max-width: 720px)');
  let previousFocus = null;
  let background = [];

  function show(subject, focusSearch = !compact.matches) {
    if (!modal.hidden) return;
    previousFocus = document.activeElement;
    if (subject) document.dispatchEvent(new CustomEvent('dalp:library-subject', {detail: subject}));
    // The body-level modal stays above the global navigation.
    if (modal.parentElement !== document.body) document.body.appendChild(modal);
    modal.hidden = false;
    document.body.classList.add('hub-modal-open');
    document.documentElement.classList.add('dl-arena-modal-open');
    background = Array.from(document.body.children).filter(element =>
      element !== modal && !element.inert && !element.matches('script, style, link')
    );
    background.forEach(element => { element.inert = true; });
    (focusSearch ? search : dialog)?.focus({preventScroll: true});
  }

  function hide(focusTarget = previousFocus) {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('hub-modal-open');
    document.documentElement.classList.remove('dl-arena-modal-open');
    background.forEach(element => { element.inert = false; });
    background = [];
    if (focusTarget?.isConnected) focusTarget.focus({preventScroll: !focusTarget.matches('#arenaChallengeTitle')});
    previousFocus = null;
  }

  launch.addEventListener('click', () => show());
  close.addEventListener('click', () => hide());
  modal.addEventListener('click', event => {
    if (event.target.closest('[data-hub-close]')) hide();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.isComposing && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      modal.hidden ? show(undefined, true) : hide();
      return;
    }
    if (modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      hide();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...modal.querySelectorAll('summary,button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]')]
      .filter(element => element.getClientRects().length && (!element.closest('details:not([open])') || element.matches('summary')));
    if (!focusable.length) return;
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  window.DALP_HUB = {open: show, close: hide};
})();
