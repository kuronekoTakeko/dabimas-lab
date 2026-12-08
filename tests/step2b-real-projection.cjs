'use strict';
// Opt-in private input; only aggregate counts are printed, never records or IDs.
const assert=require('node:assert/strict'),fs=require('node:fs'),A=require('../step2_restart/public-record-adapter.cjs'),M=require('../step2_restart/pedigree-model.cjs');
const file=process.env.DABIMAS_TEST_JSON;if(!file){console.log('SKIP private projection (no opt-in input)');process.exit(0);}
const data=JSON.parse(fs.readFileSync(file)),before=JSON.stringify(data),records=data.publicMaster.records,own=data.personal.owned;
const males=records.filter(r=>r.sex==='male'&&Object.hasOwn(own,r.id)&&own[r.id].owned===true),mares=records.filter(r=>r.sex==='female');
let projected=0;for(const r of [...males,...mares]){A.project(r,own[r.id]);projected++;}
const counts={projected,ownedPublicSires:males.length,publicMares:mares.length,oneFactor:0,twoFactor:0,threeFactor:0,zeroRights:0,pairChecks:0,complete:0,unknownFactorSlots:0};
for(const r of males){if(r.factors.length===1)counts.oneFactor++;if(r.factors.length===2)counts.twoFactor++;if(r.factors.length===3)counts.threeFactor++;if(own[r.id].rights===0)counts.zeroRights++;}
for(const n of [1,2,3]){const pool=males.filter(r=>r.factors.length===n&&own[r.id].rights===0);assert.ok(pool.length);for(const s of pool.slice(0,3))for(const d of mares.slice(0,3)){
 const x=A.project(s,own[s.id]),y=A.project(d);const r=M.inspect({horses:[...x.horses,...y.horses,{id:'final',name:'planned',kind:'planned',sex:'unknown'}],steps:[{id:'final',outputId:'final',sireId:x.rootId,damId:y.rootId}],finalId:'final'});assert.equal(r.valid,true);assert.equal(r.final.rows.length,31);assert.equal(r.productionApproved,false);counts.pairChecks++;counts.complete+=Number(r.complete);counts.unknownFactorSlots+=r.unknownFactors.length;
}}
assert.equal(counts.complete,counts.pairChecks);assert.equal(JSON.stringify(data),before);console.log(JSON.stringify(counts));
