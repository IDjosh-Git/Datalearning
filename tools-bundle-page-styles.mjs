import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { cleanStylesheet } from './tools-clean-deployment-styles.mjs';
import { compactCss } from './tools-optimize-deployment.mjs';
import { restrictedKind } from './lib/server-auth.js';

// Combine only consecutive, ordinary first-party links. The output lives beside
// the sources so relative CSS URLs keep resolving to the same assets.
const links = /(?:<link\s+(?:rel=["']stylesheet["']\s+href=["'][^"']+["']|href=["'][^"']+["']\s+rel=["']stylesheet["'])\s*\/?>\s*){2,}/gi;
const filePath = /^\/assets\/styles\/[\w.-]+\.css$/;

export function bundlePageStyles(output) {
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? (entry.name === 'assets' || entry.name === 'downloads' ? [] : walk(file)) : [file];
  });
  const guideCss = fs.readFileSync(path.join(output, 'public-course-guide.css'), 'utf8');
  let removedLinks = 0;
  let duplicateRules = 0;
  let duplicateBytes = 0;
  let compactBytes=0;
  const bundles = new Map();
  for (const file of walk(output).filter(name => name.endsWith('.html'))) {
    const relative = path.relative(output, file).split(path.sep).join('/');
    const page = new URL(relative, 'https://local.invalid/');
    let html = fs.readFileSync(file, 'utf8');
    const guideLink = '<link rel="stylesheet" href="/public-course-guide.css">';
    const inlineGuide = html.match(/<style id="public-critical-styles">([\s\S]*?)<\/style>/);
    const externalGuide = html.match(/<link\b(?=[^>]*\bhref=["']\/public-course-guide\.css["'])(?=[^>]*\brel=["']stylesheet["'])[^>]*>/i);
    if (inlineGuide?.[1] === guideCss && externalGuide) {
      // The same sheet appeared twice. Keep its later position in the cascade.
      html = html.replace(externalGuide[0], '').replace(inlineGuide[0], guideLink);
    }
    if (relative.startsWith('courses/')) {
      html = html.replace('</head>', '<link rel="stylesheet" href="/assets/styles/learner-journey.css">\n</head>');
    }
    html = html.replace(links, group => {
      const tags = [...group.matchAll(/<link\b[^>]+>/gi)].map(match => match[0]);
      const outputTags = [];
      let run = [];
      function flush() {
        if (run.length < 2) {
          outputTags.push(...run.map(item => item.tag));
        } else {
          const combined = run.map(item => item.css).join('\n');
          const scope = run[0].scope;
          const key = scope + ':' + combined;
          let filename = bundles.get(key);
          if (!filename) {
            const { css: cleaned, duplicates } = cleanStylesheet(combined, file);
            const css=compactCss(cleaned,file);
            duplicateRules += duplicates;
            duplicateBytes += Buffer.byteLength(combined) - Buffer.byteLength(cleaned);
            compactBytes += Buffer.byteLength(cleaned)-Buffer.byteLength(css);
            filename = 'route-' + scope + '-' + createHash('sha256').update(css).digest('hex').slice(0, 16) + '.css';
            fs.writeFileSync(path.join(output, 'assets/styles', filename), css);
            bundles.set(key, filename);
          }
          outputTags.push('<link rel="stylesheet" href="/assets/styles/' + filename + '">');
          removedLinks += run.length - 1;
        }
        run = [];
      }
      for (const tag of tags) {
        const url = new URL(tag.match(/\bhref=["']([^"']+)["']/i)[1], page);
        if (url.origin !== page.origin || !filePath.test(url.pathname)) {
          flush();
          outputTags.push(tag);
          continue;
        }
        const source = path.join(output, url.pathname.slice(1));
        if (!fs.existsSync(source)) { flush(); outputTags.push(tag); continue; }
        const css = fs.readFileSync(source, 'utf8').replace(/^\uFEFF?@charset\s+"UTF-8";\s*/i, '').replace(/^@charset\s+"UTF-8";\s*/i, '');
        if (/@(?:import|namespace|charset)\b/i.test(css)) { flush(); outputTags.push(tag); continue; }
        const scope = { public: 'public', appAsset: 'app', adminAsset: 'admin' }[restrictedKind(url.pathname)];
        if (!scope) { flush(); outputTags.push(tag); continue; }
        if (run.length && run[0].scope !== scope) flush();
        run.push({ tag, css, scope });
      }
      flush();
      return outputTags.join('\n') + '\n';
    });
    fs.writeFileSync(file, html);
  }
  console.log(`Consolidated ${removedLinks} stylesheet links and removed ${duplicateRules} repeated bundle rules (${duplicateBytes} bytes); bundle minification saved ${compactBytes} bytes.`);
}
