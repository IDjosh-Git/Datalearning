(() => {
  'use strict';

  if ('serviceWorker' in navigator && window.isSecureContext) {
    const register = () => navigator.serviceWorker.register('/service-worker.js', {scope: '/'}).catch(error => console.warn('DataLearning installation:', error));
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, {once: true});
  }

  const standalone = window.matchMedia('(display-mode: standalone)');
  let installPrompt;
  let installed = Boolean(navigator.standalone) || standalone.matches;

  function updateInstallControls() {
    document.querySelectorAll('[data-pwa-install-controls]').forEach(element => {
      element.hidden = installed;
    });
  }

  window.addEventListener('beforeinstallprompt', event => {
    const hasInstallControl = document.querySelector('[data-pwa-install]');
    if (!hasInstallControl) return;
    event.preventDefault();
    installPrompt = event;
  });

  window.addEventListener('appinstalled', () => {
    installed = true;
    installPrompt = null;
    updateInstallControls();
  });

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-pwa-install]');
    if (!button || installed) return;
    const help = button.parentElement.querySelector('[data-pwa-install-help]');
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      button.disabled = true;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice?.outcome === 'accepted') {
          installed = true;
          updateInstallControls();
        }
        return;
      } catch {
        // Fall through to the browser's manual install instructions.
      } finally {
        button.disabled = false;
      }
    }
    const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    help.textContent = appleMobile
      ? 'In Safari, tap Share, choose Add to Home Screen, then tap Add.'
      : 'Open your browser menu and choose Install app or Add to Home Screen, if available.';
    help.hidden = !help.hidden;
    button.setAttribute('aria-expanded', String(!help.hidden));
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateInstallControls, {once: true});
  } else updateInstallControls();
})();
