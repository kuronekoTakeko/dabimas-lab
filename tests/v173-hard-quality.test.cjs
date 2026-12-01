'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../research-hard-quality-v173.js');
const roots=[{path:'SSS',id:'中心-甲-',verified:true},{path:'DSSS',id:'中心-乙-',verified:true},{path:'DDDSS',id:'中心-丙-',verified:true}];
const make=(options={})=>{
 const rows=Q.paths.map(path=>({path,name:'祖先'+path,factors:['底'],factorVariant:'甲',line:'一般'}));
 const by=new Map(rows.map(r=>[r.path,r]));
 roots.forEach((r,i)=>Object.assign(by.get(r.path),{name:'中心',factorVariant:['甲','乙','丙'][i],factors:[['短','速','走'],['長','中','底'],['速','速','長']][i]}));
 for(const [p,v] of Object.entries(options.rows||{}))Object.assign(by.get(p),v);
 const extra=options.extra??0;
 const trial={final:{known:31,rows,conflicts:[],transmission:{conflicts:[],invalid:[]},crossCheck:{candidates:[]}},cross:{derivedCount:2,conflicts:[]},grafts:{1:Array(extra).fill('sire')},preparedX:[],stages:9+extra};
 if(options.mutate)options.mutate(trial);
 const settings={goal:options.goal||'balance',anchors:options.anchors||roots,classify:l=>({sp:l==='SP',st:l==='ST',major:l==='major'}),extraCrosses:options.crosses||[],theory:options.theory||{sire:{perfect:'成立',superPerfect:'不成立'},mare:{perfect:'不成立',superPerfect:'成立'}},matings:options.matings||[]};
 return Q.inspect(trial,settings);
};
const cross=(name,counts,complete=true)=>({name,paths:['SSDS','DSDS'],pairs:[['SSDS','DSDS']],outsidePairEvidenceComplete:complete,counts,counted:[]});
test('31 valid positions; 3×4×5 distinct IDs and six kinds; bonus is only a research record',()=>{
 const e=make();assert.equal(e.valid,true);assert.equal(e.anchor.kinds.length,6);assert.equal(e.anchor.bonus.total,9);assert.equal(e.anchor.bonus.excessBeyondSix,3);assert.equal(e.anchor.surplus['速'],2);assert.equal(e.anchor.surplus['長'],1);assert.equal(e.gameVerified,false);assert.equal(e.productionApproved,false);
 for(const e2 of [make({anchors:roots.slice(0,2)}),make({anchors:roots.map((a,i)=>({...a,id:i?'same':'other'}))}),make({rows:{DDDSS:{factorVariant:'甲'}}}),make({rows:{DDDSS:{factors:['短','速','謎']}}}),make({mutate:t=>{t.final.rows[0].path='SS';}}),make({mutate:t=>t.stages++})])assert.equal(e2.valid,false);
});
test('known zero, unknown and invalid arrays are separate; no partial credit',()=>{
 const e=make({rows:{SSDS:{factors:[],factorVariant:'実測ID:1'},SDDS:{factors:[],factorVariant:''},DSDS:{factors:['速','?']}}});
 assert.equal(e.valid,true);assert.equal(e.factor.verifiedZero,1);assert.equal(e.factor.known,29);assert.deepEqual(e.factor.records.SSDS,[]);assert.equal(e.factor.records.SDDS,null);assert.equal(e.factor.records.DSDS,null);assert.deepEqual(e.factor.invalid,['DSDS']);assert.equal(e.factor.counts['速'],3);
});
test('all generations count independently for nitro; fourth and fifth-only lines never double count continuations',()=>{
 const a=make(),b=make({rows:{SSDS:{factors:['速','速','速'],line:'SP'},SSDSS:{line:'SP'},SDDDS:{line:'ST'}}});
 assert.equal(a.factor.stages['速'],0);assert.equal(b.factor.stages['速'],1);assert.equal(b.lines.fourth.slots,8);assert.equal(b.lines.fifthOnly.slots,8);assert.equal(b.lines.fifthContinuation.slots,8);assert.equal(b.lines.fourth.sp,1);assert.equal(b.lines.fifthContinuation.sp,1);assert.equal(b.lines.fifthOnly.sp,0);assert.equal(b.lines.fifthOnly.st,1);
 assert(b.lines.fourth.entries.find(x=>x.path==='DDDS').protected);assert(b.lines.fourth.entries.find(x=>x.path==='SSSS').protected);
});
test('missing record on either side cannot establish gain; comparison exposes common slots',()=>{
 const a=make({rows:{SSDS:{factors:[],factorVariant:''}}}),b=make({rows:{SSDS:{factors:['速','速']}},extra:1});const c=Q.compareEvidence(b,a);assert.equal(c.comparable,false);assert.equal(c.commonSlots,30);assert(!c.gains.includes('共通因子:速'));assert.equal(Q.decision(a,b).adopt,false);
});
test('known improvement can justify extra birth, identical evidence cannot; no numeric per-stage penalty',()=>{
 const a=make({goal:'speed'}),b=make({goal:'speed',extra:7,rows:{SSDS:{line:'SP'}}}),c=make({goal:'speed',extra:1});
 assert.equal(Q.decision(a,b).adopt,true);assert.equal(Q.decision(a,c).adopt,false);assert.equal(Q.compare(a,c),-1);assert.equal(Q.compare(b,a),-1);assert.equal(Q.compareEvidence(b,a).relation,'dominates');
});
test('goal-specific research direction differs, including stamina short-nitro trade-off',()=>{
 const sp=make({goal:'speed',rows:{SSDS:{line:'SP',factors:['短','短','短']}}}),st=make({goal:'speed',rows:{SSDS:{line:'ST',factors:['長','長','長']}}});assert(Q.compare(sp,st)<0);
 const a=make({goal:'stamina',rows:{SSDS:{line:'SP',factors:['短','短','短']}}}),b=make({goal:'stamina',rows:{SSDS:{line:'ST',factors:['長','長','長']}}});assert(Q.compare(b,a)<0);assert(Q.compareEvidence(b,a).gains.includes('短ニトロST懸念（研究）'));assert.equal(b.targetEvidence.middle.researchTarget,4);
});
test('unresolved cross counterpart is not zero; complete extra evidence separated from ancestor count',()=>{
 const a=make({goal:'speed',crosses:[cross('同名',{速:2},false)]}),b=make({goal:'speed',extra:1,crosses:[cross('同名',{速:2})]});assert.equal(a.cross.counts['速'],0);assert.equal(a.cross.unresolved,1);assert.equal(b.cross.counts['速'],2);assert.equal(b.factor.counts['速'],a.factor.counts['速']);assert.equal(Q.compareEvidence(b,a).comparable,false);assert(!Q.compareEvidence(b,a).gains.includes('記録済追加クロス:速'));assert.equal(Q.decision(a,b).adopt,false);
 const c=make({goal:'speed',crosses:[cross('独立',{速:2})]});const d=make({goal:'speed'});assert(Q.compareEvidence(c,d).gains.includes('記録済追加クロス:速'));
});
test('contradictory identical variant with repeated factor multiplicity rejected',()=>{
 const e=make({rows:{SSDS:{name:'祖先SDDS',factorVariant:'甲',factors:['底','底']}}});assert.equal(e.valid,false);assert.equal(e.risk.variantConflicts.length,1);
});
test('risk and closing theory cannot deteriorate to justify extra stage',()=>{
 const a=make({goal:'speed'}),b=make({goal:'speed',extra:1,rows:{SSDS:{line:'SP'}},matings:[{id:'P:1:1',blocked:true}]});assert.equal(b.valid,false);assert.equal(Q.decision(a,b).adopt,false);
 const c=make({goal:'speed',extra:1,rows:{SSDS:{line:'SP'}},theory:{sire:null,mare:{superPerfect:'成立'}}});assert.equal(Q.decision(a,c).adopt,false);assert(Q.compareEvidence(c,a).losses.includes('締め理論:sire:未確認化'));
 const d=make({mutate:t=>t.final.closeCross65={blocked:true}});assert.equal(d.valid,false);
});
test('source records are not changed',()=>{
 const e=make({rows:{SSDS:{factors:['短','短']}}});assert.deepEqual(e.factor.records.SSDS,['短','短']);assert.equal(Q.paths.length,31);assert.equal(new Set(Q.paths).size,31);
});
