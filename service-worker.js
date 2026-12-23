/* DataLearning offline caching retired. Installation only; never persist course or learner data. */
const publicPages = new Set(['/', '/start-here', '/courses', '/free-lesson', '/career-paths', '/public-pages/landing.html', '/public-pages/start-here.html', '/public-pages/free-lesson.html', '/public-pages/career-paths.html', '/course-info/catalog.html']);
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith('dalp-public-')).map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  // All protected routes, APIs, session requests and static assets go directly to the network.
  if (request.method !== 'GET' || request.mode !== 'navigate' || url.origin !== self.location.origin || url.search || !publicPages.has(url.pathname)) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#123B4A"><title>DataLearning offline</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#183047;color:#F7F2EA;font:16px system-ui,sans-serif}main{max-width:30rem;padding:2rem}small{color:#D9BFA4;letter-spacing:.12em}p{line-height:1.6}a{display:inline-block;background:#D9BFA4;color:#183047;border-radius:.6rem;padding:.8rem 1rem;text-decoration:none;font-weight:700}</style></head><body><main><small>DATALEARNING</small><h1>You are offline.</h1><p>Reconnect to securely access your lessons, practice tools and saved progress.</p><a href="/">Try again</a></main></body></html>',
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )));
});
