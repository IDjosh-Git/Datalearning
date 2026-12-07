import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

function filesUnder(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(file) : [file];
  });
}

// Keep the last identical rule in each cascade context. Leave partially
// overlapping declarations, keyframes, layer ordering and fallbacks intact.
export function cleanStylesheet(source, from) {
  const root = postcss.parse(source, { from });
  let duplicates = 0;
  function clean(container) {
    const seen = new Set();
    for (const node of [...container.nodes].reverse()) {
      if (node.type === 'atrule' && node.nodes && /^(media|supports|container|layer)$/i.test(node.name)) clean(node);
      if (node.type !== 'rule' || node.nodes.some(child => child.type !== 'decl')) continue;
      const key = JSON.stringify([node.selector, node.nodes.map(({ prop, value, important, raws }) =>
        [prop, value, Boolean(important), raws.value?.raw])]);
      if (!seen.has(key)) { seen.add(key); continue; }
      node.remove();
      duplicates++;
    }
  }
  clean(root);
  return { css: root.toString(), duplicates };
}

export function cleanDeploymentStyles(output) {
  const paths = filesUnder(output);
  const styleDirectory = path.join(output, 'assets', 'styles');
  const candidates = new Map(paths.filter(file => path.dirname(file) === styleDirectory && file.endsWith('.css'))
    .map(file => [path.basename(file), file]));
  // Allow names from markup, JS, manifests and service workers, then follow
  // CSS imports transitively. Also retain dynamically addressed stylesheets.
  const used = new Set();
  const visit = source => {
    for (const match of source.matchAll(/[\w.-]+\.css\b/g)) {
      const name = match[0];
      if (!candidates.has(name) || used.has(name)) continue;
      used.add(name);
      visit(fs.readFileSync(candidates.get(name), 'utf8'));
    }
  };
  for (const file of paths.filter(name => /\.(html|m?js|json|webmanifest|svg)$/i.test(name))) {
    visit(fs.readFileSync(file, 'utf8'));
  }
  visit(fs.readFileSync(path.join(output, 'public-course-guide.css'), 'utf8'));

  let removedFiles = 0;
  let removedBytes = 0;
  let duplicates = 0;
  for (const [name, file] of [...candidates, ['public-course-guide.css', path.join(output, 'public-course-guide.css')]]) {
    const source = fs.readFileSync(file, 'utf8');
    if (!used.has(name) && name !== 'public-course-guide.css') {
      fs.unlinkSync(file);
      removedFiles++;
      removedBytes += Buffer.byteLength(source);
      continue;
    }
    if (/^route-(?:public|app|admin)-[a-f0-9]{16}\.css$/.test(name)) continue;
    const result = cleanStylesheet(source, file);
    if (result.duplicates) fs.writeFileSync(file, result.css);
    duplicates += result.duplicates;
    removedBytes += Buffer.byteLength(source) - Buffer.byteLength(result.css);
  }
  console.log(`CSS cleanup: ${removedFiles} unused deployment files, ${duplicates} repeated rules, ${removedBytes} bytes removed.`);
}
