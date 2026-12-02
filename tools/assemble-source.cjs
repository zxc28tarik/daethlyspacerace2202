'use strict';
// Compose the original classic-script HTML from canonical, ordered source files.
// No transpilation or runtime module loading: the legacy global scope and order are preserved.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function sourcePath(p) {
  if (typeof p !== 'string' || !p || path.isAbsolute(p))
    throw new Error('Invalid source path: '+String(p));
  const full = path.resolve(root,p);
  if (!full.startsWith(root+path.sep))
    throw new Error('Source path escapes project: '+p);
  return full;
}
function read(p) {
  try { return fs.readFileSync(sourcePath(p),'utf8'); }
  catch (error) { throw new Error('Cannot read source '+p+': '+error.message,{cause:error}); }
}
const binary = p => fs.readFileSync(sourcePath(p));
function assembleSource() {
  const order = JSON.parse(read('src/runtime/order.json'));
  if (!Array.isArray(order) || !order.length ||
      order.some(p => typeof p !== 'string' || !/^src\/runtime\/[a-zA-Z0-9_/-]+\.js$/.test(p)))
    throw new Error('Invalid src/runtime/order.json: expected ordered runtime paths');
  if (new Set(order).size !== order.length)
    throw new Error('Duplicate runtime path in src/runtime/order.json');
  // Preserve existing bytes, but separate newly edited files without a final LF.
  // A missing newline must not merge tokens or extend a line comment into the next module.
  const runtime = order.map(p => {
    const source=read(p);
    return source.endsWith('\n') ? source : source+'\n';
  }).join('');
  const library = () => {
    const dir = 'assets/embedded/map2-library';
    const names = fs.readdirSync(path.join(root, dir))
      .filter(name => /^part-\d+\.gzpart$/.test(name)).sort();
    if (!names.length) throw new Error('Missing Map2 model library');
    return Buffer.concat(names.map(name => binary(dir + '/' + name))).toString('base64');
  };
  function expand(filename,stack=[]) {
    const full=sourcePath(filename);
    if (stack.includes(full))
      throw new Error('Recursive source include: '+[...stack,full].map(p=>path.relative(root,p)).join(' -> '));
    return read(filename).replace(/@@(include|base64):([^@]+)@@|@@(runtime|map2-library)@@/g,
      (_,kind,included,special)=>{
        if (kind==='include') return expand(included,[...stack,full]);
        if (kind==='base64') return binary(included).toString('base64');
        if (special==='runtime') return runtime;
        return library();
      });
  }
  return expand('src/index-shell.html');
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
