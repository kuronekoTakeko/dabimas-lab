'use strict';
// Reproduce the historical 315-record import contract without private data.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
test('legacy backup regression with synthetic 315-record fixture',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dabimas-legacy-'));
 try {
  const owned=Object.fromEntries(Array.from({length:315},(_,i)=>[`synthetic-${i}`,{owned:i!==314,rights:i%4}]));
  const fixture=path.join(dir,'fixture.json');
  fs.writeFileSync(fixture,JSON.stringify({owned,plans:[],genomes:[],homebreds:[]}));
  const run=spawnSync(process.execPath,[path.join(__dirname,'v901-backup-protection.test.js'),fixture],{encoding:'utf8',timeout:10000});
  assert.equal(run.error,undefined);assert.equal(run.status,0,run.stderr);assert.match(run.stdout,/PASS v9\.0\.1/);
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
