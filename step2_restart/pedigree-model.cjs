'use strict';
// Independent STEP2-B prototype. No persistence, scoring or game certification.
const F=require('../research-mild-factor-integrity-v152.js');
const paths=F.expectedPaths;
const text=x=>typeof x==='string'&&x.trim().length>0;
function inspect(input={}){
 const {horses=[],steps=[],finalId}=input||{};
 if(!Array.isArray(horses)||!Array.isArray(steps))throw new TypeError('horses and steps must be arrays');
 const errors=[], registry=new Map(), producers=new Map(), order=[], visited=new Set(), active=new Set();
 const fail=(code,id)=>errors.push({code,id});
 for(const h of horses){
  if(!h||!text(h.id)||registry.has(h.id)){fail('duplicate-or-invalid-id',h?.id);continue;}
  if((!text(h.name)&&!(h.kind==='ancestor'&&h.name===null))||!['male','female','unknown'].includes(h.sex)||!['owned-sire','public-mare','ancestor','planned'].includes(h.kind))fail('invalid-horse',h.id);
  if(h.kind==='owned-sire'&&(h.sex!=='male'||h.owned!==true))fail('not-owned-sire',h.id);
  if(h.kind==='public-mare'&&h.sex!=='female')fail('invalid-public-mare',h.id);
  if(h.kind==='planned'&&(h.sireId!=null||h.damId!=null))fail('planned-parent-source-conflict',h.id);
  registry.set(h.id,h);
 }
 const stepIds=new Set();
 for(const s of steps){
  if(!s||!text(s.id)||stepIds.has(s.id)||!text(s.outputId)||producers.has(s.outputId)){fail('duplicate-or-invalid-step',s?.id);continue;}
  stepIds.add(s.id);producers.set(s.outputId,s);
  if(registry.get(s.outputId)?.kind!=='planned')fail('invalid-output',s.id);
  for(const [id,sex] of [[s.sireId,'male'],[s.damId,'female']]){
   const h=registry.get(id);
   if(!h||h.sex!==sex||!(h.kind==='planned'||h.kind===(sex==='male'?'owned-sire':'public-mare')))fail('ineligible-parent',s.id);
  }
 }
 for(const h of registry.values())if(h.kind==='planned'&&!producers.has(h.id))fail('missing-producer',h.id);
 const parents=h=>h.kind==='planned'?[producers.get(h.id)?.sireId,producers.get(h.id)?.damId]:[h.sireId,h.damId];
 function visit(id){
  if(active.has(id)){fail('cycle',id);return;}if(visited.has(id))return;
  const h=registry.get(id);if(!h){fail('missing-horse',id);return;}
  active.add(id);
  for(const [i,p] of parents(h).entries())if(p!=null){const ph=registry.get(p);if(ph?.kind==='planned'&&h.kind!=='planned')fail('historical-parent-is-planned',id);if(ph&&ph.sex!==(i===0?'male':'female')&&ph.sex!=='unknown')fail('parent-sex',id);visit(p);}
  active.delete(id);visited.add(id);if(producers.has(id))order.push(producers.get(id).id);
 }
 if(!registry.has(finalId)||!producers.has(finalId))fail('invalid-final',finalId);else visit(finalId);
 const used=new Set(order);for(const s of producers.values())if(!used.has(s.id))fail('unused-step',s.id);
 // Fixed 31 male slots, separately expose all 62 ancestors including dams.
 const all=[];
 function expand(id,p){if(p.length>5)return;const h=registry.get(id);const expected=p.endsWith('S')?'male':'female';
  if(h&&h.sex!=='unknown'&&h.sex!==expected)fail('slot-sex',p);
  const fr=h?.kind==='planned'?{status:'planned-unverified',factors:null}:!h||h.factors==null?{status:'unknown',factors:null}:F.classify(h);
  all.push({path:p,id:h?.id??null,name:h?.name??null,sex:h?.sex??null,variant:h?.variant??null,factorVariant:h?.factorVariant??null,line:h?.line??null,factors:fr.factors===null?null:[...fr.factors],factorStatus:fr.status});
  if(p.length<5){const [s,d]=h?parents(h):[];expand(s,p+'S');expand(d,p+'D');}
 }
 const final=registry.get(finalId);const [s,d]=final?parents(final):[];expand(s,'S');expand(d,'D');
 const by=new Map(all.map(r=>[r.path,r]));const rows=paths.map(p=>by.get(p));
 const known=rows.filter(r=>r.id!==null&&text(r.name)&&r.sex==='male').length;
 const unknownFactors=rows.filter(r=>r.factors===null).map(r=>r.path);
 const dependencies=order.map(id=>{const s=[...producers.values()].find(x=>x.id===id);return {id,outputId:s.outputId,dependsOn:[s.sireId,s.damId].map(p=>producers.get(p)?.id).filter(Boolean)};});
 return {schema:'step2b-prototype-1',dependencies,valid:errors.length===0,complete:errors.length===0&&known===31,errors,order,all,final:{rows,known},unknownFactors,gameVerified:false,abilityVerified:false,productionApproved:false};
}
module.exports=Object.freeze({inspect,paths});
