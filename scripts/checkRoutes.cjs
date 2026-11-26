const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else if (file.endsWith('.jsx') || file.endsWith('.js')) {
      results.push(fullPath);
    }
  });
  return results;
}

const appFile = fs.readFileSync('client/src/App.jsx', 'utf8');
const routeMatches = Array.from(appFile.matchAll(/path=["']([^"']+)["']/g)).map(m => m[1]);

const files = walk('client/src');
const allLinks = [];

files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  // to="..." or to={`...`} or to='...'
  const toRegex = /to=(?:\{[`"']|["'])([^"'`\}]+)/g;
  let m;
  while ((m = toRegex.exec(content)) !== null) {
    if (m[1].startsWith('/')) allLinks.push({ file: f, path: m[1] });
  }
  // navigate(...)
  const navRegex = /navigate\((?:[`"'])([^"'`\)]+)/g;
  while ((m = navRegex.exec(content)) !== null) {
    if (m[1].startsWith('/')) allLinks.push({ file: f, path: m[1] });
  }
  // href="..."
  const hrefRegex = /href=(?:["'])([^"']+)/g;
  while ((m = hrefRegex.exec(content)) !== null) {
    if (m[1].startsWith('/')) allLinks.push({ file: f, path: m[1] });
  }
});

console.log('Total links found:', allLinks.length);

const missing = [];
allLinks.forEach(({ file, path: linkPath }) => {
  const cleanPath = linkPath.split('?')[0];
  const matched = routeMatches.some(r => {
    if (r === '*') return false;
    if (r === cleanPath) return true;
    const rRegex = new RegExp('^' + r.replace(/:[^/]+/g, '[^/]+') + '$');
    const testPath = cleanPath.replace(/\$\{[^}]+\}/g, 'test-id-123');
    return rRegex.test(testPath);
  });
  if (!matched) {
    missing.push({ file: path.relative('.', file), linkPath });
  }
});

console.log('Missing routes count:', missing.length);
missing.forEach(m => console.log(`File: ${m.file} -> Link: ${m.linkPath}`));
