(() => {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const register = () => navigator.serviceWorker.register('/service-worker.js', {scope: '/'}).catch(error => console.warn('DataLearning installation:', error));
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, {once: true});
})();
