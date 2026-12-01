/* v172 hard-route research audit. No horse-ability or official-theory prediction.
 * Never treats an empty factor record as a verified zero. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.DabimasHardAudit172=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const paths=[];for(let d=1;d<=5;d++)for(let j=0;j<2**(d-1);j++){let path='';for(let k=d-2;k>=0;k--)path+=((j>>k)&1)?'D':'S';paths.push(path+'S');}
const canonical=Object.freeze([...paths]);
const safeNumber=v=>Number.isFinite(v)?v:0;
const pos=t=>t?.metrics?.factor4_5||{};
const array=t=>Array.isArray(t)?t:[];
function inspect(t,goal='balance'){
 if(!t||t.error||!t.final)return {valid:false,error:'候補の血統試算がありません'};
 const rows=array(t.final.rows),at=new Map(rows.map(r=>[r?.path,r]));
 const unique=rows.length===31&&at.size===31&&canonical.every(p=>at.has(p)&&typeof at.get(p).name==='string'&&at.get(p).name.length>0);
 const prepared=Object.values(t.grafts||{}).flatMap(array).length+array(t.preparedX).length;
 const byGeneration=d=>canonical.filter(p=>p.length===d&&array(at.get(p)?.factors).length>0).length;
 const supported=canonical.filter(p=>array(at.get(p)?.factors).length>0),unrecorded=canonical.filter(p=>!array(at.get(p)?.factors).length);
 const cross=t.cross||{},metrics=t.metrics||{},sp=goal==='stamina'?['長','中']:goal==='speed'?['速','走','短','中']:['速','走','長','中'];
 const factorDirectional=sp.reduce((s,f)=>s+safeNumber(pos(t)[f]),0);
 return {valid:!!unique&&t.final.known===31&&!array(t.final.conflicts).length&&!array(t.final.transmission?.conflicts).length,
  stages:9+prepared,extra:prepared,goal,score:metrics.score??null,
  recordedFactors:supported.length,noRecordedFactorData:unrecorded.length,noRecordPaths:unrecorded,
  factorCoverageKey:supported.slice().sort().join(','),generation4:byGeneration(4),generation5:byGeneration(5),
  independent:Math.max(0,safeNumber(cross.independentCount)),crossFactors:Math.max(0,safeNumber(cross.total)),
  uncertainCrosses:array(cross.uncertain).length,conflicts:array(cross.conflicts).length,
  sp4:safeNumber(metrics.sp4),st4:safeNumber(metrics.st4),sp5:safeNumber(metrics.sp5),st5:safeNumber(metrics.st5),
  factorDirectional,selection:{grafts:Object.fromEntries(Object.entries(t.grafts||{}).map(([k,v])=>[k,[...array(v)]])),xPlan:t.xPlan?{sireId:t.xPlan.sireId,mareIds:[...array(t.xPlan.mareIds)]}:null},
  gameVerified:false,abilityVerified:false};
}
// Pareto evidence is comparable ONLY when the *positions* with recorded factors
// are identical; an unrecorded position must not be credited as 0 factors.
function dominates(a,b,goal='balance'){
 if(!a?.valid||!b?.valid||a.goal!==b.goal||a.factorCoverageKey!==b.factorCoverageKey)return false;
 if(a.conflicts>b.conflicts||a.uncertainCrosses>b.uncertainCrosses)return false;
 const axes=goal==='speed'?['independent','crossFactors','sp4','sp5','factorDirectional']:
  goal==='stamina'?['independent','crossFactors','st4','st5','factorDirectional']:
  ['independent','crossFactors','sp4','sp5','st4','st5','factorDirectional'];
 if(axes.some(k=>a[k]<b[k]))return false;
 return axes.some(k=>a[k]>b[k])||(axes.every(k=>a[k]===b[k])&&a.extra<b.extra);
}
function frontier(trials,goal='balance',max=6){
 const seen=new Set(),arr=[];
 for(const trial of array(trials)){
  const a=inspect(trial,goal);if(!a.valid)continue;
  const signature=JSON.stringify(a.selection);if(seen.has(signature))continue;seen.add(signature);
  arr.push({...a,signature});
 }
 const pareto=arr.filter((a,i)=>!arr.some((b,j)=>i!==j&&dominates(b,a,goal)));
 // Observed evidence only: prioritise independent/cross evidence without a
 // stage penalty; extra matings break ties when the evidence is the same.
 pareto.sort((a,b)=>b.independent-a.independent||b.crossFactors-a.crossFactors||b.factorDirectional-a.factorDirectional||a.extra-b.extra||a.signature.localeCompare(b.signature));
 return {version:172,checked:arr.length,paretoTotal:pareto.length,candidates:pareto.slice(0,max).map(({signature,...x})=>x),
  limited:pareto.length>max,gameVerified:false,abilityVerified:false,
  caveat:'比較可能なのは因子記録位置が一致する候補のみ。空欄は0因子としない。参考指標は実能力・配合理論・有効クロスの成立を保証しない。'};
}
return Object.freeze({canonical,inspect,dominates,frontier});
});
