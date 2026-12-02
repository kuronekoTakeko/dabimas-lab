/* v174 STEP 2. Deterministic, finite, route-aware hard-mode explorer helpers.
 * Research comparisons are NOT game ability estimates or Shiko proof.
 * No storage operations; Node/browser compatible. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.DabimasHardSearch174=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const VERSION=174;
const ROUTES=Object.freeze({'paternal-g3':'旧配置','maternal-g3':'DSS','maternal-dds-g3':'DDS'});
const copy=o=>JSON.parse(JSON.stringify(o));
function graph(definitions){
 const defs=new Map((definitions||[]).map(d=>[d.n,d])),errors=[],positions={},branches=[];
 if(defs.size!==9)errors.push('基本工程数が9ではありません');
 const visit=(n,path,seen)=>{
  const d=defs.get(n);if(!d||seen.includes(n)){errors.push('親子グラフに欠損または循環');return;}
  if(d.sireSlot){const p=path+'S';if(positions[d.sireSlot]&&positions[d.sireSlot]!==p)errors.push('指定祖先の重複経路');positions[d.sireSlot]=p;}
  else if(d.sireStep)visit(d.sireStep,path+'S',[...seen,n]);
  else if(!d.sireInput)errors.push('父馬の参照欠落');
  if(d.mareStep)visit(d.mareStep,path+'D',[...seen,n]);
  else if(d.mareInput){const marePath=path+'D',max=Math.max(0,5-marePath.length);
   if(max)branches.push({step:n,label:d.mareLabel||`母系${n}`,marePath,visible:[...Array(max)].map((_,i)=>marePath+'D'.repeat(i)+'S'),max,side:path[0]||'?',depth:marePath.length});
  }else errors.push('母馬の参照欠落');
 };
 visit(9,'',[]);
 if(Object.values(positions).some(x=>x.length>5)||['g3','g4','g5'].some(k=>!positions[k]))errors.push('至高祖先が5代内に揃いません');
 for(const [k,len] of [['g3',3],['g4',4],['g5',5]])if(positions[k]?.length!==len)errors.push(`${k}の世代が不一致`);
 return {valid:!errors.length,errors,positions,branches:branches.sort((a,b)=>a.step-b.step),knownRoutes:ROUTES};
}
const cloneGrafts=(g,branches)=>Object.fromEntries(branches.map(b=>[b.step,[...((g||{})[b.step]||[])]]));
const signature=(g,x,base)=>JSON.stringify({g:Object.entries(g||{}).sort(([a],[b])=>Number(a)-Number(b)),x:x||null,base:base||null});
function budgets(branches,total,options={}){
 const cap=Math.max(0,Math.floor(total)),xs=options.withX===false?0:Math.floor(cap*0.16),foundations=Math.floor(cap*0.15),remaining=cap-xs-foundations;
 const weight=b=>Math.max(1,b.max)* (b.depth<=3?1.3:1);
 const w=branches.reduce((n,b)=>n+weight(b),0),branch={};let assigned=0;
 for(const b of branches){const quota=w?Math.floor(remaining*weight(b)/w):0;branch[b.step]=quota;assigned+=quota;}
 if(branches.length)branch[branches[0].step]+=remaining-assigned;
 return {total:cap,branch,x:xs,foundations,reserved:cap-(remaining+xs+foundations),used:0};
}
function portfolio(candidates,compare,max=4,getKey=c=>signature(c.grafts,c.xPlan,c.foundation)){
 const seen=new Set(),out=[];
 for(const item of [...candidates].sort((a,b)=>compare(a,b))){const k=getKey(item);if(seen.has(k))continue;seen.add(k);out.push(item);if(out.length>=max)break;}
 return out;
}
function deletionCandidates(t,branches){
 const results=[];
 for(const b of branches){const old=t.grafts?.[b.step]||[];if(!old.length)continue;
  const grafts=cloneGrafts(t.grafts,branches);grafts[b.step].pop();results.push({removed:`P:${b.step}`,grafts,xPlan:t.xPlan||null});}
 if(t.xPlan?.mareIds?.length){const mareIds=t.xPlan.mareIds.slice(0,-1);results.push({removed:'X:last',grafts:cloneGrafts(t.grafts,branches),xPlan:mareIds.length?{sireId:t.xPlan.sireId,mareIds}:null});}
 return results;
}
function examineDeletion(t,branches,evaluate,compareEvidence){
 const cases=[];for(const item of deletionCandidates(t,branches)){
  const lower=evaluate(item.grafts,item.xPlan),e=lower?.quality173?.valid&&t?.quality173?.valid?compareEvidence(t.quality173,lower.quality173):null;
  // Never assert advantage when the evidence is non-comparable or contains regressions.
  const supported=!!e?.comparable&&e.gains.length>0&&e.losses.length===0;
  cases.push({removed:item.removed,lowerValid:!!lower?.quality173?.valid,lowerBirths:lower?.stages??null,
   comparable:!!e?.comparable,observedGains:e?.gains||[],observedLosses:e?.losses||[],
   requiredByEvidence:supported,unproven:!supported,gameVerified:false});
 }
 return {version:VERSION,checked:cases.length,cases,allRequired:cases.length>0&&cases.every(c=>c.requiredByEvidence),gameVerified:false,
  caveat:'工程を外した再計算との比較。共通記録位置・理論・リスクが一致しないと能力改善は証明できません。'};
}
return Object.freeze({version:VERSION,ROUTES,graph,cloneGrafts,signature,budgets,portfolio,deletionCandidates,examineDeletion,copy});
});
