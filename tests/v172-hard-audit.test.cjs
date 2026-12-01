const assert=require('node:assert/strict');
const api=require('../research-hard-audit-v172.js');
function trial({extra=1,recordMissing=[],independent=1,cross=3,sp4=2,st4=1,goal='speed'}={}){
 const rows=api.canonical.map(path=>({path,name:'祖先'+path,factors:recordMissing.includes(path)?[]:['速'],line:'ノーザンダンサー系'}));
 return {grafts:{1:Array.from({length:extra},(_,i)=>'S'+i+'_'+cross+'_'+recordMissing.join(''))},preparedX:[],final:{known:31,rows,conflicts:[],transmission:{conflicts:[]}},
  cross:{independentCount:independent,total:cross,uncertain:[],conflicts:[]},metrics:{score:1,sp4,sp5:0,st4,st5:0,factor4_5:{速:12}}};
}
const a=api.inspect(trial(), 'speed');
assert(a.valid);assert.equal(a.stages,10);assert.equal(a.recordedFactors,31);
assert.equal(api.canonical.length,31);assert.equal(new Set(api.canonical).size,31);
const b=api.inspect(trial({extra:2,cross:4}), 'speed');
assert(api.dominates(b,a));assert(!api.dominates(a,b)); // more evidence outweighs extra births
const c=api.inspect(trial({extra:2,cross:3}), 'speed');
assert(api.dominates(a,c)); // no evidence improvement: reject extra birth
const missing=api.inspect(trial({recordMissing:['SSS']}),'speed');
assert.equal(missing.recordedFactors,30);assert(missing.noRecordPaths.includes('SSS'));
assert(!api.dominates(a,missing));assert(!api.dominates(missing,a)); // different factor-data coverage is incomparable
const x=trial();x.final.rows[0].name='';assert(!api.inspect(x).valid);
const frontier=api.frontier([trial(),trial({extra:2,cross:4}),trial({extra:2,cross:3}),trial({recordMissing:['SSS']})],'speed');
assert.equal(frontier.checked,4);assert.equal(frontier.paretoTotal,2);assert.equal(frontier.candidates.length,2);
console.log('PASS v172: 31 paths, inconclusive factor coverage, evidence Pareto, redundant steps');
