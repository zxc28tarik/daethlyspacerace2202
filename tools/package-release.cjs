'use strict';
// Produce the canonical release from staged source, without committing or running tests.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const inputs=['src','assets','tools','package.json','package-lock.json'];
const git=(...args)=>execFileSync('git',args,{cwd:root});
const sha256=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function sourceIdentity(){
  // Reject unstaged and untracked source; do not stage or discard user changes.
  try { git('diff','--quiet','--',...inputs); }
  catch { throw new Error('Stage all intended source changes before packaging.'); }
  if(git('ls-files','--others','--exclude-standard','-z','--',...inputs).length)
    throw new Error('Untracked source files: stage intended inputs before packaging.');
  const tree=git('write-tree').toString().trim();
  return sha256(git('ls-tree',tree,...inputs));
}
const fingerprint=sourceIdentity();
execFileSync(process.execPath,[path.join(__dirname,'build-gfx01-bundle.cjs')],{cwd:root,stdio:'inherit'});
if(sourceIdentity()!==fingerprint)
  throw new Error('Source changed while packaging. Do not commit this output; package again.');
const manifestFile=path.join(root,'dist','gfx01-build-manifest.json');
const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
manifest.sourceFingerprint=fingerprint;
manifest.sourceIdentityVersion=2;
manifest.indexSha256=sha256(fs.readFileSync(path.join(root,'index.html')));
delete manifest.sourceCommit; // The containing commit cannot contain its own hash.
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Source and HTML package ready. Stage index.html and the two dist outputs in the same source commit.');
