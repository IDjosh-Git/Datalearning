import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const publicSpeedInsightsRoutes = new Map([
  ['public-pages/landing.html', '/'],
  ['public-pages/start-here.html', '/start-here'],
  ['public-pages/free-lesson.html', '/free-lesson'],
  ['public-pages/career-paths.html', '/career-paths'],
  ['course-info/catalog.html', '/courses'],
  ...['introduction', 'excel', 'sql', 'powerbi', 'tableau', 'powerquery', 'statistics', 'python', 'ai']
    .map(course => ['course-info/' + course + '.html', '/courses/' + course])
]);

function collectPublicVitals(route, sourcePath) {
  if (location.origin !== 'https://datalearning.vercel.app' ||
      ![route, '/' + sourcePath].includes(location.pathname) || location.search || location.hash ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;

  const canonicalUrl = location.origin + route;
  window.si ||= (...args) => (window.siq ||= []).push(args);
  window.si('beforeSend', event => location.search || location.hash ? null : { ...event, url: canonicalUrl });

  const script = document.createElement('script');
  script.src = '/_vercel/speed-insights/script.js';
  script.dataset.route = route;
  script.dataset.sampleRate = '0.25';
  script.dataset.softNavs = 'false';
  document.head.append(script);
}

export function addPublicSpeedInsights(output) {
  for (const [file, route] of publicSpeedInsightsRoutes) {
    const path = join(output, file);
    const html = readFileSync(path, 'utf8');
    if (!html.includes('</body>')) throw new Error('Missing body in speed insights route ' + file);
    const tag = '<script>(' + collectPublicVitals.toString() + ')(' + JSON.stringify(route) + ', ' + JSON.stringify(file) + ');</script>';
    writeFileSync(path, html.replace('</body>', () => tag + '</body>'));
  }
}
