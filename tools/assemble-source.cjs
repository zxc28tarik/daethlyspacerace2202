'use strict';
// Compose the original classic-script HTML from canonical, ordered source files.
// No transpilation or runtime module loading: the legacy global scope and order are preserved.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const binary = p => fs.readFileSync(path.join(root, p));
function assembleSource() {
  const order = JSON.parse(read('src/runtime/order.json'));
  const runtime = order.map(read).join('');
  const library = () => {
    const dir = 'assets/embedded/map2-library';
    const names = fs.readdirSync(path.join(root, dir))
      .filter(name => /^part-\d+\.gzpart$/.test(name)).sort();
    if (!names.length) throw new Error('Missing Map2 model library');
    return Buffer.concat(names.map(name => binary(dir + '/' + name))).toString('base64');
  };
  const expand = source => source.replace(/@@(include|base64):([^@]+)@@|@@(runtime|map2-library)@@/g,
    (_, kind, filename, special) => {
      if (kind === 'include') return expand(read(filename));
      if (kind === 'base64') return binary(filename).toString('base64');
      if (special === 'runtime') return runtime;
      return library();
    });
  return expand(read('src/index-shell.html'));
}
function writeSource() {
  const source = assembleSource();
  const output = path.join(root, 'index.html');
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== source)
    fs.writeFileSync(output, source, 'utf8');
  return source;
}
if (require.main === module) writeSource();
module.exports = { assembleSource, writeSource };
