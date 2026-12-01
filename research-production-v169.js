/* Independent interval estimator. Historical player research, not official formula. */
(function(root){'use strict';
const ranks={A:[100,Infinity],B:[85,99],C:[70,84],D:[55,69],E:[0,54]};
const mem={1:[700,799],2:[600,699],3:[500,599],4:[400,499],5:[300,399],6:[200,299]};
const intersect=(a,b)=>[Math.max(a[0],b[0]),Math.min(a[1],b[1])];
const exact=v=>v!==''&&v!=null&&Number.isInteger(Number(v))&&Number(v)>=0;
function estimate(h){
 let sp=ranks[h.spRank]||[0,Infinity],st=ranks[h.stRank]||[0,Infinity],rules=[],issues=[];
 if(h.upperA==='計り知れない素質を感じます'&&h.upperB==='この御方は馬神様の化身かもしれません'&&h.type==='speed'&&h.spRank==='A'&&h.stRank==='A'){
  sp=intersect(sp,[151,200]);st=intersect(st,[120,199]);rules.push('添付チェッカーの同一条件例（新コメント未検証・上限は参考元の計算上限）');
 }
 if(h.upperA==='計り知れない素質を感じます'&&h.upperB==='数多くの馬をみてきましたが時代を築くこと間違いないです'&&h.type==='speed'&&h.spRank==='A'&&h.stRank==='A'){
  sp=intersect(sp,[126,154]);st=intersect(st,[120,136]);rules.push('添付チェッカー比較例（2026-11-30、時代を築く・SP型・AA）');
 }
 const inverse=(range,ratio)=>[Math.ceil(range[0]*1000/ratio[1]),Math.ceil((range[1]+1)*1000/ratio[0])-1];
 for(const k of ['sp','st']){
  const rank=ranks[h[k+'InitialRank']],v=h[k+'InitialMeasured'];
  if(v!==''&&v!=null&&!exact(v)){issues.push(k+'初期実測値が不正');continue;}
  const initial=exact(v)?intersect(rank||[0,Infinity],[Number(v),Number(v)]):rank;
  if(!initial)continue;
  if(initial[0]>initial[1]){issues.push(k+'初期ランクと実測値が矛盾');continue;}
  const ratio=k==='sp'?mem[h.memory]:[500,500];if(!ratio)continue;
  const r=inverse(initial,ratio);if(k==='sp')sp=intersect(sp,r);else st=intersect(st,r);
  rules.push(k.toUpperCase()+'初期割合 '+ratio.map(x=>x/10).join('～')+'%（切捨て仮説）');
 }
 // Sum bands: player research / provisional exclusive comment bands.
 const band=h.upperB==='常識では測れないような馬ですね'?[275,299]:h.upperB==='数多くの馬をみてきましたが時代を築くこと間違いないです'?[250,274]:h.upperB==='この御方は馬神様の化身かもしれません'?[300,Infinity]:null;
 let total=null;
 if(band){
  rules.push('上段B 合計 '+band[0]+'～'+(Number.isFinite(band[1])?band[1]:'上限不明')+'（研究仮説）');
  // For each axis the other axis must satisfy its own range, sum and type.
  // Finite upper bounds allow exact integer projection; otherwise retain open upper bounds.
  const project=(a,b,dir)=>{
   let lo=Math.max(a[0],band[0]-b[1]),hi=Math.min(a[1],band[1]-b[0]);
   if(dir===1){lo=Math.max(lo,b[0]+1,Math.ceil((band[0]+1)/2));}
   if(dir===-1){hi=Math.min(hi,b[1]-1,Math.floor((band[1]-1)/2));}
   return [lo,hi];
  };
  const dir=h.type==='speed'?1:h.type==='stamina'?-1:0;
  const a=project(sp,st,dir),b=project(st,sp,-dir);sp=a;st=b;
 }
 if(h.type==='speed'){sp=intersect(sp,[st[0]+1,Infinity]);st=intersect(st,[0,sp[1]-1]);}
 if(h.type==='stamina'){st=intersect(st,[sp[0]+1,Infinity]);sp=intersect(sp,[0,st[1]-1]);}
 if(sp[0]>sp[1]||st[0]>st[1])issues.push('条件に共通範囲なし');
 if(band&&sp[0]<=sp[1]&&st[0]<=st[1])total=[Math.max(band[0],sp[0]+st[0]),Math.min(band[1],sp[1]+st[1])];
 if(total&&total[0]>total[1])issues.push('合計条件に共通範囲なし');
 const clean=r=>r[0]>r[1]?null:r.map(x=>Number.isFinite(x)?x:null);
 return {sp:clean(sp),st:clean(st),issues,rules,total:total?clean(total):null,version:171};
}
function rank(horses,goal,sex){return horses.filter(h=>h.status!=='見送り'&&(sex==='不問'||h.sex===sex)&&h.spRank&&h.stRank).map(h=>({h,e:estimate(h)})).filter(x=>!x.e.issues.length&&x.e.sp&&x.e.st).map(x=>({...x,score:x.e.sp[0]*(goal==='speed'?2:1)+x.e.st[0]*(goal==='stamina'?2:1)})).sort((a,b)=>b.score-a.score);}
const api={estimate,rank};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DabimasProduction169=api;
})(typeof window!=='undefined'?window:globalThis);
