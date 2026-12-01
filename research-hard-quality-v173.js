/* STEP 1: independent hard-mode research evidence, not game ability or proof.
 * Node/browser compatible; no writes, no hidden default for unknown data. */
(function(root,factory){'use strict';const api=factory(typeof module==='object'&&module.exports?require('./research-mild-factor-integrity-v152.js'):root.DabimasMildFactorIntegrity152);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.DabimasHardQuality173=api;})(typeof window!=='undefined'?window:globalThis,function(integrity){
'use strict';
const version=173, arr=x=>Array.isArray(x)?x:[], norm=x=>String(x??'').normalize('NFKC').replace(/\s/g,'').toLowerCase();
const paths=integrity.expectedPaths, factors=integrity.ALLOWED;
const thresholds={'短':[4,6,8,9,10],'速':[4,8,12,16,20],'長':[3,6,9]};
const goals={speed:['短','速','走','中'],stamina:['長','中'],balance:['短','速','長','走','中']};
const empty=()=>Object.fromEntries(factors.map(f=>[f,0]));
const tally=records=>{const c=empty();for(const r of records)for(const f of r||[])if(Object.hasOwn(c,f))c[f]++;return c;};
const stages=c=>Object.fromEntries(Object.entries(thresholds).map(([f,ts])=>[f,ts.filter(n=>c[f]>=n).length]));
const lineKey=p=>p.replace(/S+$/,'');
const safePed=p=>p?.known===31&&arr(p.rows).length===31&&new Set(p.rows.map(r=>r.path)).size===31&&paths.every(path=>p.rows.some(r=>r.path===path&&norm(r.name)))&&!arr(p.conflicts).length&&!arr(p.transmission?.conflicts).length&&!arr(p.transmission?.invalid).length&&!p.directAncestor?.blocked&&!p.closeCross65?.blocked;
const sorted=x=>[...x].sort();
const compareKey=x=>JSON.stringify(sorted(x));
function factorConflicts(rows){const by=new Map(),conflicts=[];for(const r of rows){const v=norm(r.factorVariant||r.variant),fs=integrity.factorRecord(r);if(!v||fs===null)continue;const key=norm(r.name)+'|'+v,signature=compareKey(fs);const old=by.get(key);if(old&&old.signature!==signature)conflicts.push({name:r.name,variant:r.factorVariant||r.variant,paths:[old.path,r.path]});else if(!old)by.set(key,{signature,path:r.path});}return conflicts;}
function factorEvidence(rows){
 const records=Object.fromEntries(rows.map(r=>[r.path,integrity.factorRecord(r)]));
 const counts=tally(Object.values(records)),missing=paths.filter(p=>records[p]===null),invalid=rows.filter(r=>integrity.classify(r).status==='invalid').map(r=>r.path);
 return {records,counts,stages:stages(counts),missing,invalid,known:31-missing.length,verifiedZero:rows.filter(r=>integrity.classify(r).status==='verified-zero').length};
}
function linesEvidence(rows,anchors,classify){
 const by=new Map(rows.map(r=>[r.path,r])),protectedPath=p=>anchors.some(a=>p===a.path||p.startsWith(a.path)||lineKey(p)===lineKey(a.path));
 const groups={fourth:[],fifthOnly:[],fifthContinuation:[]};
 for(const p of paths.filter(p=>p.length>=4)){
  const r=by.get(p),line=String(r.line||'').trim(),key=lineKey(p),flags=line?classify(line):null;
  const group=p.length===4?'fourth':p[3]==='D'?'fifthOnly':'fifthContinuation';
  groups[group].push({path:p,lane:key,line,protected:protectedPath(p),sp:flags?.sp===true,st:flags?.st===true,major:flags?.major===true,classified:!!(flags?.sp||flags?.st||flags?.major)});
 }
 const summarize=entries=>{const free=entries.filter(r=>!r.protected),known=free.filter(r=>r.line);return {slots:entries.length,free:free.length,known:known.length,unknown:free.length-known.length,sp:known.filter(r=>r.sp).length,st:known.filter(r=>r.st).length,major:known.filter(r=>r.major).length,unclassified:known.filter(r=>!r.classified).length,distinct:new Set(known.map(r=>norm(r.line))).size,entries};};
 return Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,summarize(v)]));
}
function inspect(t,{goal='balance',anchors=[],classify=()=>null,extraCrosses=[],theory={},distance=null,matings=[]}={}){
 if(!safePed(t?.final))return {version,valid:false,reason:'最終31枠・継承・近親検査に不整合',gameVerified:false};
 const rows=t.final.rows,by=new Map(rows.map(r=>[r.path,r]));
 const roots=anchors.map(a=>{const r=by.get(a.path);return {path:a.path,name:r?.name||'',variant:r?.factorVariant||r?.variant||'',id:a.id||'',verified:a.verified===true,factors:integrity.factorRecord(r)};});
 const anchorFactors=tally(roots.map(r=>r.factors)),kinds=factors.filter(f=>anchorFactors[f]>0),variants=roots.map(r=>norm(r.variant));
 const anchorOK=roots.length===3&&new Set(roots.map(r=>r.path.length)).size===3&&[3,4,5].every(n=>roots.some(r=>r.path.length===n))&&roots.every(r=>r.verified&&r.factors!==null&&r.id&&r.name&&r.variant)&&new Set(roots.map(r=>norm(r.name))).size===1&&new Set(variants).size===3&&new Set(roots.map(r=>norm(r.id))).size===3&&new Set(roots.map(r=>r.path[0])).size===2&&kinds.length>=6;
 const fe=factorEvidence(rows),le=linesEvidence(rows,roots,classify);
 const extras=arr(extraCrosses).map(c=>({name:c.name,paths:arr(c.paths),pairs:arr(c.pairs),complete:c.outsidePairEvidenceComplete===true,counts:c.outsidePairEvidenceComplete===true?c.counts||{}:{},variants:arr(c.counted).map(v=>({variant:v.variant,factors:v.factors}))}));
 const crossCounts=empty();for(const c of extras)for(const f of factors){const n=c.counts[f];if(Number.isInteger(n)&&n>=0)crossCounts[f]+=n;}
 const close={sire:theory.sire||null,mare:theory.mare||null};
 const contradictions=factorConflicts(rows);
 const risk={blocked:matings.filter(m=>m.blocked).map(m=>m.id),unknown:matings.filter(m=>m.unknown).map(m=>m.id),short:arr(t.final.crossCheck?.candidates).filter(c=>arr(c.pairs).some(p=>p.some(x=>x.length<=3))&&!roots.some(r=>norm(r.name)===norm(c.name))).map(c=>c.name),conflicts:arr(t.cross?.conflicts).length,variantConflicts:contradictions};
 const births=Number(t.stages),actualExtra=Object.values(t.grafts||{}).flatMap(arr).length+arr(t.preparedX).length;
 const valid=anchorOK&&risk.blocked.length===0&&risk.conflicts===0&&!contradictions.length&&Number.isInteger(births)&&births===9+actualExtra;
 const required=goals[goal]||goals.balance;
 // Separate numeric research axes; no interpretation as ability points. No birth penalty.
 const axes={};for(const f of required){axes['factor:'+f]=fe.counts[f];axes['extraCross:'+f]=crossCounts[f];if(Object.hasOwn(fe.stages,f))axes['nitro:'+f]=fe.stages[f];}
 for(const [k,v] of Object.entries(le))if(k!=='fifthContinuation')for(const dir of (goal==='speed'?['sp']:goal==='stamina'?['st']:['sp','st']))axes[k+':'+dir]=v[dir];
 axes.documentedExtraCrosses=extras.filter(c=>c.complete&&Object.values(c.counts).some(n=>n>0)).length;
 const surplus=Object.fromEntries(factors.map(f=>[f,Math.max(0,anchorFactors[f]-1)]));
 const totalAnchor=Object.values(anchorFactors).reduce((n,v)=>n+v,0),bonus={total:totalAnchor,unique:kinds.length,duplicateInstances:totalAnchor-kinds.length,excessBeyondSix:anchorOK?totalAnchor-6:null,allocationKnown:anchorOK&&kinds.length===6,gameVerified:false};
 const targetEvidence={running:{recorded:fe.counts['走'],researchTarget:goal==='stamina'?null:5},middle:{recorded:fe.counts['中'],researchTarget:goal==='stamina'?4:5},shortStaminaTradeoff:goal!=='speed'?fe.stages['短']:null,caveat:'プレイヤー研究の目安。能力補正値や確定上限ではない。'};
 return {version,valid,goal,births,extra:actualExtra,anchor:{roots,kinds,counts:anchorFactors,surplus,bonus,primaryCondition:anchorOK,gameVerified:false},factor:fe,targetEvidence,lines:le,cross:{extra:extras,counts:crossCounts,documented:extras.filter(c=>c.complete&&Object.values(c.counts).some(n=>n>0)).length,unresolved:extras.filter(c=>!c.complete).length,derived: t.cross?.derivedCount??null},closing:close,distance,risk,axes,gameVerified:false,abilityVerified:false,productionApproved:false};
}
const rankTheory=x=>x?.superPerfect==='成立'?2:x?.perfect==='成立'?1:x?.superPerfect==='不成立'&&x?.perfect==='不成立'?0:null;
function compareEvidence(a,b){
 if(!a?.valid||!b?.valid||a.goal!==b.goal)return {comparable:false,relation:'invalid',gains:[],losses:[]};
 const sameAnchors=JSON.stringify(a.anchor.roots.map(r=>[r.path,r.id]))===JSON.stringify(b.anchor.roots.map(r=>[r.path,r.id]));
 const sameFactors=JSON.stringify(a.factor.missing)===JSON.stringify(b.factor.missing);
 const sameLines=['fourth','fifthOnly'].every(k=>JSON.stringify(a.lines[k].entries.filter(r=>!r.protected&&r.line).map(r=>r.path))===JSON.stringify(b.lines[k].entries.filter(r=>!r.protected&&r.line).map(r=>r.path)));
 const sameCrossCoverage=a.cross.unresolved===0&&b.cross.unresolved===0;
 const sameTheory=['sire','mare'].every(k=>rankTheory(a.closing[k])!==null&&rankTheory(b.closing[k])!==null);
 const comparable=sameAnchors&&sameFactors&&sameLines&&sameCrossCoverage&&sameTheory;
 const gains=[],losses=[];const add=(k,v)=>{if(v>0)gains.push(k);else if(v<0)losses.push(k);};
 // For differing coverage, report only overlapping observed factor positions.
 const common=paths.filter(p=>a.factor.records[p]!==null&&b.factor.records[p]!==null);
 const ac=tally(common.map(p=>a.factor.records[p])),bc=tally(common.map(p=>b.factor.records[p]));
 for(const f of goals[a.goal]||goals.balance){add('共通因子:'+f,ac[f]-bc[f]);if(sameFactors&&Object.hasOwn(a.factor.stages,f))add('ニトロ段階:'+f,a.factor.stages[f]-b.factor.stages[f]);}
 for(const k of ['fourth','fifthOnly']){
  const aa=a.lines[k].entries.filter(r=>!r.protected&&r.line),bb=new Map(b.lines[k].entries.filter(r=>!r.protected&&r.line).map(r=>[r.path,r]));
  for(const dir of a.goal==='speed'?['sp']:a.goal==='stamina'?['st']:['sp','st']){let diff=0;for(const r of aa)if(bb.has(r.path))diff+=Number(r[dir])-Number(bb.get(r.path)[dir]);add(k+':'+dir,diff);}
 }
 const ax=new Map(a.cross.extra.map(c=>[norm(c.name),c])),bx=new Map(b.cross.extra.map(c=>[norm(c.name),c]));
 const crossDiff=empty();let docsDiff=0;for(const name of new Set([...ax.keys(),...bx.keys()])){const x=ax.get(name),y=bx.get(name);if(x&&!x.complete||y&&!y.complete)continue;for(const f of factors)crossDiff[f]+=(x?.counts[f]||0)-(y?.counts[f]||0);docsDiff+=Number(!!x&&Object.values(x.counts).some(n=>n>0))-Number(!!y&&Object.values(y.counts).some(n=>n>0));}
 for(const f of goals[a.goal]||goals.balance)add('記録済追加クロス:'+f,crossDiff[f]);
 add('独立追加クロス資料',docsDiff);
 if(a.goal==='stamina'&&sameFactors)add('短ニトロST懸念（研究）',b.factor.stages['短']-a.factor.stages['短']);
 for(const k of ['sire','mare']){const x=rankTheory(a.closing[k]),y=rankTheory(b.closing[k]);if(x!==null&&y!==null)add('締め理論:'+k,x-y);else if(x===null&&y!==null)losses.push('締め理論:'+k+':未確認化');}
 add('近親懸念',b.risk.short.length-a.risk.short.length);add('リスク未確認',b.risk.unknown.length-a.risk.unknown.length);add('追加クロス未確認',b.cross.unresolved-a.cross.unresolved);
 const relation=!comparable?'incomparable':gains.length&&losses.length?'tradeoff':gains.length?'dominates':losses.length?'dominated':a.births===b.births?'equal':a.births<b.births?'fewer-births':'more-births';
 return {comparable,relation,gains,losses,commonSlots:common.length,coverage:{sameAnchors,sameFactors,sameLines,sameCrossCoverage,sameTheory},gameVerified:false};
}
// Deterministic hypothesis-based SEARCH priority, deliberately separate from dominance.
// Primary axes are not guaranteed effects. Missing data is disclosed, not a negative ability value.
function priority(e){if(!e?.valid)return [];const f=e.factor.counts,n=e.factor.stages,c=e.cross.counts,l=e.lines;
 const speed=e.goal==='speed',stamina=e.goal==='stamina';const dir=x=>speed?x.sp:stamina?x.st:x.sp+x.st;
 const directional=x=>speed?x['短']+x['速']+x['走']+x['中']:stamina?x['長']+x['中']:x['短']+x['速']+x['長']+x['走']+x['中'];
 const bonus=e.anchor.bonus.allocationKnown?directional(e.anchor.surplus):0,nitro=speed?n['短']+n['速']:stamina?n['長']:n['速']+n['長'];
 const runTarget=stamina?0:Math.min(5,f['走']),middleTarget=Math.min(stamina?4:5,f['中']);
 // Research order: avoid observed short risk; keep known closing theory, then
 // goal-specific evidence. Fourth vs fifth-only counted separately; continuation ignored.
 return [-e.risk.short.length,rankTheory(e.closing.mare)??-1,rankTheory(e.closing.sire)??-1,dir(l.fourth),nitro,stamina?-n['短']:0,runTarget+middleTarget,directional(c),dir(l.fifthOnly),bonus,directional(f),e.cross.documented,-e.births];}
function compare(a,b){if(!a?.valid)return b?.valid?1:0;if(!b?.valid)return -1;const aa=priority(a),bb=priority(b);for(let i=0;i<aa.length;i++)if(aa[i]!==bb[i])return bb[i]-aa[i];return 0;}
function decision(base,candidate){const evidence=compareEvidence(candidate,base);if(!candidate?.valid||!base?.valid)return {adopt:false,reason:'構造または指定祖先の一次条件不一致',evidence};
 const safetyLoss=evidence.losses.some(x=>x.startsWith('締め理論:')||x==='近親懸念'||x==='リスク未確認');
 const positive=evidence.gains.some(x=>!['近親懸念','リスク未確認','追加クロス未確認'].includes(x));
 const adopt=!safetyLoss&&(positive||(candidate.births<base.births&&evidence.comparable&&!evidence.losses.length))&&compare(candidate,base)<0;
 return {adopt,reason:adopt?'観測された改善を含む研究探索優先（能力優位ではない）':safetyLoss?'締め理論または近親リスクの悪化':'追加工程を採用する観測根拠なし、または研究優先順が上がらない',evidence,gameVerified:false};}
return Object.freeze({version,paths,thresholds,inspect,compareEvidence,priority,compare,decision,rankTheory,lineKey,safePed});
});
