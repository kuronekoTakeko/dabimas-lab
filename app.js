(()=>{'use strict';
const FACTORS=['短','速','底','長','走','中','強','雷','堅','難','適','丈','早','晩'];
const RAW_URL='https://raw.githubusercontent.com/takana666/DBMSdata_search/main/mydata.csv';
const SAVE_KEY='dabimas_lab_v02_state'; // preserve user data when upgrading from v0.2
const PED_FIELDS=['父','父父','父父父','父父父父','父父母父','父母父','父母父父','父母母父','母父','母父父','母父父父','母父母父','母母父','母母父父','母母母父'];
const SP_LINES=['ハビタット系','ボールドルーラー系','フェアトライアル系','クラリオン系','プリンスビオ系','トムフール系'];
const ST_LINES=['ハイペリオン系','ブレニム系','ネヴァーセイダイ系','プリンスキロ系','モスボロー系','フェアウェイ系'];
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s||'').normalize('NFKC').replace(/[\s　]/g,'').replace(/[－―ｰ]/g,'-');
// v166: bounded memo of pure string normalization. No horse records or user state.
const keyMemo166=new Map();
const key=s=>{if(typeof s!=='string')return normalize(s).toLowerCase();
 const hit=keyMemo166.get(s);if(hit!==undefined)return hit;
 const value=normalize(s).toLowerCase();if(keyMemo166.size>=16384)keyMemo166.clear();keyMemo166.set(s,value);return value;};
function splitName(display){
 const v=String(display||'').trim();
 const m=v.match(/^(.*?)-([^-]+)-$/);if(m)return{name:m[1],variant:m[2]};
 const m2=v.match(/^(.*?)[-－]([^-－]+)$/);if(m2)return {name:m2[1],variant:m2[2]};
 // CSV has numbered releases such as キングカメハメハ2012. Keep the exact ID
 // unchanged for ownership/save lookup, but treat the 4-digit suffix as a variant
 // when finding same-name pedigree candidates. This is a RESEARCH grouping;
 // actual in-game mating theory still needs confirmation.
 const year=v.match(/^(.+?)(19\d{2}|20\d{2})$/);
 return year?{name:year[1],variant:year[2]}:{name:v,variant:''};
}
// Historic user-editable mare rank reference (Gamerch, updated 2016-12-11).
// This is a partial historical list, NOT the current complete 2026 in-game master.
// Rows not listed are '未確認', not '名牝以外'.
const RANK12_SOURCE="https://dabimasu.gamerch.com/繁殖牝馬親系統一覧";
const RANK12_MEIHIN=new Set(["アンフェアデッキ", "トランピアス", "コンディションアイ", "ハイベロシティ", "リュミエールレイン", "マリアミラージュ", "ピュアセレモニー", "アルバトール", "ウオッカ", "エアグルーヴ", "エリンバード", "エンブレイスマイン", "キャタリナ", "キャピタリスト", "グランチャント", "グレイスプレスト", "シームレスラウンド", "シュガーハート", "シンハライト", "シーザリオ", "スカーレットブーケ", "スロープクラウン", "タニノシスター", "スウィートダウニー", "テイクトゥハート", "トエルフェスカ", "トーンスタイル", "ドリームフルール", "ノースリアルト", "ハルスコール", "ハープスター", "ハーベストムーン", "ヒストリックスター", "フォローアンジュ", "ブラックエンブレム", "ブランモンド", "ベガ", "ベルクリート", "マリアライト", "ミココノチカラ", "ミッキークイーン", "メジャーエンブレム", "メジロフランシス", "ルインズリープ", "レイアンタレス", "プリーストライン", "ファルダーサイン", "ブエナビスタ", "シアンフェリア", "サフメルディ", "ソルベントステージ", "ネイジュシエル", "ビビッドカラー", "ビワハイジ", "ヴィブロス", "ハルーワスウィート", "ハリウッドドリーム", "ベイルバリケイド", "マジェスティレイ", "ラフオーシャン", "ラルジュメール", "ヴィルシーナ"].map(key));
const RANK12_CHOICES=['未確認','名牝','優','良','可','無印','限定牝馬'];
function mareRank12(r){
 const id=key(r?.id||r),name=key(r?.name||r?.id||r);
 const override=state.mareGrades?.[id];
 if(override&&RANK12_CHOICES.includes(override))return {value:override,source:'端末で登録'};
 if(RANK12_MEIHIN.has(name)||RANK12_MEIHIN.has(id))return {value:'名牝',source:'過去の公開リスト'};
 return {value:'未確認',source:'未登録'};
}
// v8.0: Every new device starts with an EMPTY acquisition register.
// Existing localStorage is the source of truth; never merge a hardcoded owner
// snapshot into a user's new phone or a manually cleared PC account.
const ownSeed={};
let state={owned:{},added:[],genomes:[],plans:[],mareFavorites:{},mareGrades:{},homebreds:[]};
try{
 const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
 if(saved&&saved.owned&&typeof saved.owned==='object'){
  state={...state,...saved,owned:{...saved.owned},plans:Array.isArray(saved.plans)?saved.plans:[]};
 }else{
  const old=JSON.parse(localStorage.getItem('dabimas_lab_v01'));
  if(old&&Array.isArray(old.stallions)){
   for(const s of old.stallions)state.owned[key(s.display_name||`${s.name}-${s.variant}-`)]={owned:true,rights:s.rights_remaining||0,verified:s.verification||'manual'};
   if(Array.isArray(old.predictions))state.genomes=old.predictions;
  }
 }
}catch(e){}
if(!Array.isArray(state.plans))state.plans=[];
if(!Array.isArray(state.homebreds))state.homebreds=[];
if(!state.mareFavorites||typeof state.mareFavorites!=='object')state.mareFavorites={};
if(!state.mareGrades||typeof state.mareGrades!=='object')state.mareGrades={};
let master=[], map=new Map(),visible=40, currentTab='auto21', loading=false;
let masterAudit86=null; // public master only; NEVER mutate user production data
let masterUpdateSummary120=null; // source update audit, never a user save
// v6.8: separate parent-system index from child lines and from user saves.
// Rebuild only when a public master is imported/restored; old records stay valid.
let parentRegistry68=null;
function rebuildParentRegistry68(){
 const api=window.DabimasParentTheory56;
 parentRegistry68=api?.buildMasterRegistry?.(master)||null;
}
function currentParentTheory68(){
 const api=window.DabimasParentTheory56;
 if(!api)return null;
 if(!parentRegistry68?.observed)return api;
 return {...api,lookup:name=>api.lookup(name,parentRegistry68),inspect:ped=>api.inspect(ped,{registry:parentRegistry68}),
  isQuarantined:name=>parentRegistry68.quarantined?.has(key(name))||false};
}
// v8.4: compare the actual per-device owned register with imported CSV IDs.
// Missing a public record NEVER removes ownership or silently invents ancestry.
function masterIntegrityNotice86(){
 const a=masterAudit86;
 if(!master.length||!a)return 'v8.6｜公開CSV未取込。保存プラン・所持情報には影響しません。';
 const details=a.duplicateGroups?` ／ 重複ID ${a.duplicateGroups}組（余分な行 ${a.duplicateExtraRows}件）／ 血統・因子矛盾 ${a.quarantinedIds}件 ／ 距離等の異なる属性 ${a.uncertainAttributes}項目`:' ／ 重複IDなし（取り込み時点で整理済みの場合は元の行数不明）';
 return `v8.6｜公開マスター ${a.sourceRows}行・異なる登録ID ${a.uniqueIds}頭${details}。矛盾する属性は推測で決めず未確認。所持・プラン・実馬は変更しません。`;
}
function masterCoverage84(){
 if(!master.length)return 'v8.4｜公開CSV未取込。所持情報と既存プランは維持しています。';
 const ids=new Set(master.map(r=>key(r.id)));
 const acquired=Object.entries(state.owned||{}).filter(([id,v])=>v?.owned===true);
 const absent=acquired.map(([id])=>id).filter(id=>!ids.has(key(id)));
 const mares=master.filter(r=>horseSex(r)==='female').length;
 return `v8.4｜公開CSV ${master.length}頭（繁殖牝馬 ${mares}頭）／取得済み ${acquired.length}頭中、CSVと一致 ${acquired.length-absent.length}頭・CSVに未収録 ${absent.length}頭。`+
  (absent.length?` 未収録：${absent.slice(0,8).join('・')}${absent.length>8?' ほか':''}。所持チェックは維持。祖先情報が欠ける馬は、無理に血統を補完せず未確認扱いにします。`:'');
}
function parentRegistryNotice68(){
 const n=parentRegistry68;
 if(!n?.observed)return 'この端末の公開マスターには親系統pa列がありません。データ管理から「公開CSVから読み込む」を1回実行すると、途中配合理論の根拠を増やせます（所持・プランは維持）。';
 return `公開CSVの親系統：${n.known}祖先名・${n.observed}件の記録を照合。相互に矛盾した馬名${n.conflicts.length}件は未確認扱い。子系統からの推測は行いません。`;
}

let stagingAuto21=false;
function persist(){if(stagingAuto21)return true;try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));return true;}catch(e){$('importStatus').textContent='端末に保存できません。空き容量・ブラウザの設定を確認してください。';return false;}}
if(!localStorage.getItem(SAVE_KEY))persist();
function toSeed(s){return{id:s.display_name||`${s.name}-${s.variant}-`,name:s.name,variant:s.variant||'',factors:s.factors||[],rights:s.rights_remaining||0,lineage:s.lineage||'',ancestry:[],isSeed:true};}
function buildMap(){
 // v8.6: collapse duplicated CSV IDs before any parent-system lookup or
 // race-dependent ordering. The existing IndexedDB format remains readable.
 const integrity=window.DabimasMasterIntegrity86;
 if(integrity?.reconcile&&master.length){const normalized=integrity.reconcile(master);master=normalized.records;
  // Retain an original duplicate audit on the same in-memory master.
  if(!masterAudit86||normalized.audit.duplicateGroups)masterAudit86=normalized.audit;}
 // Old IndexedDB masters may retain the pre-v2.5 name "キングカメハメハ2012".
 // Re-derive name/variant from the ORIGINAL ID every time without replacing the
 // actual ID, so existing owner flags, pedigrees and JSON exports remain stable.
 for(const r of master){const parsed=splitName(r.id);if(r.name!==parsed.name||r.variant!==parsed.variant){
  r.name=parsed.name;r.variant=parsed.variant;
 }}
 map=new Map(master.map(r=>[key(r.id),r]));for(const s of SEED){const k=key(s.display_name);if(map.has(k)){const v=map.get(k);if(!v.factors.length&&!v.duplicateConflict86)v.factors=s.factors||[];}else if(!master.length||state.owned[k]?.owned)map.set(k,toSeed(s));}for(const m of state.added||[]){const k=key(m.id||`${m.name}-${m.variant}-`);if(!map.has(k))map.set(k,m);}}
function getRows(){return [...map.values()];}
// Source's published index separates entries by distance field presence; keep as an explicit heuristic.
// Data imported on v0.6 can be recognized without redownloading the master.
function horseSex(r){if(r.isSeed)return 'male';if(r.sex==='male'||r.sex==='female')return r.sex;if(r.distance!==undefined)return String(r.distance).trim()?'male':'female';return 'unknown';}
function maleRows(){return getRows().filter(r=>horseSex(r)!=='female');}
function mareRows(){return getRows().filter(r=>horseSex(r)==='female');}
function isOwned(r){return !!(state.owned[key(r.id)]?.owned);}
function getRights(r){return state.owned[key(r.id)]?.rights??0;}
function chip(x,cls=''){return `<span class="chip ${cls}">${esc(x)}</span>`;}
function updateHeader(){const rows=maleRows();const count=Object.values(state.owned).filter(v=>v?.owned).length;$('headStats').innerHTML=`<div class="counter"><b>${rows.length}</b>登録種牡馬</div><div class="counter"><b>${count}</b>所持チェック</div><div class="counter"><b>${rows.filter(r=>isOwned(r)&&r.factors.length>=3).length}</b>所持3因子</div><div class="counter"><b>${mareRows().length}</b>公開繁殖牝馬</div>`;
$('masterBanner').innerHTML=master.length?`<div class="line between"><span><b>公開マスター：${master.length}頭</b><br><span class="muted">所持馬と同名・因名を自動照合しています。</span></span><button class="btn ghost small" id="gotoSettings">更新</button></div>`:`<b>マスターは未取込です。</b><p class="muted">この端末の所持チェックは${count}頭です。種牡馬・繁殖牝馬の全データを表示するには公開CSVを取り込んでください。</p><button class="btn" id="gotoSettings">公開マスターを読み込む</button>`;
$('gotoSettings').onclick=()=>switchTab('settings');}
function renderCatalog(){const q=normalize($('search').value).toLowerCase(),fo=$('ownedFilter').value,fc=$('factorFilter').value,so=$('sortFilter').value;let arr=maleRows().filter(r=>{if(fo==='yes'&&!isOwned(r)||fo==='no'&&isOwned(r)||fo==='unmatched'&&!(master.length&&r.isSeed))return false;if(fc!=='all'&&r.factors.length!==Number(fc))return false;return !q||normalize(r.id+' '+r.factors.join(' ')+' '+(r.lineage||'')).toLowerCase().includes(q);});arr.sort((a,b)=>so==='owned'?(Number(isOwned(b))-Number(isOwned(a))||a.id.localeCompare(b.id,'ja')):so==='factor'?b.factors.length-a.factors.length||a.id.localeCompare(b.id,'ja'):a.id.localeCompare(b.id,'ja'));$('catalogCount').textContent=`${arr.length}件中 ${Math.min(visible,arr.length)}件を表示`;const shown=arr.slice(0,visible);$('horseList').innerHTML=shown.length?shown.map(r=>{const owned=isOwned(r);return `<div class="horse"><input type="checkbox" data-owned="${esc(r.id)}" ${owned?'checked':''} aria-label="${esc(r.id)}を所持"><div class="horse-main"><div class="line"><strong>${esc(r.id)}</strong>${owned?chip('所持','owned'):''}${master.length&&r.isSeed?chip('未照合','warn'):''}${r.sourceUnlisted120?chip('最新CSV未掲載','warn'):''}</div><div class="chips">${r.factors.length?r.factors.map(f=>chip(f)).join(''):chip('因子未登録','nofac')} ${r.lineage?chip(r.lineage):''}</div></div><div class="right" style="text-align:right"><button class="btn ghost small" data-detail="${esc(r.id)}">詳細</button></div></div>`;}).join(''):'<div class="empty">該当する馬がありません。検索条件を変えてください。</div>';$('more').classList.toggle('hidden',arr.length<=visible);}
function showDetail(id){const r=map.get(key(id));if(!r)return;$('dialogTitle').textContent=r.id;let t=`<div class="metrics">${(r.factors||[]).map(f=>chip(f)).join('')}${r.lineage?chip(r.lineage):''}${isOwned(r)?chip('所持','owned'):''}${r.sourceUnlisted120?chip('最新CSV未掲載','warn'):''}</div>`;
if(r.ancestry?.length){let lineMap={},fMap={};for(const a of r.ancestry){if(a.line)lineMap[a.line]=(lineMap[a.line]||0)+1;for(const f of (a.factors||[]))fMap[f]=(fMap[f]||0)+1;}
t+=`<p class="muted"><b>登録血統の父系・母系祖先15枠</b>（この種牡馬の血統情報。完成産駒のニトロではありません）</p><div class="metrics">${Object.entries(fMap).sort((a,b)=>b[1]-a[1]).map(([f,n])=>chip(`${f} ×${n}`)).join('')}</div>`;
t+=`<div class="metrics">${Object.entries(lineMap).filter(([l])=>SP_LINES.includes(l)||ST_LINES.includes(l)).map(([l,n])=>chip(`${l}: ${n}`)).join('')}</div>`;
t+='<div style="max-height:270px;overflow:auto"><table class="detailtbl"><thead><tr><th>血統位置</th><th>祖先馬</th><th>因子</th><th>子系統</th></tr></thead><tbody>'+r.ancestry.map(a=>`<tr><td>${esc(a.path)}</td><td>${esc(a.horse)}</td><td>${esc((a.factors||[]).join('・'))}</td><td>${esc(a.line||'')}</td></tr>`).join('')+'</tbody></table></div>';}
else t+='<p class="muted">血統詳細は未登録です。マスターCSV取り込み後に表示できます。</p>';
if(master.length&&r.isSeed){const suggestions=master.filter(x=>normalize(x.name)===normalize(r.name)).sort((a,b)=>{const s=x=>JSON.stringify([...x.factors].sort())===JSON.stringify([...r.factors].sort())?0:1;return s(a)-s(b);}).slice(0,12);
t+=`<div class="notice warn">このスクショ読み取り名は公開マスターと一致していません。誤字の場合は下の候補で照合してください。</div>`;
if(suggestions.length)t+=`<p class="muted">同じ種牡馬名の候補</p>${suggestions.map(x=>`<div class="slot"><span>${esc(x.id)}</span><button class="btn small ghost" data-reconcile="${esc(x.id)}">この馬に移す</button></div>`).join('')}`;
}
if(r.talent)t+=`<p class="muted">非凡：${esc(r.talent)}</p>`;
$('dialogBody').innerHTML=t;$('horseDialog').showModal();$('dialogBody').querySelectorAll('[data-reconcile]').forEach(btn=>btn.onclick=()=>{const target=btn.dataset.reconcile;const ok=confirm(`${r.id} の所持チェックを ${target} に移しますか？`);if(!ok)return;state.owned[key(target)]={...state.owned[key(r.id)],owned:true,verified:'user_confirmed'};state.owned[key(r.id)]={...state.owned[key(r.id)],owned:false};persist();buildMap();renderAll();$('horseDialog').close();});
}
function combinations(arr,n){const result=[];function rec(a,j){if(a.length===n){result.push(a);return;}for(let i=j;i<=arr.length-(n-a.length);i++)rec([...a,arr[i]],i+1);}rec([],0);return result;}
function getCandidates(maxResults=40){const groups=new Map();for(const r of maleRows()){if(!isOwned(r)||r.factors.length===0)continue;const g=normalize(r.name).toLowerCase();if(!groups.has(g))groups.set(g,[]);groups.get(g).push(r);}const out=[];for(const [base,arr] of groups){if(arr.length<3)continue;const limit=Math.min(4,arr.length);for(let n=3;n<=limit;n++){for(const set of combinations(arr,n)){const ff=set.flatMap(r=>r.factors);const kinds=[...new Set(ff)];if(kinds.length<6)continue;let cnt=Object.fromEntries(FACTORS.map(f=>[f,ff.filter(x=>x===f).length]));const goal=$('auto21Goal')?.value||'balance';
// Research heuristic for ranking only. NOT an ability/bonus formula.
const score=goal==='speed'?cnt['短']*5+cnt['速']*3+cnt['走']*2+cnt['中']*1:goal==='stamina'?cnt['長']*5+cnt['中']*3+cnt['底']*2+cnt['走']:cnt['短']*3+cnt['速']*3+cnt['長']*3+cnt['走']*2+cnt['中']*2+cnt['底'];
out.push({base,set,kinds,score,count:cnt});}}}return out.sort((a,b)=>b.score-a.score||b.kinds.length-a.kinds.length||a.set.length-b.set.length).slice(0,maxResults>0?maxResults:undefined);}
function renderCandidates(){if(!$('candidateSummary')||!$('candidates'))return;const v=getCandidates();$('candidateSummary').textContent=`因子6種類以上の一次候補：${v.length}組（最多40組表示）。取得済みなら権利数0でも含みます。`; $('candidates').innerHTML=v.length?v.map((c,i)=>`<div class="card"><div class="results-head"><h3>${i+1}. ${esc(c.set[0].name)}</h3><span class="score">${c.kinds.length}種類の因子</span></div><div class="metrics">${c.kinds.map(f=>chip(f)).join('')}</div>${c.set.map((r,j)=>`<div class="slot"><strong>構成候補 ${j+1}</strong><span>${esc(r.id)}　${r.factors.map(f=>chip(f)).join('')}　${chip('取得済み','owned')}</span></div>`).join('')}<div class="plan-actions"><button class="btn small" data-save-candidate="${i}">この候補を計画に保存</button></div><p class="muted">目的別に因子を重み付けして並び替えています。血統の配合プラン保存後に3×4×5の仮ルートを生成できます。成立の保証、完成産駒のニトロ・子系統補正、SP/ST予想は未実装です。</p></div>`).join(''):'<div class="empty">所持馬の中に、因子6種類が揃う同名種牡馬の組合せはありません。公開CSVを読み込み、所持馬にチェックを追加してください。</div>';}
function genomeRows(){return (state.genomes||[]).map((v,i)=>`<div class="card"><div class="results-head"><b>${esc(v.name||'名称未設定')}</b><span class="muted">${esc(v.at||'')}</span></div><div class="muted">SP ${esc([v.spMin??v.sp0,v.spMid??v.sp1,v.spMax??v.sp2].join(' / '))}　ST ${esc([v.stMin??v.st0,v.stMid??v.st1,v.stMax??v.st2].join(' / '))}</div></div>`).join('')||'<div class="empty">まだ記録がありません。</div>';}
function renderAll(){auto21RefreshCandidates();updateHeader();const parentInfo68=$('parentRegistry68Info');if(parentInfo68)parentInfo68.textContent=parentRegistryNotice68();const coverage84=$('masterCoverage84Info');if(coverage84)coverage84.textContent=masterCoverage84();const integrity86=$('masterIntegrity86Info');if(integrity86)integrity86.textContent=masterIntegrityNotice86();if(currentTab==='mares')renderMares();if(currentTab==='homebreds')renderHomebreds();if(currentTab==='catalog')renderCatalog();renderSavedPlans();$('genomeHistory').innerHTML=genomeRows();updateCleanStatus();}
function switchTab(id){currentTab=id;document.querySelectorAll('.panel').forEach(el=>el.classList.toggle('active',el.id===id));document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===id?'true':'false'));if(id==='catalog')renderCatalog();if(id==='mares')renderMares();if(id==='homebreds')renderHomebreds();if(id==='plans')renderCandidates();if(id==='library'){renderSavedPlans();if(openPlanId)showPlanEditor(openPlanId);}if(id==='pedigree')renderPedigree();if(id==='bc14')renderBCExplorer14();window.scrollTo(0,0);}
function parseCSV(txt){if(txt.charCodeAt(0)===0xFEFF)txt=txt.slice(1);let rows=[],row=[],field='',quoted=false;for(let i=0;i<txt.length;i++){const ch=txt[i];if(ch==='"'){if(quoted&&txt[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(ch===','&&!quoted){row.push(field);field='';}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(field);if(row.some(x=>x!==''))rows.push(row);row=[];field='';}else field+=ch;}if(field!==''||row.length){row.push(field);rows.push(row);}return rows;}
function processCSV(txt){const parsed=parseCSV(txt);const hdr=parsed.shift()||[];const ind=s=>hdr.indexOf(s);if(ind('馬名')<0||ind('因子1')<0||ind('chi:父')<0)throw Error('たかな牧場データのCSV形式を確認してください（必要な列がありません）');let rows=[];for(const cols of parsed){const get=s=>String(cols[ind(s)]||'').trim(),id=get('馬名');if(!id)continue;const a=splitName(id),f=['因子1','因子2','因子3'].map(get).filter(Boolean);const ancestry=PED_FIELDS.map(path=>({path,horse:get(path),factors:[1,2,3].filter(n=>ind(path+'_因子'+n)>=0).map(n=>get(path+'_因子'+n)).filter(Boolean),line:get('chi:'+path),parentSystem:get('pa:'+path)})).filter(x=>x.horse);rows.push({id,name:a.name,variant:a.variant,display:id,factors:f,lineage:get('子系統'),parentSystem:get('pa:父'),ancestry,talent:get('非凡'),distance:get('距離'),sex:get('距離')?'male':'female',start:get('成長'),rating:get('実績')});}if(rows.length<100)throw Error('データ件数が少なすぎます。別のCSVを選んでいませんか？');return rows;}
function idb(){return new Promise((res,rej)=>{try{const req=indexedDB.open('dabimas_lab_v02',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('db'))req.result.createObjectStore('db');};req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);}catch(e){rej(e);}});}
async function saveMaster(data){try{const db=await idb();await new Promise((res,rej)=>{const t=db.transaction('db','readwrite');t.objectStore('db').put(data,'master');t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});db.close();return true;}catch(e){return false;}}
async function readMaster(){try{const db=await idb();const v=await new Promise((res,rej)=>{const t=db.transaction('db');const q=t.objectStore('db').get('master');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});db.close();return Array.isArray(v)?v:null;}catch(e){return null;}}
async function setMaster(csv){
 const raw=processCSV(csv);
 const integrity=window.DabimasMasterIntegrity86;
 const dedup=integrity?.reconcile?integrity.reconcile(raw):{records:raw,audit:null};
 const update=window.DabimasMasterUpdate120;
 if(!update?.compare)throw Error('公開データ更新の安全確認モジュールがありません。更新を中止しました。');
 const compared=update.compare(master,dedup.records);
 const newMaster=compared.merged;
 // Save first. A failed IndexedDB write must not replace the displayed master.
 if(!(await saveMaster(newMaster)))throw Error('公開マスターの保存に失敗しました。既存データを維持しました。');
 master=newMaster;masterAudit86=dedup.audit;masterUpdateSummary120=compared.summary;
 buildMap();rebuildParentRegistry68();renderAll();
 const d=compared.summary;
 $('importStatus').textContent=`v120｜公開CSV ${d.publishedCount}ID／更新後 ${master.length}ID。追加${d.added}・血統/因子等の変更${d.modifiedStructural}・属性のみ変更${d.modifiedAttributes}・今回CSV未掲載（保持）${d.notInLatest}。所持・権利・保存プラン・自家製馬は変更なし。${d.notInLatest?'最新版にない旧IDは未確認扱いで保持。':''} ${parentRegistryNotice68()}`;
}
async function loadWeb(){if(loading)return;loading=true;$('loadWebMaster').disabled=true;$('importStatus').textContent='公開CSVを読み込んでいます…';try{const r=await fetch(RAW_URL,{cache:'no-store'});if(!r.ok)throw Error(`HTTP ${r.status}`);await setMaster(await r.text());}catch(e){$('importStatus').textContent='Web取り込みに失敗しました（通信制限/CORSなど）：'+e.message+'。CSVを保存してファイル選択から読み込む方法も使えます。';}finally{loading=false;$('loadWebMaster').disabled=false;}}
function dl(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function productionDataBackup(){return {version:13,owned:state.owned,added:state.added,genomes:state.genomes,plans:state.plans,mareFavorites:state.mareFavorites,mareGrades:state.mareGrades,homebreds:state.homebreds};}
// v113: Portable snapshot intentionally includes BOTH browser personal data and
// the public master cached in IndexedDB.  Export is user-initiated; no server sync.
function portableSnapshot113(){
 return {format:'dabimas-portable-v113',version:113,exportedAt:new Date().toISOString(),
  personal:productionDataBackup(),publicMaster:{source:'imported-public-CSV',records:master}};
}
function validPortable113(obj){
 if(!obj||obj.format!=='dabimas-portable-v113'||!obj.personal||!obj.publicMaster)throw Error('v113端末移行ファイルではありません。');
 const p=obj.personal, a=obj.publicMaster.records;
 if(!p.owned||typeof p.owned!=='object'||Array.isArray(p.owned)||
  !Array.isArray(p.plans)||!Array.isArray(p.homebreds)||!Array.isArray(p.genomes)||
  !Array.isArray(p.added)||!Array.isArray(a)||a.length>50000||
  a.some(r=>!r||typeof r.id!=='string'||!r.id.trim()||!Array.isArray(r.ancestry)||!Array.isArray(r.factors)))
  throw Error('バックアップの構造が不正です。既存データは変更しません。');
 return p;
}
async function restorePortable113(obj){
 let p=validPortable113(obj), incoming=obj.publicMaster.records;
 const counts=`所持 ${Object.values(p.owned).filter(v=>v?.owned).length}頭、プラン ${p.plans.length}件、自家製馬 ${p.homebreds.length}頭、公開マスター ${incoming.length}件`;
 const current=`現在の端末：所持 ${Object.values(state.owned).filter(v=>v?.owned).length}頭、プラン ${state.plans.length}件。`;
 if(prompt('【端末移行・復元】\n'+current+'\n復元元：'+counts+'\n個人データをバックアップ時点の内容に置き換えます。公開マスターは既存IDを残して不足IDを追加します。\n必ず別端末側の最新ファイルを選んだことを確認してください。\n続ける場合は「復元」と入力してください。')!=='復元')return false;
 // Always export a rescue snapshot before modifying either storage area.
 dl('dabimas_before_portable_restore_'+new Date().toISOString().slice(0,10)+'.json',portableSnapshot113());
 const oldState=state, oldMaster=master.slice(), oldAudit=masterAudit86;
 const seen=new Set(master.map(r=>key(r.id)));
 const newMaster=master.slice();for(const r of incoming){let k=key(r.id);if(!seen.has(k)){seen.add(k);newMaster.push(r);}}
 const newState={...state,...p,owned:{...p.owned},plans:p.plans.slice(),homebreds:p.homebreds.slice(),genomes:p.genomes.slice(),added:p.added.slice(),
  mareFavorites:{...(p.mareFavorites||{})},mareGrades:{...(p.mareGrades||{})}};
 // Verify the browser can persist the personal snapshot before mutating IndexedDB.
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(newState));}
 catch(e){throw Error('個人データの保存領域が不足しています。変更は取り消しました。');}
 const masterSaved=await saveMaster(newMaster);
 if(!masterSaved){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(oldState));}catch(e){}
  throw Error('公開マスターの保存に失敗しました。元の個人データを復元しました。');
 }
 state=newState;master=newMaster;masterAudit86=null;openPlanId=null;
 buildMap();rebuildParentRegistry68();closeEditor();renderAll();
 $('portableStatus113').textContent='端末移行が完了：'+counts+'。公開マスターは既存IDを維持し、不足分を追加しました。';
 return true;
}
function clearPersonalForTest113(){
 const message='【実機テスト用の全クリア】\n所持チェック・権利数、保存プラン、自家製馬、ゲノム記録を消去します。\n公開マスターの種牡馬・繁殖牝馬データ、登録追加馬、名牝ランクは残します。\n続ける場合は「全クリア」と入力してください。';
 if(prompt(message)!=='全クリア')return false;
 dl('dabimas_before_test_clear_'+new Date().toISOString().slice(0,10)+'.json',portableSnapshot113());
 const previous=state;
 state={...state,owned:{},plans:[],homebreds:[],genomes:[],mareFavorites:{}};
 if(!persist()){state=previous;return false;}
 openPlanId=null;buildMap();closeEditor();renderAll();
 $('portableStatus113').textContent='実機テスト用の個人記録をクリアしました。公開マスター・追加登録馬・名牝ランクは維持しています。';
 return true;
}
function clearProductionData(){
 // The public sire/mare master is stored separately in IndexedDB; never touch it.
 state.plans=[];state.homebreds=[];state.genomes=[];openPlanId=null;
 persist();closeEditor();renderAll();updateCleanStatus();
}
function updateCleanStatus(){const el=$('productionResetStatus');if(el)el.textContent=`現在：配合プラン ${state.plans.length}件 ／ 自家製・仮馬 ${state.homebreds.length}頭 ／ 能力記録 ${state.genomes.length}件。所持チェック ${Object.values(state.owned).filter(v=>v?.owned).length}件。`;}
function requestProductionReset(){
 const confirmation=prompt('プラン・自家製馬・仮馬・能力記録のみリセットします。\n所持チェックと公開マスターは維持します。\n続ける場合は「初期化」と入力してください。');
 if(confirmation!=='初期化')return false;
 dl(`dabimas_before_cleanup_${new Date().toISOString().slice(0,10)}.json`,productionDataBackup());
 clearProductionData();alert('初期化しました。所持チェックと公開マスターは保持されています。念のため画面上部の件数を確認してください。');return true;
}
// v8.3: import is a non-destructive, local-first union. Do not overwrite
// existing plan/homebred IDs, genome records, ownership, or settings.
function importJSON(obj){
 const api=window.DabimasBackupSafety83;
 if(!api){alert('データ保護モジュールが読み込まれていないため、JSON取り込みを中止しました。');return false;}
 const checked=api.review(state,obj);
 if(!checked.ok){alert(checked.reason||'JSON取り込みの安全性を確認できません。');return false;}
 const s=checked.stats,counts=['owned','plans','homebreds','genomes','added','mareGrades','mareFavorites']
  .map(k=>`${k}：追加${s.added[k]||0}／衝突${s.conflicts[k]||0}`).join('\n');
 const message=(checked.freshOnly?'新しい空の端末への所持馬取り込みです。\n':'既存データを優先して取り込みます。\n')+
  '既存データは削除・上書きしません。\n'+counts+'\n'+
  (checked.conflicts?'衝突した外部データは取り込まず、元のJSONに残ります。\n':'')+
  '既存データのバックアップを保存して続けますか？';
 if(!confirm(message))return false;
 dl(`dabimas_before_safe_import_${new Date().toISOString().slice(0,10)}.json`,productionDataBackup());
 // v9.0.1: Commit the non-destructive merge only after storage confirms
 // success. On quota/private-storage failure, preserve the previous in-memory
 // record as well as the original localStorage value. Never report success.
 const previousState=state;
 state=checked.next;
 buildMap();
 if(!persist()){
  state=previousState;
  buildMap();
  $('importStatus').textContent='JSONの取り込み結果を端末に保存できなかったため、変更を取り消しました。既存の所持情報・プラン・実馬・ゲノムは維持されています。';
  return false;
 }
 renderAll();updateCleanStatus();
 $('importStatus').textContent=`v9.0.1：JSONから${checked.added}件を追加。衝突${checked.conflicts}件は端末の既存データを維持しました。衝突分は元のJSONを保存してください。`;
 return true;
}


// v0.4 pedigree explorer: 15 sire-ancestor slots as published; NO foal stats claims
const BONUS_SPEED=new Set(['ハビタット','ボールドルーラー','フェアトライアル','クラリオン','プリンスビオ','トムフール','エクリプス','ダンテ','オーエンテューダー','インテント','ニアークティック','ネアルコ']);
const BONUS_STAMINA=new Set(['ハイペリオン','ブレニム','ネヴァーセイダイ','プリンスキロ','モスボロー','フェアウェイ','サーゲイロード','オリオール','ナスルーラ','テディ','フォルティノ','ヒムヤー','ニアークティック','ネアルコ']);
const BONUS_MAJOR=new Set(['ノーザンダンサー','ヘイルトゥリーズン','レイズアネイティヴ','ファイントップ','プリンスリーギフト','ブランドフォード','マイバブー']);
const canonicalLine=s=>String(s||'').replace(/系$/,'').replace(/[・\s　]/g,'');
function countItems(items){const c={};for(const v of items){if(v)c[v]=(c[v]||0)+1;}return Object.entries(c).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ja'));}
function renderPedigree(){const name=$('pedHorse')?.value?.trim()||'ディープインパクト-央獅-';const r=map.get(key(name));const target=$('pedReport');if(!target)return;
if(!r){target.innerHTML='<div class="empty">種牡馬名・因名を候補から選択してください。正確なフルネームが必要です。</div>';return;}
if(!r.ancestry?.length){target.innerHTML=`<div class="notice warn"><b>${esc(r.id)}</b>の祖先データはありません。公開CSVの読み込み、または未照合名の修正を行ってください。</div>`;return;}
const factors=countItems(r.ancestry.flatMap(a=>a.factors||[]));const lines=countItems(r.ancestry.map(a=>a.line).filter(Boolean));
const matched=lines.filter(([name])=>{const k=canonicalLine(name);return BONUS_SPEED.has(k)||BONUS_STAMINA.has(k)||BONUS_MAJOR.has(k);});
const bonus=(n)=>{const k=canonicalLine(n);return [BONUS_SPEED.has(k)?'SP候補':'',BONUS_STAMINA.has(k)?'ST候補':'',BONUS_MAJOR.has(k)?'メジャー候補':''].filter(Boolean).join('・')||'未分類';};
let t=`<div class="card"><div class="results-head"><h3>${esc(r.id)}</h3>${chip('血統'+r.ancestry.length+'枠')}</div><div class="metrics">${r.factors.map(f=>chip(f)).join('')}${r.lineage?chip(r.lineage):''}</div><p class="muted">以下は種牡馬の登録血統15枠に限った集計です。本人の3因子と祖先側の因子は別に表示し、完成産駒のニトロとの混同を避けています。</p><h4>登録祖先15枠の因子</h4><div class="metrics">${factors.map(([n,v])=>chip(`${n} ${v}`)).join('')||'祖先因子の登録なし'}</div><h4>子系統と本数</h4><div class="metrics">${lines.map(([n,v])=>chip(`${n} ${v}`)).join('')||'子系統なし'}</div></div>`;
t+=`<div class="card"><h3>能力補正が研究されている子系統</h3>${matched.length?matched.map(([n,v])=>`<div class="slot"><strong>${esc(n)} ×${v}</strong><span>${esc(bonus(n))} ／ 配置位置は下の血統表を参照</span></div>`).join(''):'<p class="muted">現在の研究分類に該当する子系統はありません。</p>'}<p class="muted">「候補」は研究上の傾向です。数値の加算、同系統の複数本分の効果、重複上限は断定しません。</p></div>`;
t+=`<div class="card"><h3>登録血統表（祖先15枠）</h3><div class="pedigree-scroll"><table class="detailtbl"><thead><tr><th>位置</th><th>代</th><th>祖先馬</th><th>因子</th><th>子系統</th></tr></thead><tbody>${r.ancestry.map(a=>`<tr class="${a.factors?.length?'ped-match':''}"><td>${esc(a.path)}</td><td>${[...a.path].length}代</td><td>${esc(a.horse)}</td><td>${esc((a.factors||[]).join('・'))}</td><td>${esc(a.line||'')}</td></tr>`).join('')}</tbody></table></div><p class="muted">親世代から4代祖先までを「父」「母」で示す元データの表記です。母親側を含む最終産駒の完成血統はまだ構築していません。</p></div>`;
target.innerHTML=t;}
function renderPedHorseList(){const list=$('pedHorses');if(!list)return;list.innerHTML=maleRows().filter(r=>r.ancestry?.length).map(r=>`<option value="${esc(r.id)}"></option>`).join('');}

// --- Saved breeding-plan library (v0.4) ---
const PLAN_STATUSES=['構想','準備中','生産中','試走・検証','完了'];
const GOAL_LABELS={balance:'スピード・スタミナ両立',speed:'スピード優先',stamina:'スタミナ優先'};
// v2.7 -- Breed-stage guidance ONLY. These are editable research preferences,
// not guaranteed foal factors and NOT added to the game's effective cross score.
function v27FactorGoal(plan){
 const goal=plan?.goal||'balance';
 return goal==='speed'?'速・短':goal==='stamina'?'長・底':'速・長';
}
function v27Wanted(plan,step){
 return typeof step?.wantedFactors==='string'?step.wantedFactors:v27FactorGoal(plan);
}
function v27ParseObserved(value){
 const raw=String(value||'').normalize('NFKC').trim();
 if(!raw)return {ok:true,verified:false,factors:[]};
 if(['なし','無し','無','0'].includes(raw))return {ok:true,verified:true,factors:[]};
 const chars=raw.replace(/[、，・,\s\/／;；]+/g,'').split('');
 if(chars.length<1||chars.length>3||chars.some(x=>!FACTORS.includes(x)))
  return {ok:false,message:'本人因子は「速・短」のように14種類の漢字を最大3個入力してください。0個が確定した場合は「なし」と記入します。'};
 return {ok:true,verified:true,factors:chars};
}
function v27HomeObserved(id){
 const h=state.homebreds.find(x=>key(x.id)===key(id||''));
 if(!h)return {text:'未登録（仮馬）',verified:false};
 if(h.mode!=='real'||!h.factorsVerified)return {text:'未確認（仮馬または因子未記録）',verified:false};
 const values=Array.isArray(h.factors)?h.factors:[];
 return {text:values.length?values.join('・'):'なし（0個）',verified:true};
}
function v27FactorHint(plan,desired,horseId){
 const observed=v27HomeObserved(horseId);
 const goal=String(desired||'').trim()||'未指定';
 const wanted=v27ParseObserved(goal);
 const horse=state.homebreds.find(x=>key(x.id)===key(horseId||''));
 let note='';
 if(observed.verified&&wanted.ok&&wanted.verified){
  const available=[...(horse.factors||[])];
  const missing=wanted.factors.filter(f=>{const i=available.indexOf(f);if(i<0)return true;available.splice(i,1);return false;});
  if(missing.length)note=' ／ 目標と相違（仕込みの再検討候補）';
 }
 return `<span class="v27-factor">本人因子の目標（仮）：<b>${esc(goal)}</b> ／ 実際の本人因子：<b>${esc(observed.text)}</b>${observed.verified?'（記録済）':''}${esc(note)}</span>`;
}
function v27MaleCore(n,plan=null){return plan&&isMaternal66(plan)?chain09Definitions(plan)[n-1]?.sex==='male'&&n!==9:n>=1&&n<=5;}
function v27ConfirmedCount(plan){
 const ids=[];
 for(let n=1;n<=9;n++)if(v27MaleCore(n,plan))ids.push(plan.chain09?.outputs?.[n]||'');
 for(const r of plan.hard23?.preparations||[])if(r.sex==='牡')ids.push(r.foal);
 const actual=ids.filter(Boolean).filter(id=>v27HomeObserved(id).verified).length;
 return {actual,total:ids.filter(Boolean).length};
}

const nowISO=()=>new Date().toISOString();
const dateJP=v=>{try{return new Date(v).toLocaleString('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
const uid=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2)}`;
function defaultSteps(){return[
{uid:uid(),title:'配合成立の確認',cross:'3×4×5の配置・クロス成立を検証（未確定）',sex:'',minSP:'',minST:'',result:'',note:'',done:false},
{uid:uid(),title:'〆種牡馬の準備',cross:'父系で使う配合・性別を決める（未確定）',sex:'牡',minSP:'',minST:'',result:'',note:'',done:false},
{uid:uid(),title:'〆繁殖牝馬の準備',cross:'母系で使う配合・性別を決める（未確定）',sex:'牝',minSP:'',minST:'',result:'',note:'',done:false},
{uid:uid(),title:'最終配合・産駒選別',cross:'成立検証後に最終交配を確定',sex:'不問',minSP:'',minST:'',result:'',note:'',done:false}];}
function newPlan(candidate=null){const created=nowISO(),goal=$('auto21Goal')?.value||'balance';const members=candidate?candidate.set.map(r=>({id:r.id,name:r.name,variant:r.variant,factors:[...r.factors],ownershipAtSave:true})):[];
return{id:uid(),title:candidate?`${candidate.set[0].name} 至高因子候補`:'新しい配合プラン',target:'公式BC（対象レース未設定）',goal:candidate?goal:'balance',status:'構想',note:'',createdAt:created,updatedAt:created,source:{type:candidate?'factor_candidate':'manual',basis:candidate?'同一種牡馬名の因名違いで6種類以上の因子を確認した一次候補':'手動作成',members,factors:candidate?[...candidate.kinds]:[],score:candidate?candidate.score:null,validated:false},steps:defaultSteps()};}
function mergePlans(incoming){if(!Array.isArray(state.plans))state.plans=[];const byId=new Map(state.plans.map(p=>[p.id,p]));for(const p of incoming){if(!p||typeof p!=='object'||typeof p.title!=='string')continue;const clean={...p,id:String(p.id||uid()),steps:Array.isArray(p.steps)?p.steps.slice(0,100):[],source:p.source&&typeof p.source==='object'?p.source:{type:'manual',members:[],factors:[]}};if(byId.has(clean.id)){const old=byId.get(clean.id);if(String(clean.updatedAt||'')>String(old.updatedAt||''))byId.set(clean.id,clean);}else byId.set(clean.id,clean);}state.plans=[...byId.values()];}
let openPlanId=null;
function getPlan(id){return(state.plans||[]).find(p=>p.id===id);}
// v2.3/2.4 saved preparation DAG editor: keep the 9 core steps in their legacy
// array indices for chain09; expose new preliminary matings separately.
function renderHard23Panel(p){
 if(!p.hard23)return '';
 const h=p.hard23,items=h.preparations||[],linked=chain09Summary(p).linked;
 const entries=items.map((r,i)=>`<div class="plan-box" data-h23-index="${i}">
  <h4>準備工程 ${i+1}｜${esc(r.label)}${r.sex==='牡'?'牡':'牝'}の仕込み</h4>
  <p class="muted"><b>${esc(r.father)} × ${esc(r.mother)} → ${esc(r.foal)}</b></p>
  <p class="muted">必要な性別：${esc(r.sex||'牝')} ／ 産駒の祖先位置：${esc(r.path)} ／ 基本工程${r.targetStep}へ接続</p>
  ${r.sex==='牡'?`<p>${v27FactorHint(p,v27Wanted(p,r),r.foal)}</p>`:''}
  <div class="plan-fields">${r.sex==='牡'?`<label>狙いたい本人因子（編集可・仮）<input class="plan-input" data-h23-field="wantedFactors" value="${esc(v27Wanted(p,r))}" placeholder="例：速・短"></label>`:''}<label>工程状態<select class="plan-input" data-h23-field="done"><option value="false" ${!r.done?'selected':''}>未完了</option><option value="true" ${r.done?'selected':''}>完了</option></select></label>
  <label>最低SP（解析後に記入）<input class="plan-input" data-h23-field="minSP" value="${esc(r.minSP||'')}" placeholder="未設定"></label>
  <label>最低ST（解析後に記入）<input class="plan-input" data-h23-field="minST" value="${esc(r.minST||'')}" placeholder="未設定"></label>
  <label>生産・ゲノム結果<input class="plan-input" data-h23-field="result" value="${esc(r.result||'')}" placeholder="ゲーム内解析のみ"></label>
  <label class="wide">工程メモ<textarea class="plan-textarea" data-h23-field="note">${esc(r.note||'')}</textarea></label></div></div>`).join('');
 return `<section class="card"><h3>v${h.version===174?'174 STEP2':h.version===24?'2.4':'2.3'}｜可変${h.stages}工程の生産フロー</h3>
  <p class="muted">最初に以下の仕込み${items.length}工程を上から実施し、その後に既存の通常9工程を順に実施します。仕込み牝馬・種牡馬は未生産の仮馬です。<b>保存済みの産駒リンクは自動的に実馬扱いしません。</b></p>
  <p class="muted">${h.quality173?'旧参考指数':'研究用評価'}${esc(h.metrics?.score??'未計算')}／独立クロス候補${esc(h.independentCount||0)}組／判明クロス因子${esc(h.crossFactors||0)}個。${h.searchLimited?'探索上限に到達。':''}ゲーム内成立・SP/ST・ニトロは未確認。</p>
  ${hardQuality173Html(h.quality173)}
  ${h.search174?`<details open><summary>v174｜多世代・3ルート探索と比較</summary><p class="muted">${esc(h.search174.route)} ／ ${h.search174.tested}試算・構造通過${h.search174.valid}案。枝別探索：${esc(JSON.stringify(h.search174.byBranch))}。1因子種牡馬を含む実所持限定。</p><p class="muted">比較保持${h.search174.portfolio}案／基礎繁殖牝馬${h.search174.foundations}案／補助X${h.search174.xChecked}案。5代最終31枠と父母系を再検査。${h.search174.pruned?'探索予算を使い切りました。':''}ゲーム内成立・BC能力未確認。</p><p class="muted">工程削除再評価 ${h.deletion174?.checked||0}件。${h.deletion174?.cases?.filter(c=>c.requiredByEvidence).length||0}件のみ同一記録条件での観測改善あり。他は未証明で、能力向上を意味しません。</p></details>`:''}
  ${h.audit172?.candidates?.length?`<details class="prod-optional"><summary>v172｜本気型の比較候補・根拠監査（${h.audit172.candidates.length}案）</summary>
  <p class="muted">${esc(h.audit172.caveat)} 有効クロス・配合理論・能力のゲーム内確認は別です。比較対象は今回の同一基礎構成に限られます。</p>
  ${h.audit172.candidates.map((c,i)=>`<p class="muted"><b>比較${i+1}：</b>${c.stages}工程／独立候補 ${c.independent}／クロス因子資料 ${c.crossFactors}／4代 SP系 ${c.sp4}・ST系 ${c.st4}／5代 SP系 ${c.sp5}・ST系 ${c.st5}／因子記録位置 ${c.recordedFactors}/31／因子データなし・実測0区別不能 ${c.noRecordedFactorData}枠。優劣は研究用です。</p>`).join('')}
  <p class="muted">今回の採用候補には別の異因名セット・母側DDS経路の完全網羅は含まれません。比較資料は採用枝${h.audit172.sampled||0}案の範囲${h.audit172.evidenceLimited?"（記録上限96案）":""}。探索${h.audit172.tested}案${h.audit172.searchLimited?'・上限打切り':''}。</p></details>`:''}
  ${entries||'<p class="muted">追加仕込みはありません。通常9工程だけの採用案です。</p>'}
  <div class="notice warn">${linked<9?`基本9工程の仮馬連結が現在${linked}/9件です。親の変更により血統が更新されている場合は再確認してください。`:'基本9工程は仮馬として連結されています。'}
  工程が増えても血統5代の枠に残らない場合は追加していません。数値の採用基準はウマゲノム等の結果から入力してください。</div></section>`;
}
// v6.9b: The optional prerequisite births are real production stages, but
// not slots in the immutable 9-stage pedigree inheritance DAG. Preserve those
// nine indices and all pre-v6.9 saved plans; render prerequisites BEFORE step1.
function mild69PrepStages(p){
 if(!isMaternalDDS67(p)||!p?.mild67)return [];
 const items=[];
 for(const [kind,info,label,sex,target] of [
  ['sire',p.mild67.prep,'締め肌の父を1代生産','牡','基幹工程2の父'],
  ['mare',p.mild67.marePrep,'至高3代目種牡馬に付ける基礎牝馬を1代生産','牝','基幹工程1の母']]){
  if(!info)continue;
  const foal=state.homebreds.find(h=>key(h.id)===key(info.foalId));
  const progress=p.mild67.prepProgress?.[kind]||{};
  items.push({kind,info,label,sex,target,foal,progress});
 }
 return items;
}
function mild69FlowCount(p){return (p.steps||[]).length+mild69PrepStages(p).length;}
function mild71BirthReview(p){
 // Always distinguish slots in a saved plan from new births. The nine-stage
 // DAG is NOT shortened by counting the same planned stage twice. Only
 // previously produced, explicitly linked REAL horses can save a new birth.
 const preps=mild69PrepStages(p).length,records=p.chain09?.reused50||{};
 let reused=0,unverified=0;const steps=[];
 for(let n=1;n<=9;n++){
  const mark=records[n];if(!mark)continue;
  const resolved=chain09Output(p,n);
  if(resolved?.horse?.mode==='real'&&key(resolved.horse.id)===key(mark.id)){
   reused++;steps.push(n);
  }else unverified++;
 }
 const planned=9+preps,remaining=planned-reused;
 return `<div class="notice"><b>v7.1｜生産効率の監査：</b>血統上の配合${planned}工程（基幹9＋準備${preps}）。`+
  `既存の実馬を血統・親子関係で照合して再利用した工程 ${reused}件${steps.length?`（基幹${steps.join('・')}）`:''}。`+
  `新たに生産する必要がある工程の目安 <b>${remaining}工程</b>。`+
  `${unverified?`再利用根拠が不一致の工程${unverified}件は省略不可。`:''}`+
  `別配置の9工程未満への短縮はv7.7の保守的構造監査では条件を通過していません。工程数の表示は省略せず、依存関係・進捗を保持します。</div>`;
}

// v7.2: show independent breeding prerequisites and certified real reuse,
// without presenting the fixed 9-stage pedigree graph as an 8-stage route.
function mild72ScheduleHtml(p){
 const api=window.DabimasMildSchedule72;
 if(!api||!isMaternalDDS67(p))return '';
 const audit=api.analyze(p,{definitions:chain09Definitions(p),records:state.homebreds,
  resolveStep:n=>chain09Output(p,n)});
 if(!audit.applicable)return '';
 const waves=audit.waves.map((group,i)=>`<li><b>第${i+1}群：</b>${group.map(n=>esc(n.label)).join('・')}<span class="muted">（前群の必要工程が完了してから進行）</span></li>`).join('');
 return `<details class="a21-flow" open><summary>v7.2｜マイルド生産順・依存関係の自動整理（${audit.stages}工程）</summary>
 <p class="muted">基幹${audit.core}工程＋準備${audit.preparations}工程。最終産駒までつながる工程 ${audit.connectedCount}/${audit.stages}。過去の既存実馬を厳密照合して再利用 ${audit.recordedReuses}件。<b>計画内で必要な生産 ${audit.newBirths}回</b>（既に実馬として記録 ${audit.recordedReal}件、実馬未確認 ${audit.remainingUnconfirmed}件）。</p>
 <p class="muted">親子の依存関係だけを使って、並行準備できる工程を整理しています。実際の生産日数・牧場枠・種付け権利を保証するものではありません。</p>
 <ol>${waves}</ol>
 ${audit.errors.length?`<p class="notice warn"><b>工程・実馬記録の再確認が必要：</b>${audit.errors.map(esc).join('／')}</p>`:''}
 <p class="muted">v7.7の構造監査では、現行PWAの近親回避を守る限り基幹9工程が最少という条件付き結果です。実馬再利用による新規生産回数の削減とは別です。最終血統の因子・至高成立・産駒能力を保証するものではありません。</p>
 </details>`;
}
// v7.7: show a reproducible pedigree-topology bound rather than promising
// a fictitious 8-stage mating. Read-only and compatible with old saved plans.
// v7.8: only saved evidence, no runtime claims about game breeding effects.
function mild79CacheHtml(plan){
 const x=plan?.mild79;if(!x)return '';
 return `<details class="a21-flow"><summary>v7.9｜マイルド型の逆算探索・再利用監査</summary>
 <p class="muted">探索方式：${esc(x.scope||'未確認')}／逆算索引の新規作成 ${esc(x.uniqueInverseSearches??'未確認')}回／4・5代目の入替えなどで索引を再利用 ${esc(x.cachedInverseSearches??'未確認')}回。</p>
 <p class="muted">祖先情報と因子評価は探索単位で一度だけ読み込みます。再利用対象は候補の一次逆算結果であり、9工程・31枠・親子関係・配合理論の最終検査は配置ごとに再実行します。実速度やゲーム内能力の保証ではありません。</p>
 </details>`;
}
// v8.4: persisted, read-only evidence from the LAST successful pre-save gate.
// Existing v8.3 plans remain readable: no retroactive "passed" verdict.
function mild84GateHtml(plan){
 const x=plan?.mildAcceptance51;
 if(!x||x.version!==84)return '';
 return `<details class="a21-flow"><summary>v8.4｜最終血統・異因名の保存前監査</summary>
 <p class="muted">最終血統の重複なし・位置照合 ${esc(x.checkedPositions??'未確認')}/31枠 ／ 至高の因子種類 ${esc(x.anchorFactorKinds??'未確認')}種類 ／ 異因名3頭の登録IDと異因名 ${x.distinctVariants?'照合済み':'未確認'} ／ 基幹工程 ${esc(x.checkedStages??'未確認')}/9。</p>
 <p class="muted">これは保存時点の構造監査記録です。<b>全兄弟姉妹による阻害条件は公開CSVの父母情報だけでは網羅確認できないため未確認。</b> 保存後の実馬・因子・親子関係の変更には、生産順・実馬の現在の照合状態を優先してください。ゲーム内の至高・完璧成立やSP/ST能力を保証しません。</p>
 </details>`;
}
function mild85ExtraHtml(plan){
 const d=plan?.mild85;if(!d||d.version!==85)return '';
 const from=d.comparison||null;
 return `<details class="a21-flow"><summary>v8.5｜マイルド型・1工程追加の自動判断</summary>
 <p class="muted">採用案：基幹9工程＋準備${esc(d.additionalBirths)}工程。${d.preparedSire?'締め肌父に自家製種牡馬を使用。':'取得済み種牡馬を直接使用（または別の準備）。'}</p>
 <p class="muted">追加1工程の比較：${from?.compared?`独立クロスの因子記録 ${esc(from.baseline?.independentCrossEvidence??'未確認')} → ${esc(from.extra?.independentCrossEvidence??'未確認')}件、クロス因子研究指数 ${esc(from.baseline?.crossFactorEvidence??'未確認')} → ${esc(from.extra?.crossFactorEvidence??'未確認')}。${from.approved?'追加1工程の採用基準を通過。':'追加工程の優位を確認できず。'}`:d.additionalBirths===0?'9工程案を採用しました。追加1工程は十分な改善証拠がある場合だけ認めます。':'同じ締め肌理論の9工程対照候補を、この限定探索では確認できませんでした。'}</p>
 ${d.preparedSire?`<p class="muted">自家製種牡馬を作る際の配合理論：超完璧 ${esc(d.prepTheory?.superPerfect||'未確認')}／完璧 ${esc(d.prepTheory?.perfect||'未確認')}。この結果と、出来上がった種牡馬を締め肌に使う際の配合理論は別判定です。</p>`:''}
 <p class="muted">判定理由：${esc(from?.reason||'既存の候補を選択')}。本人因子・SP/ST・ゲーム内効果は未確認。追加工程を増やしただけでは加点しません。</p>
 </details>`;
}
function mild87GlobalHtml(plan){
 const d=plan?.mild87;if(!d)return '';
 return `<details class="a21-flow"><summary>v8.7｜至高候補・追加1工程の横断比較</summary>
 <p class="muted">検証済みDDS候補（比較範囲内）${esc(d.distinct??'未確認')}件、重複除外 ${esc(d.duplicates??0)}件、追加1工程を同じ理論の9工程案と照合 ${esc(d.oneExtraCompared??0)}件（証拠が改善 ${esc(d.oneExtraApproved??0)}件）。同等の9工程案が見つからない追加1工程候補 ${esc(d.oneExtraWithoutDirect??0)}件。</p>
 ${d.selection159?`<p><b>v${esc(d.selection159.version||159)} 第一候補の記録比較：</b>${d.selection159.version>=162?(d.selection159.promoted?'研究総合評価で別案を採用':'研究総合評価で従来案を採用'):d.selection159.promoted?`非悪化条件を満たす別案を${esc(d.selection159.promotions?.length||0)}回採用`:'全評価項目で非悪化の別案を確認できず、従来順位を維持'}。${esc(d.selection159.policy||'')}</p>`:''}
 <p class="muted">これは同一クリック内の限定的な候補比較であり、候補ゼロや対照不在は「不可能」を意味しません。最終31枠の独立クロス・因子記録・危険度を照合した研究上の順位で、ゲーム内での至高・完璧・超完璧成立や産駒SP/STの保証ではありません。</p>
 </details>`;
}
function mild108CompareHtml(plan){
 const d=plan?.mild87;if(!d||![108,109,111,112].includes(d.version))return '';
 const reps=Array.isArray(d.representatives)?d.representatives:[];
 const lines=reps.map(r=>`<li>比較順位${esc(r.rankPosition)}：${esc(r.closingSire||'未確認')}${r.preparedSireFather?`（仕込み父：${esc(r.preparedSireFather)} × ${esc(r.preparedSireMare||'未確認')}）`:''} ／ ${esc(r.grade)}候補 ／ 追加${esc(r.additionalBirths)}工程 ／ 短${esc(r.short??'?')}・速${esc(r.fast??'?')}・長${esc(r.long??'?')} ／ 因子未収録${esc(r.missing??'?')}枠 ／ 段階指標${esc(r.stageIndex??'?')}（短${esc(r.stageShort??'?')}・速${esc(r.stageFast??'?')}・長${esc(r.stageLong??'?')}段階） ／ 独立クロス根拠${esc(r.independentCrossEvidence??'?')}（候補${esc(r.crossCandidateCount??'?')}・根拠未確認${esc(r.crossUnresolvedCount??'?')}） ／ 短距離リスク指標${esc(r.shortCrossRisk??'?')}</li>`).join('');
 const matrix=d.gradeBirthMatrix||{},rc=d.routeCounts||{};
 const theoryRows=[['superPerfect','超完璧'],['perfect','完璧']].map(([k,label])=>`<tr><th>${label}</th><td>${esc(matrix[k]?.[0]??'未記録')}</td><td>${esc(matrix[k]?.[1]??'未記録')}</td><td>${esc(matrix[k]?.[2]??'未記録')}</td></tr>`).join('');
 const routeNames={direct:'追加なし',sireOnly:'種側だけ＋1',mareOnly:'肌側だけ＋1',both:'種肌それぞれ＋1'};
 const samples=(d.gradeRouteExamples||[]).map(r=>`<li>${esc(r.grade==='superPerfect'?'超完璧':'完璧')}／${esc(routeNames[r.route]||r.route)}／全体${esc(r.rankPosition)}位：${esc(r.sire)}${r.sireFoundationMare?' × '+esc(r.sireFoundationMare):''} ／ 短${esc(r.short??'?')}・速${esc(r.fast??'?')}・長${esc(r.long??'?')}／因子未収録${esc(r.unknown??'?')}枠／独立クロス根拠${esc(r.independentCrossEvidence??'?')}（候補${esc(r.crossCandidateCount??'?')}・未確認${esc(r.crossUnresolvedCount??'?')}）</li>`).join('');
 const comparableNote=(Number(d.twoExtraWithoutOne)||0)>0?`<p class="muted"><b>重要：</b>追加2工程${esc(d.twoExtraWithoutOne)}件は同じ理論の追加1工程対照が見つからず、改善の有無を比較できませんでした。「2工程が弱い」または「成立できない」という意味ではありません。</p>`:'';
 const reasons=(d.extraRejectedReasons||[]).map(x=>`${esc(x.reason)}：${esc(x.count)}件`).join('、');
 return `<details class="a21-flow"><summary>v112｜理論×工程・最終至高の比較（限定探索）</summary>
 <p class="muted">最終31枠・締め肌理論を通過したDDS候補 ${esc(d.distinct||0)}件、締め肌父のグループ ${esc(d.fatherFamilies||0)}種類。超完璧候補 ${esc(d.gradeCounts?.superPerfect??0)}件／完璧候補 ${esc(d.gradeCounts?.perfect??0)}件（ゲーム内未確認）。追加準備 0工程 ${esc(d.birthCounts?.[0]??0)}件・1工程 ${esc(d.birthCounts?.[1]??0)}件・2工程 ${esc(d.birthCounts?.[2]??0)}件。ニトロ段階改善・追加1工程を承認 ${esc(d.oneExtraNitroApproved??0)}件。追加2工程を同理論の1工程案と比較 ${esc(d.twoExtraCompared??0)}件／改善承認 ${esc(d.twoExtraApproved??0)}件（対照なし ${esc(d.twoExtraWithoutOne??0)}件）。</p>
 <p class="muted"><b>配合理論 × 追加準備工程数（完成血統・限定探索）：</b></p>
 <table><thead><tr><th>肌作り理論</th><th>0工程</th><th>1工程</th><th>2工程</th></tr></thead><tbody>${theoryRows}</tbody></table>
 <p class="muted">経路別件数：追加なし ${esc(rc.direct??'未記録')}件・種側だけ＋1 ${esc(rc.sireOnly??'未記録')}件・肌側だけ＋1 ${esc(rc.mareOnly??'未記録')}件・種肌それぞれ＋1 ${esc(rc.both??'未記録')}件。いずれも探索上限内の検査通過件数です。</p>
 ${comparableNote}
 ${samples?`<p class="muted"><b>理論・ルート別の代表例：</b>（各ルートの先頭1件。別候補の優劣の確証ではありません）</p><ol>${samples}</ol>`:''}
 <p class="muted"><b>v114注意：</b>独立クロス根拠は記録データの照合結果です。根拠未確認のクロス候補の因子合計は最終順位の確定加点に使わず、未確認として残します。ゲーム内でクロス効果が確定したことを示しません。</p>
 <p class="muted"><b>比較方針：</b>${esc(d.rankingPolicy||'締め肌理論を優先し、最終至高の研究根拠と工程数を比較。')} ※研究上の相対指標であり、能力予測値ではありません。</p><p class="muted"><b>父馬グループ別の比較上位（最大6種類）：</b> この一覧は採用可能性の研究記録であり、ゲーム内の成立証明ではありません。</p>
 ${lines?`<ol>${lines}</ol>`:'<p class="muted">比較できる別父候補がありません。</p>'}
 <p class="muted">1工程追加が優先されなかった主な理由：${reasons||'比較対象なし、または明確な理由の記録なし'}。</p>
 <p class="muted"><b>注意：</b>探索には上限があります。ここにない馬の配合が不可能とは言えません。因子未収録の枠は0因子とは扱わず、クロス効果・SP/ST・至高成立はゲーム内未確認です。種側・肌側各＋1工程は上限付きで比較し、全組み合わせを網羅した意味ではありません。</p>
 </details>`;
}
// v127: bounded, diversity-aware candidates, NEVER a strength verdict.
function mild127ShortlistHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const d=window.DabimasMildShortlist127?.fromSaved?.(plan);
 if(!d)return '<p class="notice warn">v127候補比較は未実施（モジュール未読込）。</p>';
 const routes=window.DabimasMildShortlist127.routeLabels;
 const deep128=window.DabimasMildRescue128?.fromSaved?.(plan)||null;
 const rescue128Html=deep128?.fresh?`<p class="muted"><b>v128 別父系の追加検査：</b>通常枠 ${esc(deep128.primaryLimit)}件・予備枠で実施 ${esc(deep128.extraInspected)}件／超完璧一次判定の父系 ${esc(deep128.primaryGrade3Families)}→${esc(deep128.completedGrade3Families)}種類。未詳細検査 ${esc(deep128.notReviewed)}件、候補リスト外 ${esc(deep128.outsideShortlist)}件。${esc(deep128.reason)}。全探索ではありません。</p>`:
  '<p class="muted">v128の別父系予備枠による再比較は未実施です（旧保存プラン）。既存順位を再評価済みとは表示しません。</p>';
 const present=Object.entries(routes).map(([k,label])=>`${label} ${d.distribution[k]??'未記録'}件`).join('／');
 const list=d.candidates.map((c,i)=>`<li><b>${esc(c.family)}</b>（探索順位 ${esc(c.rank??'?')}・${esc(routes[c.route]||'経路不明')}・${esc(c.grade)}）`+
  `／短速長の記録済みニトロ段階 ${esc(c.nitroStages?.['短']??'?')}・${esc(c.nitroStages?.['速']??'?')}・${esc(c.nitroStages?.['長']??'?')}`+
  `／因子未収録 ${esc(c.missingFactorSlots??'?')}枠 ／ 追加クロス研究根拠 ${esc(c.additionalCrossResearchEvidence??'未確認')}`+
  `${c.sireFoundationMare?'／仕込み基礎牝 '+esc(c.sireFoundationMare):''}</li>`).join('');
 return `<details class="a21-flow"><summary>v128｜同条件のマイルド型・工程別候補比較（${d.fresh?'v127新探索記録':'旧探索記録・再探索待ち'}）</summary>
 <p>比較対象：${esc(d.eligible??'未確認')}候補。詳細検査 ${esc(d.inspectCount??'?')}件／検査対象内で未実施 ${esc(d.notReviewed??'?')}件／候補リスト外 ${esc(d.outsideShortlist??'?')}件。<b>全探索：${d.fullSearch?'一部条件で範囲内':'未完了'}</b>。</p>
 <p><b>4つの準備構成：</b>${present}。0件は今回の上限内で完成候補を確認できなかった意味であり、不成立を意味しません。</p>
 ${rescue128Html}
 ${!d.canCompareAllRoutes?'<p class="muted">重要：4構成すべてを同条件で比較できていません。未観測の構成を劣るものと判定しません。</p>':''}
 <p><b>父系を分けた最大3例</b>（候補は実生産の許可ではなく検討対象）：</p>
 ${d.goalAlternatives?.length?`<p><b>能力方針別の記録最大候補（参考・生産未承認）</b></p><ul>${d.goalAlternatives.map(c=>`<li>${esc(c.factor)}因子 ${esc(c.recordedCounts?.[c.factor])}個／探索順位 ${esc(c.rank)}／${esc(c.family)}／${esc(routes[c.route])}／因子未収録 ${esc(c.missingFactorSlots)}枠／名牝 ${esc(Object.values(c.choices||{}).join('・'))}</li>`).join('')}</ul><p class="muted">収録位置が異なる場合は能力の優劣は未判定です。</p>`:''}
 ${list?`<ol>${list}</ol>`:'<p class="muted">保存された比較候補がありません。</p>'}
 ${d.needsNewSearch?'<p class="notice warn">この保存プランの順位は旧方式で作成済みです。v126のクロス由来フィルタを含めた新しい自動設計の順位ではありません。新規作成時にv127の比較情報を保存します。</p>':''}
 <p class="muted">${esc(d.caveat)} ゲーム内の至高・有効クロス・SP/STと名牝の入手は未確認です。保存・所持権利数を変更しません。</p></details>`;
}
// v131: final-foal 31-slot research profile; old plans are NOT silently reranked.
function mild131Final31Html(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const api=window.DabimasMildFinal31V131;
 if(!api)return '<p class="notice warn">v131の最終31枠比較モジュールを読み込めませんでした。</p>';
 const saved=api.saved(plan,{crossOrigin:window.DabimasMildCrossOrigin126});
 const fresh=plan.mild131?.version===131?plan.mild131:null;
 if(!saved?.available)return `<details class="a21-flow"><summary>v131｜最終31枠・3方針の根拠比較</summary><p class="muted">最終31枠の再集計は未完了です。${esc(saved?.reason||'保存記録が不足')}。ゲーム内成立は未確認。</p></details>`;
 const base=saved.profile;
 const stages=Object.entries(api.NAMES).map(([goal,label])=>{
  const d=saved.byGoal[goal];
  return `<tr><th>${esc(label)}</th><td>${esc(d.stageIndex)}</td><td>${esc(base.stages['短'])}・${esc(base.stages['速'])}・${esc(base.stages['長'])}</td></tr>`;
 }).join('');
 const kinds={direct:'追加なし',sireOnly:'種側＋1',mareOnly:'肌側＋1',both:'両側＋1'};
 const reportRows=fresh?.available?Object.entries(api.NAMES).map(([goal,label])=>{
  const routes=fresh.byGoal[goal]?.routes||{};
  return `<tr><th>${esc(label)}</th>${Object.keys(kinds).map(k=>{
   const x=routes[k],r=x?.representatives?.[0];
   return `<td>${r?`${esc(r.family)}<small>／${esc(r.grade)}／短速長 ${esc(r.stages['短'])}・${esc(r.stages['速'])}・${esc(r.stages['長'])}<br>未収録${esc(r.missing)}枠／同構成${esc(x.checked)}案</small>`:`未観測（${esc(x?.checked??0)}案）`}</td>`;
  }).join('')}</tr>`;
 }).join(''):'';
 return `<details class="a21-flow"><summary>v131｜最終31枠・SP/ST別の研究比較（ゲーム内未確認）</summary>
 <p class="muted"><b>この保存プランの最終産駒31枠：</b>因子記録済み ${esc(base.recorded)}/31枠・未収録 ${esc(base.missing)}枠。短 ${esc(base.counts['短'])}・速 ${esc(base.counts['速'])}・長 ${esc(base.counts['長'])}（公開記録の数で実測能力ではありません）。</p>
 <table class="detailtbl"><thead><tr><th>方針</th><th>記録ニトロ段階の研究指数</th><th>短・速・長の段階</th></tr></thead><tbody>${stages}</tbody></table>
 <p class="muted">${esc(saved.limitations)}</p>
 ${fresh?.available?`<p><b>新規自動設計時に最終31枠まで確認した同一候補集合：</b>${esc(fresh.checkedFullPedigrees)}案・別父系${esc(fresh.distinctFatherFamilies)}種類（探索上限あり）。以下は<strong>強さの順位ではなく、工程別の確認優先例</strong>です。</p>
 <div style="overflow:auto"><table class="detailtbl"><thead><tr><th>方針</th>${Object.values(kinds).map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${reportRows}</tbody></table></div>
 <p class="muted">同一構成内では因子の記録が多い候補から確認し、同じ収録状況なら研究段階指数を比較します。候補がない構成は「不成立」ではなく「今回の探索で未観測」です。${esc(fresh.limitations)}</p>`:
 '<p class="notice warn">このプランはv131の3方針・最終候補横断比較より前に保存されました。現在の31枠だけ再集計し、旧候補順位は更新していません。新規自動設計で横断比較記録が作られます。</p>'}
 <p class="muted">v126の最終5代クロス候補：${esc(saved.crossNames??'未確認')}種類。追加の独立・有効クロスと至高のゲーム内成立は未確認です。保存済み所持・権利・プランは変更しません。</p></details>`;
}
// v132: A comparable lower-step candidate is required before talking about
// a recorded stage gain. Old saved plans are NOT retrospectively reranked.
function mild132StepEvidenceHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const info=plan?.mild132?.version===132?plan.mild132:null;
 if(!info)return `<details class="a21-flow"><summary>v132｜追加工程の根拠比較（旧保存プラン・再探索待ち）</summary>
 <p class="muted">このプランにはv132の同一候補集合が保存されていません。保存済み31枠のSP/ST再集計はできますが、異なる工程数を同じ条件で比較した記録はありません。新規自動設計で比較記録を作成します（ゲーム内未確認）。</p></details>`;
 if(!info.available)return `<details class="a21-flow"><summary>v132｜追加工程の根拠比較（候補不足）</summary>
 <p class="muted">${esc(info.reason||'最終31枠の比較可能な候補がありません')}。追加工程が不成立という意味ではありません。</p></details>`;
 const n=info.counts||{},r=info.byGoal||{};
 const names={speed:'SP重視',balance:'バランス',stamina:'ST重視'};
 const labels={noComparator:'比較対象なし',recordedStageGain:'段階増加の記録あり',noStageGain:'段階の優位なし',mixedEvidence:'優劣混在'};
 const table=Object.entries(names).map(([g,label])=>{
  const d=r[g]?.stats||{};
  return `<tr><th>${esc(label)}</th>${Object.keys(labels).map(k=>`<td>${esc(d[k]??'?')}</td>`).join('')}</tr>`;
 }).join('');
 const sample=Object.entries(names).map(([g,label])=>{
  const a=r[g]?.examples||[];
  return `<details><summary>${esc(label)}の検討例 ${esc(a.length)}件</summary>`+
   (a.length?`<ul>${a.map(x=>`<li>${esc(x.family)}（${esc(x.route)}・${esc(x.theory)}・未収録${esc(x.missing)}枠）`+
   `：${esc(labels[x.status]||x.status)}／短速長段階 ${esc(x.stages?.['短'])}・${esc(x.stages?.['速'])}・${esc(x.stages?.['長'])}`+
   `${x.baseline?'／比較先 '+esc(x.baseline.family):'／同条件の下位工程対照なし'}`+
   `。これは生産承認ではありません。</li>`).join('')}</ul>`:'<p class="muted">表示できる検討例はありません。</p>')+'</details>';
 }).join('');
 return `<details class="a21-flow"><summary>v132｜追加0・1・2工程の根拠比較（ゲーム内未確認）</summary>
 <p class="muted">最終31枠と至高の指定位置を確認した実所持候補 ${esc(info.checked)}案・父系${esc(info.distinctFamilies)}種類。構成別：追加0 ${esc(n.direct??0)}／種＋1 ${esc(n.sireOnly??0)}／肌＋1 ${esc(n.mareOnly??0)}／両側＋1 ${esc(n.both??0)}。</p>
 <p class="muted"><b>比較条件：</b>至高3頭・肌作り理論・因子未収録の位置が同じものだけ。同じ段階や比較先不在は追加工程の改善根拠ではありません。</p>
 <table class="detailtbl"><thead><tr><th>方針</th>${Object.values(labels).map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${table}</tbody></table>
 ${sample}
 <p class="notice warn">${esc(info.limitations)} 追加クロスの効果は未確認。候補は自動で採用せず、元の保存プラン・所持・権利数を変更しません。</p></details>`;
}
// v134 | Jointly documented FINAL 31 slots only, never stage/ability proof.
function mild134CommonHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const d=plan?.mild134?.version===134?plan.mild134:null;
 if(!d)return `<details class="a21-flow"><summary>v134｜未収録位置の異なる候補の共通根拠（旧保存プラン）</summary><p class="muted">このプランにv134の新探索記録はありません。従来の順位や保存済み31枠を再探索済みとみなしません。</p></details>`;
 if(!d.available)return `<details class="a21-flow"><summary>v134｜共通根拠の比較（候補不足）</summary><p class="muted">${esc(d.reason||'記録不足')}。ゲーム内未確認。</p></details>`;
 const x=d.reviewPriority||null;
 const lines=(d.examples||[]).map(c=>`<li><b>${esc(c.family)}</b>（${esc(c.referenceRoute)}の${esc(c.referenceFamily)}と比較）：`+
  `双方に因子記録のある位置 ${esc(c.sharedSlots)}/31、その他 ${esc(c.unresolvedSlots)}枠は比較対象外。`+
  `共通収録位置の記録差：SP側 ${esc(c.differences?.sp??'?')}／ST側 ${esc(c.differences?.st??'?')}（最終能力差ではありません）。</li>`).join('');
 return `<details class="a21-flow"><summary>v134｜最終31枠・共通収録位置での対照研究（ゲーム内未確認）</summary>
 <p class="muted">最終31枠を検査した実所持候補 ${esc(d.checked)}案。少工程候補なし ${esc(d.noLower)}案／同じ未収録位置で厳密比較 ${esc(d.strictComparable)}案／収録位置違いの参考対照 ${esc(d.partialPairs)}案。</p>
 <p class="muted">位置違いの案のうち共通収録枠を比較できたもの ${esc(d.partialWithShared)}案。共通枠は${d.sharedSlotsRange?`${esc(d.sharedSlotsRange.min)}～${esc(d.sharedSlotsRange.max)}枠（平均${esc(d.sharedSlotsRange.mean)}枠）`:'未記録'}。<b>残りの枠は未知です。</b></p>
 ${lines?`<p><b>観察例（改善・劣位の認定ではありません）</b></p><ul>${lines}</ul>`:''}
 ${x?`<p><b>ゲーム内で最初に照合する参考対象：</b>${esc(x.family)}（${esc(window.DabimasMildCommonEvidence134?.routeLabels?.[x.route]||x.route)}、${esc(x.grade)}、未収録${esc(x.missingFactorSlots)}枠）。${x.prepFirst?`種側の仕込み開始案は ${esc(x.prepFirst.sire)} × ${esc(x.prepFirst.mare)}。`:''}<b>これは強さの順位・生産承認ではありません。</b></p>`:''}
 <p class="notice warn">${esc(d.limitations)} 所持・権利・保存プランを変更しません。</p></details>`;
}
// v133: explain why v132 found no strict lower-step comparison partner.
function mild133DiagnosticsHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const d=plan?.mild133?.version===133?plan.mild133:null;
 if(!d)return `<details class="a21-flow"><summary>v133｜比較不能の理由（旧プラン・再探索待ち）</summary><p class="muted">保存時の候補集合がありません。v132以前の記録から追加工程の優劣を再判定しません。新規の自動設計を行うと原因別の件数を記録します。</p></details>`;
 if(!d.available)return `<details class="a21-flow"><summary>v133｜比較不能の理由（検査資料不足）</summary><p class="muted">${esc(d.reason||'最終31枠の比較資料が不足しています')}。</p></details>`;
 const labels={noLowerObserved:'1段少ない候補が未観測',differentAnchor:'指定3頭が異なる',differentTheory:'肌作り理論が異なる',coverageMismatch:'同じ指定・理論だが未収録位置が違う',strictCompared:'厳密比較できる'};
 const routes={direct:'追加0',sireOnly:'種側＋1',mareOnly:'肌側＋1',both:'両側＋1'};
 const rows=Object.keys(routes).map(k=>`<tr><th>${esc(routes[k])}</th><td>${esc(d.byRoute?.[k]?.candidates??0)}</td>${Object.keys(labels).map(t=>`<td>${esc(d.byRoute?.[k]?.[t]??0)}</td>`).join('')}</tr>`).join('');
 const inv=plan.mild88?.inverse||null;
 const preflight=inv?`<p class="muted"><b>8枠の事前検査（このプランに保存された探索記録）：</b>実所持種牡馬で準備なしの8枠該当 ${esc(inv.ownedEightEligible??'不明')}件／種側を1代準備した8枠該当 ${esc(inv.preparedEightEligible??'不明')}件／8枠の未判定 ${esc(inv.unknownEight??'不明')}件。これは親系統の事前条件で、完成血統の31枠・ゲーム内配合理論の成立件数ではありません。</p>`:'';
 const samples=(d.examples||[]).slice(0,9).map(x=>`<li>${esc(x.family)}（${esc(routes[x.route]||x.route)}）: <b>${esc(labels[x.status]||'未確認')}</b>。${x.nearest?`参考の少工程父 ${esc(x.nearest.family)}／未収録の位置差 ${esc(x.nearest.differentUnknownPositions)}枠。`:'同じ条件の少工程比較先を確認できません。'}<small>未収録${esc(x.missing)}枠・短速長${esc(x.stages?.['短'])}・${esc(x.stages?.['速'])}・${esc(x.stages?.['長'])}（段階）</small></li>`).join('');
 return `<details class="a21-flow"><summary>v133｜追加工程が比較不能になった理由（ゲーム内未確認）</summary>
 <p class="muted">最終31枠・実所持の候補${esc(d.checked)}案のうち、追加あり${esc(d.extraCandidates)}案。厳密に下位工程と比較できた${esc(d.stats?.strictCompared??0)}案／比較保留${esc(d.remainingWithoutStrictComparator)}案。</p>
 <div style="overflow:auto"><table class="detailtbl"><thead><tr><th>構成</th><th>候補</th>${Object.values(labels).map(t=>`<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
 ${preflight}
 <p class="muted"><b>調査の優先事項：</b>${(d.priorities||[]).map(t=>esc(t)).join('／')}</p>
 ${samples?`<details><summary>保留となった配合の例</summary><ul>${samples}</ul></details>`:''}
 <p class="notice warn">${esc(d.limitations)}</p></details>`;
}
function mild88CoverageHtml(plan){
 const d=plan?.mild88;if(!d)return '';
 const a=d.inverse||{};
 return `<details class="a21-flow"><summary>v8.8｜逆算探索の比較範囲と追加工程の監査</summary>
 <p class="muted">公開繁殖牝馬 ${esc(d.publicMares)}頭のうち、自動探索で「名牝」と扱う血統確認済み ${esc(d.eligibleMares)}頭（過去の公開リスト・この端末で格付けした馬）。その他 ${esc(d.unconfirmedMares)}頭のランクは未確認で、勝手に名牝扱いしていません。</p>
 <p class="muted">親系統の逆算候補（上限にかける前） ${esc(a.ranked??'未確認')}案／詳細検査の候補リストに入った ${esc(a.returned??'未確認')}案（実際の検査件数はv8.9欄を参照）。候補リスト内の父馬由来グループ ${esc(a.diverseSireFamilies??'未確認')}、追加1工程の候補 ${esc(a.optionalSireShortlist??0)}案、2工程以上の準備で除外 ${esc(a.excludedOverBudget??0)}案。${a.limitReached?'比較上限に達しました。':'今回の事前候補は比較上限以内です。'}</p>
 <p class="muted">詳細の不採用理由：1代仕込み種牡馬の血統・阻害 ${esc(a.rejectReasons88?.preparedSire31??0)}件、中心種牡馬の直仔牝馬 ${esc(a.rejectReasons88?.directDaughter31??0)}件、締め肌の血統 ${esc(a.rejectReasons88?.closingMare31??0)}件、締め肌理論不一致 ${esc(a.rejectReasons88?.closingTheory??0)}件、仕上げ馬の31枠 ${esc(a.rejectReasons88?.finalFoal31??0)}件、至高指定位置・親子血統 ${esc(a.rejectReasons88?.anchorPositions??0)}件。複数案に同じ原因が重なるため合計は不成立候補数と一致しません。</p>
 <p class="muted">同じ親系統条件の範囲では父馬グループを分散し、少数の同系統レシピだけが上限を埋めないようにしています。<b>この数は最終31枠が成立した件数ではありません。</b>全候補の網羅探索、ゲーム内の至高・超完璧成立、SP/ST予測ではありません。</p>
 </details>`;
}
function mild89CoverageHtml(plan){
 const d=plan?.mild89;if(!d)return '';
 return `<details class="a21-flow"><summary>${d.version===90?'v9.0｜超完璧優先の第2検査枠・網羅性監査':'v8.9｜候補ゼロを再調査する第2検査枠・網羅性監査'}</summary>
 <p class="muted">一次逆算レシピ ${esc(d.precheckRecipes??'未確認')}案、比較候補リスト ${esc(d.offered??'未確認')}案、31枠を実際に詳細検査 ${esc(d.inspected??'未確認')}案（第2枠 ${esc(d.rescueInspected??0)}案）、31枠完成 ${esc(d.completeCandidates??0)}案。検査リスト内で未実施 ${esc(d.notReviewed??0)}案、比較候補リスト外 ${esc(d.outsideShortlist??0)}案。</p>
 <p class="muted">${d.version===90?`追加検査を行う条件：${esc(d.rescueTrigger||'未確認')}。詳細検査済みの完璧候補${esc(d.perfectCandidates??0)}件・超完璧候補${esc(d.superPerfectCandidates??0)}件（公開血統の一次条件、ゲーム内未確認）。` : ''}結果：${esc(d.stopReason||'未確認')}。${d.exhaustive?'この時点の公開データ上の事前レシピは検査範囲内です。':'探索上限・早期終了があるため、候補の不存在は証明していません。'} 9工程と追加1工程の採否は別の横断比較で決定します。</p>
 ${d.fatherFamiliesInspected105!=null?`<p class="muted"><b>v105｜締め肌父の候補分散：</b>詳細検査した父馬系統 ${esc(d.fatherFamiliesInspected105)}種類／31枠完成した父馬系統 ${esc(d.fatherFamiliesCompleted105)}種類／最終比較へ残った父馬系統 ${esc(d.fatherFamiliesFinal105)}種類。完成した別父候補：${esc((d.fatherExamples105||[]).join('、')||'なし')}。この集計は選択した配置の限定探索のみで、別父の完璧・超完璧成立や能力優位を意味しません。</p>`:''}
 ${d.lane153?`<p class="muted"><b>v153｜別構成の比較候補保持：</b>完璧・超完璧の一次判定と仕込み構成別に、従来候補${esc(d.lane153.baseline)}案＋比較代表${esc(d.lane153.added)}案を確保。能力方針別の因子記録候補 ${esc(d.lane153.goalAdded??0)}案も保持。世代別子系統・走中・独立クロス・締め肌・締め種（v160以降）の参考候補 ${esc(d.lane153.qualityAdded??0)}案も保持。追加候補は生産工程の追加指示ではありません。${esc((d.lane153.retained||[]).map(k=>k.replace('8|','超完璧・').replace('7|','完璧・').replace('sireOnly','種側1').replace('mareOnly','肌側1').replace('both','両側2').replace('direct','追加なし')).join('／'))}。限定探索・ゲーム内未確認。</p>`:''}
 <p class="muted">中心種牡馬 ${esc(d.centerId||'未確認')}。${esc(d.caveat||'ゲーム内未確認。')}</p>
 </details>`;
}
function mild107NitroHtml(plan){
 const x=plan?.mildNitro107;if(!x)return '';
 const counts=x.counts||{},stages=x.stages||{};
 const parent=plan?.mildParents160;
 const parentRows=parent?.version===160?['mare','sire'].map(role=>{const e=parent[role];return `<tr><th>${role==='mare'?'締め肌':'締め種'}</th><td>${e?esc(e.knownFactorSlots)+'/31':'未確認'}</td><td>${esc(e?.counts?.短??'未確認')}</td><td>${esc(e?.counts?.速??'未確認')}</td><td>${esc(e?.counts?.長??'未確認')}</td><td>${esc(e?.recordedByDepth155?.total?.走??'未確認')}</td><td>${esc(e?.recordedByDepth155?.total?.中??'未確認')}</td></tr>`;}).join(''):'';
 return `<details class="a21-flow"><summary>v107｜マイルド型・短速長ニトロ段階（研究上の指標）</summary>
 <p class="muted">指定タイプ：${esc(x.goal||'balance')}／短 ${esc(counts['短']??'未確認')}個（段階 ${esc(stages['短']??'未確認')}）・速 ${esc(counts['速']??'未確認')}個（段階 ${esc(stages['速']??'未確認')}）・長 ${esc(counts['長']??'未確認')}個（段階 ${esc(stages['長']??'未確認')}）。研究順位指数 ${esc(x.researchIndex??'未確認')}。</p>
 ${x.recordedByDepth155?`<p class="muted">記録済み走・中因子（能力加点なし）：全31枠 走 ${esc(x.recordedByDepth155.total.走)}／中 ${esc(x.recordedByDepth155.total.中)}、4代目 走 ${esc(x.recordedByDepth155[4].走)}／中 ${esc(x.recordedByDepth155[4].中)}、5代目 走 ${esc(x.recordedByDepth155[5].走)}／中 ${esc(x.recordedByDepth155[5].中)}。未収録は未知。</p>`:''}
 ${parentRows?`<p class="muted"><b>v160｜設計時の締め肌・締め種の記録済み祖先因子</b>（本人因子や実SP/STではありません）</p><table><thead><tr><th>親馬</th><th>記録枠</th><th>短</th><th>速</th><th>長</th><th>走</th><th>中</th></tr></thead><tbody>${parentRows}</tbody></table><p class="muted">設計時の参考記録です。実馬の生産後や血統変更後は現在の血統を確認してください。</p>`:''}
 <p class="muted">因子未収録 ${esc(x.missingFactorSlots??'未確認')}枠。短 4/6/8/9/10、速 4/8/12/16/20、長 3/6/9 の段階を採用しています。<b>プレイヤー研究による仮説であり、公式確定やゲーム内SP/ST・成立を意味しません。</b> 短はSPとSTの両面に関係する可能性があるため、指数をゲーム内能力に換算しません。v136以降の新規探索では、指定3頭・締め肌理論・因子未収録位置が同一の対照だけを追加工程の改善判定に使用します。保存済みの旧研究順位は変更しません。</p>
 </details>`;
}
function mild78EvidenceHtml(plan){
 const x=plan?.mild78;if(!x)return '';
 return `<details class="a21-flow"><summary>v7.8｜最終31枠の因子・独立クロス重視の比較</summary>
 <p class="muted">締め肌の配合理論：${x.grade===8?'超完璧':x.grade===7?'完璧':'未確認'}（公開データ上の一次判定）／追加準備：${esc(x.additionalBirths)}工程。</p>
 <p class="muted">独立クロス候補 ${esc(x.independentCrossCandidates??'未確認')}件（うち因子記録の裏付け ${esc(x.confirmedIndependentCrosses??'未確認')}件）／記録済みのクロス因子研究指数 ${esc(x.knownCrossFactorIndex??'未確認')} ／ 4・5代目の因子記録 ${esc(x.factorRowsRecorded??'未確認')}枠 ／ 子系統 ${esc(x.lineageFamilies??'未確認')}種類。</p>
 ${x.version>=154?`<p class="muted"><b>v154｜最終31枠の比較方針：</b>因子記録 ${esc(x.fullDocumentedFactorSlots??'未確認')}/31枠、効果未確認の独立クロス候補 ${esc(x.unresolvedCrossCandidates??'未確認')}件。同一理論・追加工程の根拠段階では近親リスクと記録根拠のある独立クロスを先に比較。因子未収録位置が異なる場合は記録の充実度を確認優先度にのみ用い、未確認クロス数に加点しません。追加仕込みの改善判定では未確認クロスの増加も確認します。研究用相対評価 ${esc(x.researchScore??'未確認')}。ゲーム内の成立・効果・SP/STは未確認です。</p>`:`<p class="muted">選択順位：超完璧→完璧。同じ理論なら原則工程数を優先し、v8.5の独立クロス・安全性・因子記録の証拠がそろった場合に限り自家製種牡馬1工程を許容。裏付けのない同名クロス候補数だけでは優先しません。研究用相対評価 ${esc(x.researchScore??'未確認')}。ゲーム内の成立・効果・SP/STは未確認です。</p>`}
 </details>`;
}
function mild77TopologyHtml(plan){
 const api=window.DabimasMildCompact77;
 if(!api||plan?.autoDesign21?.mode!=='mild'||!isMaternalDDS67(plan))return '';
 const report=api.enumerate(),bad=report.compactExample;
 const alternatives=report.alternatives.filter(x=>x.g4!=='SSSS'||x.g5!=='SDSSS').slice(0,4);
 return `<details class="a21-flow"><summary>v7.7｜至高の配置経路・9基幹工程の短縮可否（保守的な構造監査）</summary>
 <p class="muted">5代内の種牡馬祖先位置として、3代目4候補 × 4代目8候補 × 5代目16候補＝<b>${report.total}通り</b>を親子の分岐構造から計算しました。PWAの近親回避と異因名の親子矛盾を除外すると、構造上の最低配合回数は <b>${report.minimumBaseline}基幹工程</b>です。</p>
 <p class="muted">9工程未満の骨格${report.belowNineCandidates}通りは全て、既成の異因名種牡馬を直系親子として扱うか、合流時に1代祖先または2×2・2×3・3×2の近親クロスを生じるため安全側の条件で除外されました。<b>この結果はゲーム公式が「8工程は不可能」と証明したものではありません。</b></p>
 <p class="muted">例：DDS（3代）＋SDDS（4代）＋SDSSS（5代）は理論上${bad.births}工程で組めますが、4代目と5代目の異因名種牡馬を途中で合流すると <b>3×2（2×3）の近親クロス</b>になり、本PWAでは採用しません。公開CSVの候補も実際にこの条件で棄却されました。</p>
 <p class="muted">現在のDDS・SSSS・SDSSSは9工程で近親回避の一次条件を満たします。3代目DDSを維持する構造上の候補は${report.sameThirdSafe}通り。ただし名牝・所持種牡馬・因子・締め肌の完璧／超完璧までは個別に検証が必要です。</p>
 ${alternatives.length?`<p class="muted">今後検証する別配置の例：${alternatives.map(x=>esc(`${x.g3}・${x.g4}・${x.g5}`)).join('／')}（<b>まだ生産可能と認定した候補ではありません</b>）。</p>`:''}
 <p class="muted">追加の締め肌父・基礎牝馬の仕込みや、記録済み実馬の再利用は別に計上します。本人因子・SP/ST・ゲーム内の至高成立・近親の公式裁定は未確認です。これは保存済み血統を改変しない読み取り専用監査です。</p></details>`;
}
function mild75ReuseHtml(plan){
 const info=plan?.mild75||{},api=window.DabimasMildPrepReuse75;
 const checks=[info.sireEvidence,info.mareEvidence].filter(Boolean);
 const valid=!!api?.stillValid&&checks.length===info.savedBirths&&checks.every(x=>api.stillValid(state.homebreds,x,window.DabimasReuse50?.signature));
 return `<div class="notice${valid?'':' warn'}"><b>v7.5｜準備馬の実馬再利用：</b>${valid?
  `保存時に新規準備配合を${esc(info.savedBirths)}回削減。現在も父母・性別・31枠${info.sireEvidence?'・種牡馬本人因子':''}の記録が一致しています。`:
  `以前の実馬再利用${esc(info.savedBirths)}件について、現在の記録との一致を確認できません。新規生産回数の短縮は再確認が必要です。`}
  ${info.reusedSireId?`種牡馬：${esc(info.reusedSireId)}。`:''}${info.reusedMareId?`繁殖牝馬：${esc(info.reusedMareId)}。`:''}実馬記録は自動変更しません。ゲーム内の配合理論成立・産駒能力は未確認です。</div>`;
}
function mild76CoreReuseHtml(plan){
 const marks=Object.entries(plan?.chain09?.reused50||{}).filter(([n,m])=>m?.version===76&&m.observedNonzeroFactors>0);
 if(!marks.length)return '';
 const api=window.DabimasCoreReuse76||window.DabimasReuse50;
 const stale=marks.filter(([n,m])=>{
  const h=state.homebreds.find(x=>key(x.id)===key(m.id)),pair=chain09Parents(plan,Number(n));
  return !h||!pair.ready||!api?.verifyLink?.(h,m,{step:Number(n),sex:chain09ExpectedSex(plan,Number(n)),sireId:pair.sireId,mareId:pair.mareId,lineage:pair.sire?.lineage||'',rows:pair.ped?.rows});
 });
 return `<details class="a21-flow"><summary>v7.6｜本人因子確認済みの途中種牡馬再利用（${marks.length}工程）${stale.length?'・要再確認':''}</summary>
 <p class="${stale.length?'notice warn':'muted'}">${stale.length?'実馬記録の変更などで再利用根拠が失われた工程があります。新規生産の削減数は再確認してください。':'各実馬の父母・性別・31枠・本人因子を照合済みです。'} 仮馬や本人因子未確認の牡馬を再利用したことにはしません。</p>
 ${marks.map(([n,m])=>`<p class="muted">工程${esc(n)}：${esc(m.id)} ／ 確認済み本人因子${esc(m.observedNonzeroFactors)}個 ／ ${stale.some(x=>x[0]===n)?'現在の照合不一致':'現在の記録と一致'}</p>`).join('')}
 <p class="muted">これらの本人因子を子孫の血統へ継承して再計算しました。配合理論・至高・能力のゲーム内成立は未確認です。既存の実馬データは変更しません。</p></details>`;
}
function mild69PrepDone(p){return mild69PrepStages(p).filter(x=>x.progress.done===true).length;}
function mild69PrepEditor(p){
 const items=mild69PrepStages(p);if(!items.length)return '';
 return `<div class="notice"><b>追加の準備工程 ${items.length}件</b>：これらを先に生産してから、下の基幹工程1〜9へ進みます。9工程の血統配置はそのまま維持し、準備工程を省略しません。</div>`+
 items.map((x,i)=>`<details class="prod-step" data-m69-kind="${x.kind}"><summary><span><b>準備${i+1}｜${esc(x.label)}</b><small>${esc(x.info.fatherId)} × ${esc(x.info.motherId)} → ${esc(x.foal?.name||x.info.foalId||'仮馬未登録')}</small></span><span class="prod-step-meta">${x.sex} ／ ${x.progress.done?'完了':'未完了'}<span class="prod-step-chevron">詳細</span></span></summary><div class="prod-step-body"><p class="muted">生産順 ${i+1}/${mild69FlowCount(p)} ｜ ${x.target}として使用（登録ID：${esc(x.info.foalId||'未記録')}）。${x.foal?.mode==='real'?'自家製馬の記録は「実馬」です。':'仮馬のため、ゲーム内ではまだ生産済みとは扱いません。'}</p>
 <div class="plan-fields"><label>必要な性別<input class="plan-input" value="${x.sex}" disabled></label><label>工程の状態<select class="plan-input" data-m69-field="done"><option value="false" ${!x.progress.done?'selected':''}>未完了</option><option value="true" ${x.progress.done?'selected':''}>完了（手動記録）</option></select></label>
 <label>最低許容 SP（実測後に設定）<input class="plan-input" data-m69-field="minSP" value="${esc(x.progress.minSP||'')}" placeholder="未設定"></label><label>最低許容 ST（実測後に設定）<input class="plan-input" data-m69-field="minST" value="${esc(x.progress.minST||'')}" placeholder="未設定"></label>
 <label class="wide">ゲーム内の生産・ゲノム結果<input class="plan-input" data-m69-field="result" value="${esc(x.progress.result||'')}" placeholder="未確認（予想値は自動入力しません）"></label><label class="wide">準備メモ<textarea class="plan-textarea" data-m69-field="note">${esc(x.progress.note||'')}</textarea></label></div>
 <p class="muted">工程の完了チェックと、自家製馬を実馬として登録する操作は別です。父母・因子の実測は「自家製馬」画面で確認してください。</p></div></details>`).join('');
}
function renderSavedPlans(){const all=Array.isArray(state.plans)?state.plans:[];const q=normalize($('planSearch')?.value||'').toLowerCase();const sf=$('planStatusFilter')?.value||'all';let arr=[...all].filter(p=>(sf==='all'||p.status===sf)&&(!q||normalize([p.title,p.target,p.note,(p.source?.members||[]).map(m=>m.id).join(' ')].join(' ')).toLowerCase().includes(q)));arr.sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));$('savedPlanCount').textContent=`保存済み${all.length}件 ／ 表示${arr.length}件`;
$('savedPlans').innerHTML=arr.length?arr.map(p=>{const extra=p.hard23?.preparations||p.prep17?.steps||[],preps=mild69PrepStages(p),n=(p.steps||[]).length+extra.length+preps.length,d=(p.steps||[]).filter(s=>s.done).length+extra.filter(s=>s.done).length+mild69PrepDone(p);return`<div class="card"><div class="plan-head"><div><strong>${esc(p.title)}</strong><div class="muted">${esc(p.target||'対象レース未設定')} ／ ${esc(p.status||'構想')}</div></div>${chip(`${d}/${n}工程`)}</div><p class="muted" style="margin:8px 0">${(p.source?.members||[]).map(m=>esc(m.id)).join('、')||'使用馬は未登録'}</p><div class="muted">更新：${esc(dateJP(p.updatedAt))} ／ ${p.source?.validated?'':'至高成立未検証'}</div><div class="plan-actions"><button class="btn small" data-open-plan="${esc(p.id)}">計画を開く・編集</button><button class="btn ghost small" data-duplicate-plan="${esc(p.id)}">複製</button><button class="btn danger small" data-delete-plan="${esc(p.id)}">削除</button></div></div>`}).join(''):'<div class="empty">保存された配合プランはありません。「自動設計」で条件を選び、配合プランを作成してください。</div>';
 mild119RenderPortfolio();
}


// v1.5: Distinguish raw repeated sire ancestors from independent paternal/maternal crosses.
// A shared ancestor nested wholly beneath an already shared, closer ancestor is not counted twice.
// This is a pedigree-based research classification, not a definitive engine for in-game cross effects.
function classifyIndependentCross15(positions){
 const grouped=new Map();
 for(const r of positions||[]){
  const path=String(r.path||''),name=r.name||'';
  if(!name||!path||!['S','D'].includes(path[0]))continue;
  const k=key(name);if(!grouped.has(k))grouped.set(k,{name,paths:[]});
  if(!grouped.get(k).paths.includes(path))grouped.get(k).paths.push(path);
 }
 const repeated=[...grouped.values()].filter(g=>g.paths.length>1);
 const bySide=g=>({s:g.paths.filter(x=>x[0]==='S'),d:g.paths.filter(x=>x[0]==='D')});
 const candidates=[],inherited=[],sameSide=[];
 for(const g of repeated){
  const own=bySide(g);
  if(!own.s.length||!own.d.length){sameSide.push({name:g.name,paths:g.paths});continue;}
  const independentPairs=[],derivedPairs=[];
  for(const a of own.s)for(const b of own.d){
   const parent=repeated.find(y=>{
    if(key(y.name)===key(g.name))return false;
    const ySide=bySide(y);
    return ySide.s.some(path=>a.startsWith(path)&&a.length>path.length)&&
           ySide.d.some(path=>b.startsWith(path)&&b.length>path.length);
   });
   if(parent)derivedPairs.push({paths:[a,b],via:parent.name});
   else independentPairs.push([a,b]);
  }
  if(independentPairs.length)candidates.push({name:g.name,paths:g.paths,pairs:independentPairs,derivedPairs});
  else inherited.push({name:g.name,paths:g.paths,via:[...new Set(derivedPairs.map(x=>x.via))]});
 }
 return {repeated,candidates,inherited,sameSide};
}

// v1.6: Effective cross-factor research calculation. Only KNOWN factor-name variants are summed.
// Same horse+variant is counted once even if its ancestor appears at multiple locations.
// Different variants of the same named horse contribute each variant's own factors once.
// Independent parent-side crossings only; derived ancestor repeats (v1.5) are excluded.
// Missing variant identity MUST remain unresolved (never assume it matches/differs).
function sumNamedVariants16(entries){
 const known=new Map(),unresolved=[],conflicts=[];
 for(const entry of entries||[]){
  const variant=String(entry.variant||'').trim(),horse=String(entry.name||'').trim();
  const valid=Array.isArray(entry.factors)&&entry.factors.length<=3&&entry.factors.every(f=>FACTORS.includes(f));
  if(!valid){unresolved.push({path:entry.path||'',name:horse,variant,factors:[],reason:'因子配列が未収録または不正'});continue;}
  const factors=entry.factors.slice();
  if(!variant||!horse){unresolved.push({path:entry.path||'',name:horse,factors,reason:'因名を特定できません'});continue;}
  const id=key(horse)+'|'+key(variant),ordered=factors.slice().sort();
  if(!factors.length){if(variant.startsWith('実測ID:')){const prev=known.get(id);if(prev?.factors.length){conflicts.push({name:horse,variant,paths:[prev.path,entry.path],reason:'同じ実測馬に因子0個と非0個が混在しています'});prev.conflict=true;}else if(!prev)known.set(id,{name:horse,variant,path:entry.path||'',factors:[],conflict:false});continue;}unresolved.push({path:entry.path||'',name:horse,variant,factors,reason:'因子を特定できません'});continue;}
  if(known.has(id)){
   const other=known.get(id);
   if(JSON.stringify(other.factors.slice().sort())!==JSON.stringify(ordered)){
    conflicts.push({name:horse,variant,paths:[other.path,entry.path],reason:'同じ因名なのに登録因子が一致しません'});
    other.conflict=true;
   }
  }else known.set(id,{name:horse,variant,path:entry.path||'',factors,conflict:false});
 }
 const counts={};const counted=[];
 for(const x of known.values()){
  if(x.conflict)continue;
  counted.push(x);for(const f of x.factors)counts[f]=(counts[f]||0)+1;
 }
 return {counts,counted,unresolved,conflicts,total:Object.values(counts).reduce((a,b)=>a+b,0),types:Object.keys(counts).length};
}
function effectiveCrossFactors16(rows,plan=null){
 const byPath=new Map((rows||[]).map(r=>[r.path,r]));
 const independent=classifyIndependentCross15(rows||[]),crosses=[],frequency={};
 const slotMap=plan?Object.fromEntries(anchorPositions66(plan).map(([path,slot])=>[path,slot])):{SSS:'g3',DSSS:'g4',DDDSS:'g5'};
 for(const cross of independent.candidates){
  // Include only endpoints of INDEPENDENT paternal/maternal path pairs.
  const validPaths=[...new Set(cross.pairs.flat())];
  const entries=validPaths.map(path=>{
   const r=byPath.get(path)||{},baseName=r.name||'';
   let variant=String(r.factorVariant||r.variant||''),factors=Array.isArray(r.factors)?r.factors:[],source=variant?'血統記録':'因名未記載';
   const anchor=slotMap[path],id=anchor&&plan?.routeDraft?.slots?.[anchor];
   if(id){
    const known=routeSnapshotMember(id,plan);
    const wantedName=known?.name||splitName(id).name;
    if(known&&anchorIdentity92(r,known,id).ok&&key(wantedName)===key(baseName)){
     // Only same IDENTIFIED variant is eligible; never stamp the planned variant
     // over an inherited record with another identity or missing evidence.
     variant=known.variant||splitName(id).variant;
     factors=[...(known.factors||[])];source='指定3頭と実血統の因名一致';
    }
   }
   return {path,name:baseName,variant,factors,source};
  });
  const aggregated=sumNamedVariants16(entries);
  for(const [f,n] of Object.entries(aggregated.counts))frequency[f]=(frequency[f]||0)+n;
  crosses.push({name:cross.name,paths:validPaths,pairs:cross.pairs,entries,...aggregated});
 }
 const uncertain=crosses.flatMap(c=>c.unresolved.map(u=>({cross:c.name,...u})));
 const conflicts=crosses.flatMap(c=>c.conflicts.map(u=>({cross:c.name,...u})));
 return {crosses,frequency,total:Object.values(frequency).reduce((a,b)=>a+b,0),types:Object.keys(frequency).length,
  uncertain,conflicts,independentCount:independent.candidates.length,derivedCount:independent.inherited.length,
  complete:uncertain.length===0&&conflicts.length===0};
}
// v143: one calculation shared by the DDS search and the result screen.
function mildExtraCross143(rows,plan,effective=effectiveCrossFactors16(rows,plan)){
 const slots=plan.routeDraft?.slots||{},byPath=new Map(rows.map(r=>[r.path,r]));
 const baseName=key(splitName(slots.g3||'').name);
 const anchors=anchorPositions66(plan).map(([path,slot])=>({path,name:splitName(slots[slot]||'').name,verified:anchorIdentity92(byPath.get(path),routeSnapshotMember(slots[slot],plan),slots[slot]).ok}));
 const origin=window.DabimasMildCrossOrigin126?.filterAdditional?.({rows,anchors,candidates:effective.crosses.filter(c=>key(c.name)!==baseName&&!c.conflicts.length)});
 const pairs=window.DabimasMildCrossPairs138?.restrict?.({rows,anchors,candidates:origin?.filtered||[],aggregate:sumNamedVariants16});
 return {origin,pairs};
}
function renderCrossFactor16(m){
 const result=m.effective16;
 const counts=Object.entries(result.frequency).sort((a,b)=>FACTORS.indexOf(a[0])-FACTORS.indexOf(b[0]));
 const shikouCross=result.crosses.find(x=>key(x.name)===key(m.anchors?.[0]?.seen||''));
 const shikouKinds=shikouCross?Object.keys(shikouCross.counts):[];
 return `<section class="r16-section"><h4>v1.6｜有効クロス因子（判明した因名のみ）</h4>
 <p class="r12-foot">同因名は1組分のみ、異因名はそれぞれ合算。独立クロス候補だけを対象とし、上位クロス由来の重複祖先は除外します。<b>祖先31枠の因子数・ニトロ・SP/ST能力値とは別の集計</b>です。</p>
 <div class="r12-cols"><div class="r12-metric"><strong>${result.total}${result.complete?'':'+'}</strong><span>確認できた有効因子数${result.complete?'':'（下限）'}</span></div>
 <div class="r12-metric"><strong>${shikouKinds.length}${shikouCross?.unresolved.length?'+' : ''}種類</strong><span>指定クロスの因子種類（判明分）</span></div></div>
 <div class="r12-pills">${counts.map(([f,n])=>chip(`${f} ×${n}`)).join('')||'因名確定分なし'}</div>
 ${result.crosses.map(c=>`<details class="r12-details"><summary>${esc(c.name)}：${c.total}因子／${c.types}種類${c.unresolved.length?'・因名要確認':''}</summary><p class="r12-foot">${esc(c.counted.map(v=>`${v.variant}〔${v.factors.join('・')}〕`).join(' + ')||'因名確定分なし')}</p><p class="r12-foot">位置：${esc(c.paths.join(' / '))}${c.unresolved.length?' ／ 未判定 '+esc(c.unresolved.map(x=>x.path).join('・')):''}</p></details>`).join('')}
 ${result.uncertain.length||result.conflicts.length?`<div class="r12-warn">因名未確認 ${result.uncertain.length}枠／因子の矛盾 ${result.conflicts.length}件。全クロスの合計は確定できません。因名不明の祖先を推定で合算しません。</div>`:'<p class="r12-foot">今回検出した独立クロス候補の全参加位置について、因名と因子の組合せを照合できました。ただしゲーム内でのクロス成立・効果は未確認です。</p>'}
 <p class="r12-foot">※クロスによる数え方を整理した研究用集計です。至高の成立やゲーム内の実際の「有効な因子」表示と一致することを保証するものではありません。</p></section>`;
}

// v2.0 — Separate the five-generation FOAL window from the five generations
// of each future parent. Do not extend the official cross score beyond its
// supported five-generation foal window without a game-visible confirmation.
function horseAnc20(row){return {path:kanaPath(row.path),name:row.horse||row.name||'',factors:[...(row.factors||[])],line:row.line||'',factorVariant:row.factorVariant||row.variant||'',parentSystem:row.parentSystem||'',source:row.source||'血統記録'};}
function sirePaths20(){const arr=[];for(let depth=1;depth<=5;depth++){
 for(let i=0;i<2**(depth-1);i++){
  let p='';for(let k=depth-2;k>=0;k--)p+=(i>>k)&1?'D':'S';arr.push(p+'S');
 }}return arr;}
const PED20_PATHS=sirePaths20();
// If an old homebred only has 15 ancestors, reconstruct the full 31 positions
// from its recorded parents without altering previously saved records.
// A public master may identify PART of generation 5 from a known male
// ancestor's own ancestry. Unrecoverable branches remain empty, not guessed.
function parentPedigree20(horse){
 const by=new Map(),conflicts=[];
 const insert=(r,origin)=>{
  const a=horseAnc20(r);if(!a.name||!PED20_PATHS.includes(a.path))return;
  const prior=by.get(a.path);
  if(prior){if(key(prior.name)!==key(a.name))conflicts.push(a.path+'：'+prior.name+'／'+a.name);return;}
  by.set(a.path,{...a,source:origin||a.source});
 };
 for(const a of horse?.ancestry||[])insert(a,'保存済み血統');
 const fatherId=horse?.fatherId,motherId=horse?.motherId;
 if(horse?.isHomebred&&fatherId&&motherId){
  const father=findParentHorse(fatherId),mother=findParentHorse(motherId);
  if(father&&mother&&key(father.id)!==key(horse.id)&&key(mother.id)!==key(horse.id)){
   const ped=getFoalPedigree(father,mother);
   for(const a of ped.rows)if(a.name)insert({path:a.path,horse:a.name,factors:a.factors,line:a.line,factorVariant:a.factorVariant,parentSystem:a.parentSystem||''},'親の記録から再構成');
  }
 }
 // For public horses, extension uses their known ancestors' published bloodlines.
 // Different names/variants that disagree are not combined into invented facts.
 if(!horse?.isHomebred&&by.size){
  const horses=maleRows();const byName=new Map();
  for(const r of horses){const k=key(r.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(r);}
  const base=[...by.values()].filter(x=>x.path.length>=1&&x.path.length<=4);
  for(const a of base){
   const suffix='D'.repeat(4-a.path.length)+'S',dest=a.path+suffix;
   if(by.has(dest))continue;
   const matches=(byName.get(key(a.name))||[]).map(r=>(r.ancestry||[]).find(q=>kanaPath(q.path)===suffix)).filter(q=>q?.horse);
   if(!matches.length||!matches.every(x=>key(x.horse)===key(matches[0].horse)))continue;
   const factorSig=x=>JSON.stringify([...(x.factors||[])].sort());
   const factors=matches.every(x=>factorSig(x)===factorSig(matches[0]))?matches[0].factors||[]:[];
   const variant=matches.every(x=>key(x.factorVariant||'')===key(matches[0].factorVariant||''))?matches[0].factorVariant||'':'';
   const parentValues=matches.map(x=>window.DabimasParentTheory56?.canonical?.(x.parentSystem)||null);
   const parentSystem=parentValues.length&&parentValues.every(x=>x&&x===parentValues[0])?parentValues[0]:'';
   insert({path:dest,horse:matches[0].horse,factors,line:matches[0].line||'',factorVariant:variant,parentSystem},'祖先馬の公開血統をたどって補完');
  }
 }
 const rows=PED20_PATHS.map(path=>by.get(path)||{path,name:'',factors:[],line:'',factorVariant:'',source:'未収録'});
 return {rows,known:rows.filter(x=>x.name).length,outerKnown:rows.filter(x=>x.path.length===5&&x.name).length,conflicts};
}
function gamePedigreeData20(sire,mare,foal){
 const s=parentPedigree20(sire),d=parentPedigree20(mare);
 const main=foal.crossCheck||classifyIndependentCross15(foal.rows);
 const mainPaths=new Set(main.candidates.flatMap(c=>c.pairs.flat()));
 const parentBoth=[{path:'S',name:sire?.name||'',factors:sire?.factors||[],factorVariant:sire?.variant||''}];
 for(const a of s.rows)if(a.name)parentBoth.push({...a,path:'S'+a.path});
 for(const a of d.rows)if(a.name)parentBoth.push({...a,path:'D'+a.path});
 const outerCheck=classifyIndependentCross15(parentBoth);
 const outsidePairs=outerCheck.candidates.flatMap(c=>c.pairs.filter(pair=>pair.some(path=>path.length===6)).map(pair=>({name:c.name,pair})))
  .filter(x=>!main.candidates.some(c=>key(c.name)===key(x.name)&&c.pairs.some(pair=>pair.every(p=>x.pair.includes(p)))));
 const outerPaths=new Set(outsidePairs.flatMap(x=>x.pair));
 return {s,d,main,mainPaths,outerPaths,outsidePairs};
}
// v7.3: Show the fifteen *parent* systems (not child lines) in pedigree tooltips.
// The two-letter names follow the common Dabimas notation: Ns=Nasrullah,
// Na=Native Dancer, Ne=Nearctic. Unknown/conflicted data stays unknown.
const PARENT_CODES73=Object.freeze({'Eclipse':'Ec','Fairway':'Fa','Hampton':'Ha','Herod':'He','Himyar':'Hi','Matchem':'Ma','Nasrullah':'Ns','Native Dancer':'Na','Nearctic':'Ne','Phalaris':'Ph','Royal Charger':'Ro','St.Simon':'St','Swynford':'Sw','Teddy':'Te','Tom Fool':'To'});
function pedigreeParentInfo73(r){
 const api=window.DabimasParentTheory56,name=String(r?.name||r?.horse||'');
 if(!name)return {code:'',label:'未収録',source:'祖先馬名が未収録'};
 if(!api)return {code:'',label:'未確認',source:'親系統判定モジュール未読込'};
 // If the public records disagree on an ancestor's parent system, even a
 // single row's pa: field must not masquerade as a reliable classification.
 if(parentRegistry68?.quarantined?.has(key(name)))return {code:'',label:'未確認',source:'公開CSV内に同名祖先の親系統矛盾あり'};
 const raw=String(r?.parentSystem||'').trim(),direct=raw?api.canonical(raw):null;
 const matched=api.lookup?.(name,parentRegistry68||api.REGISTRY)||null;
 if(raw&&!direct)return {code:'',label:'未確認',source:'登録された親系統名を識別できません'};
 if(direct&&matched?.parent&&direct!==matched.parent)return {code:'',label:'未確認',source:'祖先の親系統の記録が一致しません'};
 const parent=direct||matched?.parent||null;
 if(!parent||!PARENT_CODES73[parent])return {code:'',label:'未確認',source:'親系統pa列・公式限定資料で確認できません'};
 const source=direct?'血統記録の親系統pa列（ゲーム内未確認）':
    '同名祖先の親系統照合（公開CSV／公式限定資料・ゲーム内未確認）';
 return {code:PARENT_CODES73[parent],label:`${PARENT_CODES73[parent]}（${parent}）`,source};
}
function pedigreeNodeLabel73(row,path){
 const r=row||{},parent=pedigreeParentInfo73(r);
 return `${path}｜${r.name||'未収録'}｜因子：${(r.factors||[]).join('・')||'未確認'}｜親系統：${parent.label}｜子系統：${r.line||'未確認'}｜親系統根拠：${parent.source}`;
}
function pedigreePathLabel20(path){return String(path||'').replace(/S/g,'父').replace(/D/g,'母');}
function pedigreeTree20(rows,opts={}){
 const by=new Map(rows.map(x=>[x.path,x]));
 const cols=[];
 for(let depth=1;depth<=5;depth++){
  const cells=PED20_PATHS.filter(path=>path.length===depth).map(path=>{
   const r=by.get(path)||{},globalPath=(opts.prefix||'')+path;
   const cross=opts.mainPaths?.has(globalPath),outer=opts.outerPaths?.has(globalPath)&&!cross;
   const anchor=opts.anchorPaths?.has(globalPath),missing=!r.name;
   const cls=[cross?'p20-cross':'',outer?'p20-outer':'',anchor?'p20-anchor':'',missing?'p20-unknown':''].filter(Boolean).join(' ');
   const factors=(r.factors||[]).map(f=>`<span class="p20-factor p20-f-${esc(f)}">${esc(f)}</span>`).join('');
   const label=pedigreeNodeLabel73(r,globalPath);
   return `<button type="button" class="p20-node ${cls}" style="grid-row:span ${16/(2**(depth-1))}" title="${esc(label)}" aria-label="${esc(label)}" data-p31-info="${esc(label)}"><span class="p20-path">${esc(pedigreePathLabel20(globalPath))}</span><b class="p20-name">${esc(r.name||'未収録')}</b><span class="p20-factors">${factors}</span>${outer?'<small class="p20-out-note">参考</small>':''}</button>`;
  }).join('');
  cols.push(`<div class="p20-gen"><div class="p20-col-title">${depth}代</div><div class="p20-cells">${cells}</div></div>`);
 }
 return `<div class="p20-scroll" role="group" aria-label="画面内に収まる5代血統表"><div class="p20-tree">${cols.join('')}</div></div>`;
}
// Display the complete ancestor label on tapping a compact cell; read-only.
function showPedigreeNode73(node){
 const out=node?.closest('.p20-fold')?.querySelector('.p31-inspector');
 if(out)out.textContent=node.dataset.p31Info||'未収録';
}
document.addEventListener('click',e=>{const node=e.target.closest('.p20-node[data-p31-info]');if(node)showPedigreeNode73(node);});
// Desktop: keep the read-only inspector synchronized with the hovered cell;
// title remains available as the browser's native tooltip. Touch: tap works.
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;
 const node=e.target.closest('.p20-node[data-p31-info]');if(node)showPedigreeNode73(node);
});
function renderGamePedigree20(sire,mare,foal,p=null){
 if(!sire||!mare||!foal?.rows)return '';
 const info=gamePedigreeData20(sire,mare,foal),anchors=new Set(p?.routeDraft?.slots?Object.values(anchorPaths66(p)):[]);
 const rootData=[
  {title:'最終産駒（交配後の5代）',name:'最終産駒',rows:foal.rows,prefix:'',known:foal.known,defaultOpen:true},
  {title:'最終種牡馬（交配前の自身の5代祖先）',name:sire.id||sire.name,rows:info.s.rows,prefix:'S',known:info.s.known},
  {title:'最終肌馬（交配前の自身の5代祖先）',name:mare.id||mare.name,rows:info.d.rows,prefix:'D',known:info.d.known}
 ];
 const folds=rootData.map(item=>`<details class="p20-fold" ${item.defaultOpen?'open':''}><summary>${esc(item.title)}：${esc(item.name)} <small>${item.known}/31枠</small></summary>${pedigreeTree20(item.rows,{prefix:item.prefix,mainPaths:info.mainPaths,outerPaths:info.outerPaths,anchorPaths:anchors})}<p class="p31-inspector" aria-live="polite">祖先にカーソルを合わせるかタップすると、馬名・因子・親系統（Ro・Ne・Nsなど）・子系統をここに表示します。</p></details>`).join('');
 const active=info.main.candidates.map(c=>`${c.name}（${c.pairs.map(x=>x.join('×')).join('／')}）`);
 const outside=info.outsidePairs.map(x=>`${x.name}（${x.pair.join('×')}）`);
 return `<section class="p20-view" aria-label="v2.0ゲーム風5代血統表"><h4>最終血統表｜産駒・種牡馬・肌馬</h4>
 <p class="r12-foot">3つの表は個別に開閉できます。表の中はスクロールせずに全31枠を表示し、馬名・因子・親系統（Ro・Ne・Nsなど）・子系統はカーソルまたはタップで確認できます。赤文字＝独立クロス候補、金枠＝至高指定位置。ゲーム内成立は未確認です。</p>
 <p class="p20-legend"><span class="p20-legend-red">● 独立クロス候補</span><span class="p20-legend-gold">● 至高指定位置</span><span class="p20-legend-orange">● 外側の参考位置</span></p>
 ${folds}
 <div class="p20-notice"><b>産駒5代の独立クロス候補：</b>${esc(active.join('、')||'なし')}<br><b>親の5代側だけに残る参考重複：</b>${esc(outside.join('、')||'検出なし')}。</div>
 <p class="r12-foot">血統表は父系・母系の<b>種牡馬祖先位置31枠</b>をゲーム風に並べた研究用表示です。牝馬の全祖先名を網羅するものではありません。親の最外周（5代目）は公開データの不足で未収録になることがあります。<b>この外周の重複を自動で有効因子やニトロに加点しません。</b> 自家製馬本人に未確認の因子を付与することもありません。</p></section>`;
}

// v0.5: Partial pedigree auditor for 3x4x5 route drafts. A verified full-pedigree or game-rule solver is NOT implied.
function kanaPath(p){return String(p||'').replace(/父/g,'S').replace(/母/g,'D');}
function routeSnapshotMember(id,p){return map.get(key(id))||(p.source?.members||[]).find(x=>key(x.id)===key(id))||null;}
// v92: Match the ACTUAL inherited variant at each chosen 3x4x5 slot.
// Name/factors alone do not identify an 異因名; unknown variants cannot prove a match.
// Research-only identity check; not proof of game breeding theory.
function anchorIdentity92(actual,member,id=''){
 const name=member?.name||splitName(member?.id||id).name;
 const expectedVariant=member?.variant||splitName(member?.id||id).variant;
 const observedVariant=actual?.factorVariant||actual?.variant||'';
 const factorKey=v=>JSON.stringify((Array.isArray(v)?v:[]).map(key).sort());
 const sameName=!!name&&!!actual?.name&&key(actual.name)===key(name);
 const factorEvidence=Array.isArray(member?.factors)&&member.factors.length>0&&Array.isArray(actual?.factors)&&actual.factors.length>0;
 const sameFactors=factorEvidence&&factorKey(actual.factors)===factorKey(member.factors);
 const variantKnown=!!key(expectedVariant)&&!!key(observedVariant);
 const sameVariant=variantKnown&&key(expectedVariant)===key(observedVariant);
 return {ok:!!(sameName&&sameFactors&&sameVariant),sameName,sameFactors,sameVariant,
  variantKnown,expectedVariant,observedVariant,
  reason:!sameName?'馬名不一致':!sameFactors?'因子不一致・未収録':!variantKnown?'異因名未収録':!sameVariant?'異因名不一致':'記録上の一致（ゲーム内未確認）'};
}
function getRouteAudit(p,slots,xId=''){
 const raw=anchorPositions66(p).map(([path,slot])=>[slot,path]);const known=[],issues=[];
 function addFrom(r,path,label){
  known.push({path,id:r.name||splitName(r.id).name,label,source:'種牡馬マスター',factors:(r.factors||[]).filter(Boolean),line:r.lineage||'',depth:path.length});
  for(const a of r.ancestry||[]){const ap=kanaPath(a.path),dest=path+ap;if(dest.length>5||!a.horse)continue;known.push({path:dest,id:a.horse,label:a.horse,source:label+'の公開血統',factors:a.factors||[],line:a.line||'',depth:dest.length});}
  if(!(r.ancestry||[]).length)issues.push(`${label} は詳細血統が未照合`);
 }
 for(const [g,path] of raw){const id=slots[g],r=routeSnapshotMember(id,p);if(!r){issues.push(`${id||g} はマスターで確認できません`);continue;}addFrom(r,path,id);}
 const xr=xId?(map.get(key(xId))||(key(p.routeDraft?.xSireSnapshot?.id)===key(xId)?p.routeDraft.xSireSnapshot:null)):null;
 if(xId){if(!xr)issues.push(`補助種牡馬X「${xId}」の血統が未照合`);else addFrom(xr,'DDS',xId);}
 const uniq={};for(const x of known){if(uniq[x.path]&&key(uniq[x.path].id)!==key(x.id))issues.push(`${x.path} の祖先が矛盾しています`);else uniq[x.path]=x;}
 const positioned=Object.values(uniq).sort((a,b)=>a.depth-b.depth||a.path.localeCompare(b.path));
 const anchors=raw.map(([g])=>routeSnapshotMember(slots[g],p));const types=new Set(anchors.flatMap(r=>r?.factors||[]));
 const names=new Map();for(const x of positioned){const nm=key(x.id);if(!names.has(nm))names.set(nm,[]);names.get(nm).push(x.path);}
 const crossCheck=classifyIndependentCross15(positioned.map(x=>({path:x.path,name:x.id})));
 const extras=crossCheck.candidates.filter(x=>!(anchors.some(a=>key(a?.name||splitName(a?.id||'').name)===key(x.name))));
 const counted=countItems(positioned.flatMap(x=>x.factors));const lines=countItems(positioned.map(x=>x.line));
 const fourth=positioned.filter(x=>x.depth===4),fifth=positioned.filter(x=>x.depth===5);
 const eligible=[];for(let depth=1;depth<=5;depth++){for(let j=0;j<2**(depth-1);j++){
  let path='';for(let k=depth-2;k>=0;k--)path+=((j>>k)&1)?'D':'S';eligible.push(path+'S');}}
 return {known:positioned,types:[...types],factorCounts:counted,lineCounts:lines,issues,extraCrosses:extras,crossCheck,
 known4:fourth,known5:fifth,eligible,knownSires:eligible.filter(q=>!!uniq[q]).length,
 sp4:fourth.filter(x=>BONUS_SPEED.has(canonicalLine(x.line))).length,
 st4:fourth.filter(x=>BONUS_STAMINA.has(canonicalLine(x.line))).length,
 sp5:fifth.filter(x=>BONUS_SPEED.has(canonicalLine(x.line))).length,
 st5:fifth.filter(x=>BONUS_STAMINA.has(canonicalLine(x.line))).length};
}
function factorAuditText(a){return a.factorCounts.map(([f,v])=>`${esc(f)} ${v}`).join(' / ')||'未登録';}
function routePermutationSets(p){const m=p.source?.members||[];if(m.length!==3)return [];const x=m.map(r=>r.id);const out=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++){if(i===j)continue;const k=3-i-j;const slots={g3:x[i],g4:x[j],g5:x[k]};out.push({slots,audit:getRouteAudit(p,slots)});}return out;}
function showSireCoverage(a){
 const by=Object.fromEntries(a.known.map(x=>[x.path,x]));
 let html=`<details class="details"><summary>5代血統の種牡馬31枠を表示（未判明枠の確認）</summary><div class="sire-grid">`;
 for(let d=1;d<=5;d++){const paths=a.eligible.filter(x=>x.length===d);html+=`<div class="sire-col"><div class="sire-heading">${d}代目</div>`;
 for(const q of paths){const r=by[q];html+=`<div class="sire-cell ${r?'known':'unknown'}"><small>${q}</small>${r?esc(r.label):'未確認'}</div>`;}html+='</div>';}
 return html+'</div><p class="muted">31枠は5代血統内の種牡馬位置を表します。未確認は必ずしも空白とは限らず、現時点で公開データと仮ルートから特定できない位置です。</p></details>';
}
function renderRouteAudit(p,slots,xId=''){
 const a=getRouteAudit(p,slots,xId);
 let s=`<div class="card"><h3>v0.6｜仮配置の5代血統チェック</h3><p class="muted">3・4・5代の指定種牡馬と、選択中の補助種牡馬X（母母父：DDS）を血統マスターで追跡します。<b>未指定の繁殖牝馬を含む完成血統や公式BC能力予測ではありません。</b></p>
 <div class="audit-metrics"><div class="metric"><strong>${a.types.length}種類</strong><small>至高候補3頭の因子</small></div><div class="metric"><strong>${a.knownSires}/31</strong><small>判明した5代種牡馬枠</small></div><div class="metric"><strong>${a.extraCrosses.length}件</strong><small>独立した追加クロス候補（要確認）</small></div></div>
 <div class="research"><b>判明した祖先の因子</b><div class="metrics">${a.factorCounts.map(([n,v])=>chip(`${n} ×${v}`)).join('')||'未登録'}</div><p class="muted">位置別の参考集計です。ニトロの確定値や能力加算値を表すものではありません。</p><b>4代目の研究対象系統</b><p>SP系 ${a.sp4}枠 ／ ST系 ${a.st4}枠</p><b>5代目の研究対象系統</b><p>SP系 ${a.sp5}枠 ／ ST系 ${a.st5}枠</p><p class="muted">子系統は位置・重複を記録するための表示です。効果やボーナス値は未確定です。</p></div>`;
 if(xId)s+=`<div class="notice"><b>選択中の補助種牡馬X：</b>${esc(xId)}（完成産駒の母母父 DDS）<br>下の候補一覧で「このXをプレビュー」後、「工程7へ反映して保存」を押すと保存されます。</div>`;
 if(a.extraCrosses.length)s+=`<div class="audit-warn"><b>独立した追加クロス候補（ゲーム内効果は未確認）</b><div class="muted">${a.extraCrosses.map(x=>`${esc(x.name)}（${esc(x.paths.join(' / '))}）`).join('、')}</div></div>`;
 if(a.crossCheck.inherited.length)s+=`<div class="notice"><b>祖先の派生重複（追加クロスに計上しない）</b>：${esc(a.crossCheck.inherited.map(x=>x.name+' ← '+x.via.join('・')).join('、'))}。同じ上位祖先の血統経路が重なった結果です。これはゲームの公式表示を保証するものではありません。</div>`;
 if(a.issues.length)s+=`<div class="audit-warn"><b>確認不足</b><div class="muted">${a.issues.map(esc).join(' ／ ')}</div></div>`;
 s+=showSireCoverage(a);
 s+=`<details class="details"><summary>判明分の血統明細を開く（${a.known.length}枠）</summary><div class="audit-table-wrap"><table><thead><tr><th>位置</th><th>代</th><th>名前</th><th>因子</th><th>子系統</th></tr></thead><tbody>${a.known.map(x=>`<tr><td>${esc(x.path)}</td><td>${x.depth}</td><td>${esc(x.label)}</td><td>${esc((x.factors||[]).join('・')||'—')}</td><td>${esc(x.line||'未確認')}</td></tr>`).join('')}</tbody></table></div></details><p class="muted">S＝父、D＝母です。5代内の繁殖牝馬の詳細、全兄弟姉妹条件、配合の成立判定は別途確認が必要です。</p></div>`;
 const sets=routePermutationSets(p);if(sets.length){s+=`<div class="card"><h3>6通りの祖先配置を比較</h3><p class="muted">補助X ${xId?'を含むプレビュー中':'未指定'}。判明した枠数や追加祖先の比較であり、数の多さだけでは最強と判定できません。</p>${sets.map((x,i)=>{const audit=xId?getRouteAudit(p,x.slots,xId):x.audit;return `<div class="compare-mini"><div><b>${esc(splitName(x.slots.g3).variant)} → ${esc(splitName(x.slots.g4).variant)} → ${esc(splitName(x.slots.g5).variant)}</b><div class="muted">3/4/5代 | 判明${audit.knownSires}/31枠 ／ 4代目 SP系${audit.sp4}・ST系${audit.st4} ／ 重複${audit.extraCrosses.length}</div></div><button class="btn small ghost" data-audit-pick="${i}">この配置を選ぶ</button></div>`;}).join('')}</div>`;}
 const needed=(p.steps||[]).filter(x=>!x.minSP||!x.minST).length;
 s+=`<div class="notice warn"><b>生産前チェック</b>：最低SP/ST未設定の工程 <span id="benchMissingCount">${needed}</span>件。最終牝馬の全血統が不明なため、至高成立・ニトロ・子系統ボーナス・産駒SP/STはまだ確定できません。ゲーム内の配合確認・ウマゲノム解析で検証してください。</div>`;
 return s;
}
function lineageInterest(line,goal){const k=canonicalLine(line);const sp=BONUS_SPEED.has(k),st=BONUS_STAMINA.has(k);return goal==='speed'?sp?3:0:goal==='stamina'?st?3:0:(sp?2:0)+(st?2:0);}
function xCandidates(p,slots,scope,query){
 const chosenBase=new Set((p.source?.members||[]).map(r=>key(r.name||splitName(r.id).name)));
 const base=getRouteAudit(p,slots);const baseKeys=new Set(base.known.map(x=>x.path));
 const q=normalize(query).toLowerCase();
 const rows=maleRows().filter(r=>r.ancestry?.length&&!chosenBase.has(key(r.name))&&(scope==='all'||isOwned(r))&&(!q||normalize(r.id+' '+r.lineage+' '+r.factors.join('')).toLowerCase().includes(q)));
 const ranked=rows.map(r=>{
  const audit=getRouteAudit(p,slots,r.id),added=audit.known.filter(x=>!baseKeys.has(x.path));
  const p4=added.filter(x=>x.depth===4),p5=added.filter(x=>x.depth===5);
  const sp=[...p4,...p5].filter(x=>BONUS_SPEED.has(canonicalLine(x.line))).length;
  const st=[...p4,...p5].filter(x=>BONUS_STAMINA.has(canonicalLine(x.line))).length;
  const duplicates=Math.max(0,audit.extraCrosses.length-base.extraCrosses.length);
  // Sorting is only for useful pedigree coverage, not a prediction of in-game ability.
  const lineScore=p.goal==='speed'?sp*2+st:p.goal==='stamina'?st*2+sp:sp+st;
  const rank=added.length*4+lineScore*3+Math.min(3,r.factors.length)-duplicates*5;
  return {r,added:added.length,sp,st,duplicates,rank};
 });
 ranked.sort((a,b)=>b.rank-a.rank||Number(isOwned(b.r))-Number(isOwned(a.r))||a.r.id.localeCompare(b.r.id,'ja'));
 return ranked;
}
function renderXList(p,slots,scope,query,selected){
 const results=xCandidates(p,slots,scope,query),visible=results.slice(0,16);
 return `<p class="x-candidate-count">${results.length}頭が対象 ／ 上位${visible.length}件表示。並び順は<b>確認できる祖先枠数と研究対象系統</b>に基づく暫定順位です。</p>
 ${visible.map(x=>`<div class="x-candidate ${key(selected)===key(x.r.id)?'selected':''}"><div><strong>${esc(x.r.id)}</strong><div class="x-slot-summary">${(x.r.factors||[]).map(v=>chip(v)).join('')}${isOwned(x.r)?chip('所持','owned'):chip('未所持')}</div><div class="muted">${esc(x.r.lineage||'系統未登録')} ／ 確認枠 +${x.added} ／ SP研究系統+${x.sp}・ST研究系統+${x.st}${x.duplicates?' ／ 追加同名祖先'+x.duplicates+'件':''}</div></div><button class="btn small ${key(selected)===key(x.r.id)?'':'ghost'}" data-x-pick="${esc(x.r.id)}">${key(selected)===key(x.r.id)?'選択中':'プレビュー'}</button></div>`).join('')||'<div class="empty">該当する補助種牡馬がありません。範囲や検索条件を変更してください。</div>'}`;
}
function renderSupportCandidates(p,scope,query,selected){
 const isDraft=!!p.routeDraft&&p.steps?.length>=7;
 return `<div class="card"><h3>v0.6｜工程7の補助種牡馬Xを探す</h3><p class="muted">工程7は「X × C2牝 → C3牝」。ここに入れるXは完成産駒の<b>母母父（DDS）</b>に当たります。公開CSVで確認できる血統を比べて、所持馬から候補を探します。繁殖牝馬P1などの自動選定はまだできません。</p>
 <div class="x-pick-controls"><select id="xScope"><option value="owned" ${scope==='owned'?'selected':''}>所持馬だけ</option><option value="all" ${scope==='all'?'selected':''}>全マスター</option></select><input id="xSearch" value="${esc(query)}" placeholder="馬名・因名・子系統・因子で検索" aria-label="補助種牡馬を検索"></div>
 <div id="xCandidateResults"></div>
 <div class="x-preview"><b>選択中のX：</b> ${selected?esc(selected):'未選択'}<p class="muted">選ぶだけなら試算です。保存すると選択した馬名と血統スナップショットを計画に残します。</p>
 <button class="btn" id="xApply" ${selected&&isDraft?'':'disabled'}>工程7へ反映して保存</button> ${!isDraft?'<p class="muted">先に「9工程の仮ルートを別プランとして生成」してから反映できます。</p>':''}<p class="muted" id="xSaveStatus"></p></div>
 </div>`;
}
function applyXtoPlan(p,xId){
 const r=map.get(key(xId));if(!r)return {ok:false,message:'選択したXの公開マスター情報を見つけられません。公開CSVを再読込してください。'};
 if(!p.routeDraft||p.steps?.length<7)return {ok:false,message:'まず9工程の仮ルートを作成してください。'};
 const previous=p.routeDraft.xSire||'';let updated=false;
 const step=p.steps[6];
 if(step&&step.cross?.includes('C2牝')&&step.cross?.includes('C3牝')&&(
    step.cross.includes('種牡馬X（未指定）')||(previous&&step.cross.startsWith(previous+' ×')))){
   step.cross=`${r.id} × C2牝 → C3牝`;updated=true;
 }
 p.routeDraft.xSire=r.id;
 p.routeDraft.xSireSnapshot={id:r.id,name:r.name,variant:r.variant,lineage:r.lineage,factors:r.factors,ancestry:r.ancestry};
 touchPlan(p);
 return {ok:true,message:updated?`保存しました。工程7を「${r.id} × C2牝 → C3牝」に更新しました。`:`Xをプランに保存しました。ただし工程7は手動編集されているため、工程文は上書きしていません。`};
}
function setupRouteAuditPanel(el,p){
 let scope='owned',query='',selected=p.routeDraft?.xSire||'';
 const pane=el.querySelector('#routeAuditor');
 const currentSlots=()=>({g3:el.querySelector('#routeGen3').value,g4:el.querySelector('#routeGen4').value,g5:el.querySelector('#routeGen5').value});
 const renderList=()=>{const results=pane.querySelector('#xCandidateResults');if(!results)return;results.innerHTML=renderXList(p,currentSlots(),scope,query,selected);results.querySelectorAll('[data-x-pick]').forEach(btn=>btn.onclick=()=>{selected=btn.dataset.xPick;render();});};
 const render=()=>{if(!pane)return;const slots=currentSlots();pane.innerHTML=renderRouteAudit(p,slots,selected)+renderSupportCandidates(p,scope,query,selected);
  pane.querySelector('#xScope').onchange=e=>{scope=e.target.value;renderList();};
  pane.querySelector('#xSearch').oninput=e=>{query=e.target.value;renderList();};
  pane.querySelector('#xApply').onclick=()=>{const result=applyXtoPlan(p,selected);const status=pane.querySelector('#xSaveStatus');status.textContent=result.message;if(result.ok){status.style.color='#236147';const stage7=el.querySelector('[data-step-index="6"] [data-step-field="cross"]');if(stage7&&p.steps?.[6])stage7.value=p.steps[6].cross||'';}};
  pane.querySelectorAll('[data-audit-pick]').forEach(btn=>btn.onclick=()=>{const sets=routePermutationSets(p),d=sets[Number(btn.dataset.auditPick)];if(!d)return;for(const g of ['g3','g4','g5'])el.querySelector('#routeGen'+g.slice(1)).value=d.slots[g];render();});
  renderList();
 };
 for(const x of ['routeGen3','routeGen4','routeGen5'])el.querySelector('#'+x).addEventListener('change',render);render();
}
// Route draft: mathematically consistent ANCESTOR PATHS, not a verified breeding recipe
function routeMemberOptions(members,chosen){return members.map(m=>`<option value="${esc(m.id)}" ${m.id===chosen?'selected':''}>${esc(m.id)}</option>`).join('');}
function defaultRouteSlots(members){const by=v=>members.find(m=>m.variant===v)?.id;return {g3:by('翔燕')||members[0]?.id||'',g4:by('央獅')||members[1]?.id||'',g5:by('煌魂')||members[2]?.id||''};}
function renderRoutePanel(p){const m=p.source?.members||[];if(m.length<3)return '';
if(isMaternal66(p))return `<div class="card"><h3>${isMaternalDDS67(p)?'v6.7｜DDS締め肌逆算':'v6.6｜母側3代目ルート'}</h3><p>指定位置は母側DSS／父側SSSS・SDSSS。位置を変更するとすべての親子工程の再構築が必要です。現在の保存プランは旧式の3×4×5配置へ自動変換しません。</p></div>`;
const draft=p.routeDraft?.slots||defaultRouteSlots(m);
return `<div class="card"><h3>3×4×5 祖先配置から仮ルートを作る</h3><p class="muted">因名違いの3頭を3・4・5代へ配置します。「仮ルートを別プランとして生成」を押すと元の保存プランは残したまま、9工程の新しい計画を作ります。</p><div class="route-grid"><label>3代目（父系 SSS）<select id="routeGen3">${routeMemberOptions(m,draft.g3)}</select></label><label>4代目（母系 DSSS）<select id="routeGen4">${routeMemberOptions(m,draft.g4)}</select></label><label>5代目（母系 DDDSS）<select id="routeGen5">${routeMemberOptions(m,draft.g5)}</select></label></div><div class="research"><b>配置の読み方：</b> Sは父、Dは母。たとえば SSS は「父の父の父」、DSSS は「母の父の父の父」、DDDSS は「母の母の母の父の父」です。交配できる血統の形だけを示した仮設計で、空き枠の親系統、血統重複、近親や特殊配合理論は未判定です。</div>${p.routeDraft?`<div class="notice warn">この計画には仮ルートが含まれています。原案は保存されています。</div>`:''}<button class="btn" id="generateRoute">9工程の仮ルートを別プランとして生成</button><div id="routeAuditor"></div></div>`;
}
function makeStep(title,cross,sex,note){return {uid:uid(),title,cross,sex,minSP:'',minST:'',result:'',note,done:false};}
function buildDraftSteps(slots){const A=slots.g3,B=slots.g4,C=slots.g5;return [
makeStep('① 父系・A1牡の生産',`${A} × 繁殖牝馬P1（未指定） → A1牡`, '牡','Aを最終産駒の3代目・父系 SSS に置くための1代目。SP/STはこの段階では自動指定しない。'),
makeStep('② 最終種牡馬A2の生産',`A1牡 × 繁殖牝馬P2（未指定） → 最終用A2牡`,'牡','最終産駒の SSS にAが位置する想定。未指定牝馬の血統で重複が発生しないか要確認。'),
makeStep('③ 母父ライン・B1牡の生産',`${B} × 繁殖牝馬Q1（未指定） → B1牡`,'牡','Bを最終産駒の4代目 DSSS に置くための1代目。'),
makeStep('④ 母父ライン・B2牡の生産',`B1牡 × 繁殖牝馬Q2（未指定） → B2牡`,'牡','B2は最終繁殖牝馬の父候補。'),
makeStep('⑤ 母母ライン・C1牡の生産',`${C} × 繁殖牝馬R1（未指定） → C1牡`,'牡','Cを最終産駒の5代目 DDDSS に置くための1代目。'),
makeStep('⑥ 母母ライン・C2牝の生産',`C1牡 × 繁殖牝馬R2（未指定） → C2牝`,'牝','C2に父系SSとしてCが入る。'),
makeStep('⑦ 母母ライン・C3牝の生産',`種牡馬X（未指定） × C2牝 → C3牝`,'牝','C3の母方DSSにCが入る。Xの血統と能力を要選定。'),
makeStep('⑧ 最終繁殖牝馬Mの生産',`B2牡 × C3牝 → 最終用M牝`,'牝','Mは父方SSSにB、母方DDSSにCが入る想定。能力厳選ラインはゲノム解析等で設定。'),
makeStep('⑨ 至高を狙う最終配合',`A2牡 × M牝 → 公式BC向け最終産駒`,'不問','Aが3代、Bが4代、Cが5代となる仮設計。ゲーム内で配合理論が成立することを必ず確認。SP/STの数値予測は未計算。')
];}
function createDraftRoute(p,slots){const all=[slots.g3,slots.g4,slots.g5];if(new Set(all).size!==3){alert('3代・4代・5代には、異なる因名の3頭を選んでください。');return;}
const members=p.source?.members||[],chosen=all.map(id=>members.find(m=>m.id===id));if(chosen.some(x=>!x)){alert('選択候補に登録されていない種牡馬が含まれます。');return;}
const n=new Set(chosen.flatMap(m=>m.factors||[]));if(n.size<6){alert('選んだ3頭では因子が6種類に満たないため、この3頭だけの至高候補ルートは生成できません。');return;}
const copy=JSON.parse(JSON.stringify(p));copy.id=uid();copy.title=p.title.replace('（仮ルート）','')+'（仮ルート）';copy.createdAt=nowISO();copy.updatedAt=copy.createdAt;copy.status='構想';copy.routeDraft={slots,paths:{g3:'SSS',g4:'DSSS',g5:'DDDSS'},validated:false};copy.steps=buildDraftSteps(slots);copy.note=(p.note?p.note+'\n':'')+'【v0.4による仮ルート】至高成立、他祖先の被り、実際のニトロ・子系統、SP/STは未検証。各工程の親馬P1等は未指定。';state.plans.unshift(copy);persist();renderSavedPlans();showPlanEditor(copy.id);}

function showPlanEditor(id){const p=getPlan(id);if(!p)return;openPlanId=id;const members=p.source?.members||[];const el=$('planEditor');el.classList.remove('hidden');$('savedPlans').classList.add('hidden');el.innerHTML=`<div class="card"><div class="plan-head"><h3 style="margin:0">配合プランの編集</h3><button class="btn grey small" id="closePlanEditor">一覧へ戻る</button></div><p class="muted">入力を変更すると端末に自動保存します。新しい検索をしても、この計画はそのまま残ります。</p>
<div class="plan-fields"><label class="wide"><span class="plan-label">計画名</span><input class="plan-input" data-plan-field="title" value="${esc(p.title)}" maxlength="160"></label><label class="wide"><span class="plan-label">目標レース・距離</span><input class="plan-input" data-plan-field="target" value="${esc(p.target||'')}" maxlength="160"></label><label><span class="plan-label">育成方針</span><select class="plan-input" data-plan-field="goal">${Object.entries(GOAL_LABELS).map(([k,v])=>`<option value="${k}" ${p.goal===k?'selected':''}>${v}</option>`).join('')}</select></label><label><span class="plan-label">進捗</span><select class="plan-input" data-plan-field="status">${PLAN_STATUSES.map(s=>`<option ${p.status===s?'selected':''}>${s}</option>`).join('')}</select></label></div><details class="prod-optional"><summary>計画メモ・保存した種牡馬の因子（必要なときだけ表示）</summary><div class="card"><label class="field"><span class="plan-label">計画メモ</span><textarea class="plan-textarea" data-plan-field="note">${esc(p.note||'')}</textarea></label>
<h4 style="margin:18px 0 6px">種牡馬・因子</h4><div class="muted">${esc(p.source?.basis||'手動登録')} ／ ${p.source?.validated?'成立確認済':'因子の一次候補。至高の成立未確認'}</div><div class="metrics">${(p.source?.factors||[]).map(f=>chip(f)).join('')}</div>${members.length?members.map(m=>`<div class="slot"><strong>${esc(m.id)}</strong><span>${(m.factors||[]).map(f=>chip(f)).join('')} 権利数（保存時）${esc(m.rightsAtSave??'-')}</span></div>`).join(''):'<p class="muted">候補から保存すると種牡馬と因子が記録されます。</p>'}</div></details>
${mild30Html(p)}<div class="research167">${reuse44Html(p)}
${p.externalReview48?`<div class="btnrow"><button class="btn grey small" type="button" data-external-review="${esc(p.id)}">種・肌・産駒 血統照合TXTを出力</button></div>`:''}
${p.hard23?`<details class="prod-optional"><summary>本気型の事前仕込み工程（${p.hard23.preparations?.length||0}工程）</summary>${renderHard23Panel(p)}</details>`:''}
</div>${p.chain09?.outputs?.[9]?`<details class="prod-optional normal167-pedigree"><summary>5代血統表（実測因子反映）</summary>${v28LivePanel(p)}</details>`:''}
<div id="homePlanInline">${renderLinkedHomebreds(p)}</div>
<h3 class="heading">生産フローの確認・進捗記録（合計${mild69FlowCount(p)}工程${mild69PrepStages(p).length?`：準備${mild69PrepStages(p).length}＋基幹${(p.steps||[]).length}`:""}）</h3>
<p class="muted">工程を開くと、配合内容・必要な性別・希望因子・実測結果・SP/STの採用ラインを編集できます。生産前チェックに未確認が残る間は仮プランです。</p>
${production165Html(p)}${production169Html(p)}<div class="research167">${mild135FirstCheckHtml(p)}${mild137FactorHtml(p)}${mild152FactorAuditHtml(p)}${mild115HandoffHtml(p)}${mild116FlowHtml(p)}${mild117RealismHtml(p)}${mild118RealdataHtml(p)}${mild123EvidenceHtml(p)}${mild124LiveHtml(p)}${mild125DecisionHtml(p)}${mild104Html(p)}${mild98StageHtml(p)}${mild97ReadinessHtml(p)}${mild81ExecutionHtml(p)}${mild82GameLogHtml(p)}${mild80ProductionDemand(p)}${mild72ScheduleHtml(p)}${mild76CoreReuseHtml(p)}${mild79CacheHtml(p)}${mild84GateHtml(p)}${mild85ExtraHtml(p)}${mild131Final31Html(p)}${mild132StepEvidenceHtml(p)}${mild133DiagnosticsHtml(p)}${mild134CommonHtml(p)}${mild127ShortlistHtml(p)}${mild87GlobalHtml(p)}${mild108CompareHtml(p)}${mild94ReleaseHtml(p)}${mild95SiblingHtml(p)}${mild96VariantHtml(p)}${mild93AuditHtml(p)}${mild88CoverageHtml(p)}${mild89CoverageHtml(p)}${mild107NitroHtml(p)}${mild78EvidenceHtml(p)}${mild77TopologyHtml(p)}
</div><div id="planStepEditor">${mild69PrepEditor(p)}${(p.steps||[]).map((s,i)=>renderPlanStep(s,i,(p.steps||[]).length,p)).join('')}</div>

<details class="prod-optional normal167-log"><summary>ゲームで生産後：ゲノム・成立確認</summary><div id="productionGuide13"></div></details>
<p class="muted" id="planSaveStatus">最終保存：${esc(dateJP(p.updatedAt))}</p>`;
setupProduction169(el,p);el.querySelector('#closePlanEditor').onclick=closeEditor;if(el.querySelector('#routeAuditor'))setupRouteAuditPanel(el,p);setupPairEditor(el,p);setupChainPlanner09(el,p);setupOptimizer10(el,p);setupPrep17(el,p);setupProductionGuide13(el,p);setupMild82GameLog(el,p);const link=el.querySelector('#linkHomebred');if(link)link.onclick=()=>{switchTab('homebreds');$('homePlan').value=p.id;refreshHomeSteps();};const gen=el.querySelector('#generateRoute');if(gen)gen.onclick=()=>createDraftRoute(p,{g3:el.querySelector('#routeGen3').value,g4:el.querySelector('#routeGen4').value,g5:el.querySelector('#routeGen5').value});
if(el.querySelector('#addPlanStep'))el.querySelector('#addPlanStep').onclick=()=>{p.steps.push({uid:uid(),title:`工程${p.steps.length+1}`,cross:'',sex:'',minSP:'',minST:'',result:'',note:'',done:false});touchPlan(p);showPlanEditor(p.id);};
if(el.querySelector('#savePlanNow'))el.querySelector('#savePlanNow').onclick=()=>{touchPlan(p);alert('配合プランを保存しました。');};
const m135=el.querySelector('[data-m135-download]');if(m135)m135.onclick=()=>{
 const r=mild135Report(p),api=window.DabimasMildFirstCheck135;
 if(!r?.available||!api?.toText){alert('照合表を作成できません。現在の保存プランを再確認してください。');return;}
 const blob=new Blob([api.toText(r,p.title)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='dabimas_v135_ゲーム内確認シート.txt';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
};
el.scrollIntoView({behavior:'instant',block:'start'});
}

// v2.8 -- live, READ-ONLY rebuilding of a plan from parental dependencies.
// Stored ancestral snapshots are left untouched. If a parent, reference or
// original ancestor name disagrees, fail closed instead of inventing ancestry.
function v28PlanPedigree(p){
 if(!p?.chain09?.outputs?.[9]||!p?.routeDraft?.slots)return {error:'このプランには最終9工程の連結記録がありません。9工程の仮馬を連結してから確認してください。'};
 const end=chain09Output(p,9);
 if(!end.horse)return {error:'最終工程の親子関係を確認できません：'+(end.reason||'仮馬未登録')};
 const all=new Map(state.homebreds.map(h=>[key(h.id),h]));
 const cache=new Map(),active=new Set(),issues=[],confirmed=new Set(),unverified=new Set();
 const resolve=(id,level=0)=>{
  const k=key(id);if(cache.has(k))return cache.get(k);
  if(level>40||active.has(k)){issues.push('循環した親子参照：'+id);return null;}
  const rec=all.get(k);
  if(!rec){const raw=map.get(k);if(!raw)issues.push('親馬が未登録：'+id);return raw||null;}
  if(!['male','female'].includes(rec.sex)||!rec.fatherId||!rec.motherId){issues.push('親子情報が不十分：'+id);return null;}
  active.add(k);
  const father=resolve(rec.fatherId,level+1),mother=resolve(rec.motherId,level+1);
  active.delete(k);
  if(!father||!mother||horseSex(father)!=='male'||horseSex(mother)!=='female'){issues.push('父母を特定できません：'+id);return null;}
  const pedigree=getFoalPedigree(father,mother);
  if(pedigree.conflicts.length){issues.push('祖先が衝突：'+id);return null;}
  const by=new Map(pedigree.rows.map(x=>[x.path,x]));
  // v2.4's optimization drafts used internal names such as
  // "通常工程1の仮馬", "仕込み2-1", "補助種牡馬X1". Saving renamed those same
  // linked IDs to v24... names. Accept ONLY an alias which can be verified
  // against the SAME plan's recorded output ID; never accept arbitrary names.
  const expectedAlias=(oldName)=>{
   let id='';const core=oldName.match(/^通常工程(\d+)の仮馬$/);
   if(core)id=p.chain09?.outputs?.[core[1]]||'';
   const graft=oldName.match(/^仕込み(\d+)-(\d+)$/);
   if(graft){const target=Number(graft[1]),ordinal=Number(graft[2]);
    id=(p.hard23?.preparations||[]).filter(x=>Number(x.targetStep)===target&&x.label!=='補助X')[ordinal-1]?.foal||'';}
   const x=oldName.match(/^補助種牡馬X(\d+)$/);
   if(x)id=(p.hard23?.preparations||[]).filter(x=>x.label==='補助X')[Number(x[1])-1]?.foal||'';
   const link=all.get(key(id));return link&&link.planId===p.id?link.name:'';
  };
  const changed=(rec.ancestry||[]).find(a=>{
   const r=by.get(kanaPath(a.path));return a.horse&&r?.name&&key(a.horse)!==key(r.name)&&key(expectedAlias(a.horse))!==key(r.name);
  });
  if(changed){issues.push('保存血統と親子記録の祖先名が不一致：'+id+'／'+changed.path+'（保存：'+changed.horse+' ／再構築：'+(by.get(kanaPath(changed.path))?.name||'不明')+'）');return null;}
  const verified=rec.sex==='male'&&rec.mode==='real'&&rec.factorsVerified===true&&
    Array.isArray(rec.factors)&&rec.factors.length<=3&&rec.factors.every(f=>FACTORS.includes(f));
  if(rec.sex==='male'){
   if(verified)confirmed.add(k);else unverified.add(k);
  }
  const horse={id:rec.id,name:rec.name,variant:'',sex:rec.sex,mode:rec.mode,
   factorsVerified:verified,factors:verified?[...rec.factors]:[],
   isHomebred:true,lineage:rec.lineage||'',lineageAssumed:!!rec.lineageAssumed,
   fatherId:rec.fatherId,motherId:rec.motherId,
   ancestry:pedigree.rows.filter(a=>a.name).map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
  cache.set(k,horse);return horse;
 };
 // Check every core stage against its original parental link, even if the final
 // tree is otherwise reconstructable from an edited homebred record.
 for(let n=1;n<=9;n++){
  const output=chain09Output(p,n);
  if(!output.horse){issues.push(`工程${n}：${output.reason||'連結なし'}`);break;}
 }
 if(issues.length)return {error:issues[0],issues};
 const sire=resolve(end.horse.fatherId),mare=resolve(end.horse.motherId);
 if(!sire||!mare||issues.length)return {error:issues[0]||'最終の父母が未確認です',issues};
 const ped=getFoalPedigree(sire,mare);
 if(ped.conflicts.length)return {error:'最終血統内に祖先矛盾があります',issues:ped.conflicts};
 // If requested 3x4x5 anchors drifted, do not display a cross score as if the
 // original theory assumption were still satisfied.
 const check=anchorPositions66(p).map(([path,slot])=>{
  const r=ped.rows.find(x=>x.path===path),original=routeSnapshotMember(p.routeDraft.slots[slot],p);
  const ok=anchorIdentity92(r,original,p.routeDraft.slots[slot]).ok;
  return {path,ok};
 });
 const cross=effectiveCrossFactors16(ped.rows,p);
 const observedRows=ped.rows.filter(x=>String(x.factorVariant||'').startsWith('実測ID:'));
 const measuredById=new Set(observedRows.map(x=>key(x.factorVariant.slice('実測ID:'.length))));
 const missingVisible=ped.rows.filter(x=>x.name&&x.source&&all.has(key(x.source))&&
   !(all.get(key(x.source)).mode==='real'&&all.get(key(x.source)).factorsVerified)).length;
 return {sire,mare,ped,cross,observedRows,measuredById,confirmed:[...confirmed],
  unverified:[...unverified],missingVisible,anchors:check,issues};
}
function v28LivePanel(p){
 if(!p?.chain09?.outputs?.[9])return '';
 const a=v28PlanPedigree(p);
 if(a.error)return `<div class="card v28-live"><h3>実測因子を反映した最終血統（v2.8）</h3><div class="notice warn">${esc(a.error)}。元の保存プランは変更していません。</div></div>`;
 const sums=Object.entries(a.cross.frequency).map(([f,n])=>chip(`${f} ×${n}`)).join('')||'因名確定分なし';
 const missing=a.unverified.map(k=>state.homebreds.find(x=>key(x.id)===k)?.name||k);
 const mismatch=a.anchors.filter(x=>!x.ok);
 const confirmedNames=[...a.measuredById].map(k=>state.homebreds.find(x=>key(x.id)===k)?.name||k);
 const observed=a.observedRows.map(x=>`${x.path}：${x.name}〔${x.factors.join('・')||'0個'}〕`);
 return `<div class="card v28-live" id="v28LivePanel"><h3>生産後｜本人因子を反映した最終血統</h3>
 <p class="muted">ゲーム内で「実際に生産」として記録した本人因子だけを親子関係から再計算します。<b>元の仮馬・プラン・最適化結果は書き換えません。</b> 実測因子とゲーム内配合理論の成立確認は別です。</p>
 <div class="a21-metrics"><div><b>${a.ped.known}/31</b><small>再構築できた祖先枠</small></div><div><b>${a.observedRows.length}</b><small>実測因子を反映した位置</small></div><div><b>${a.cross.independentCount}</b><small>独立クロス候補</small></div><div><b>${a.cross.total}${a.cross.complete?'':'+'}</b><small>再集計したクロス因子（研究用）</small></div></div>
 <p class="muted">最終血統に登場する実測登録済み自家製牡馬：${a.measuredById.size}頭（${esc(confirmedNames.join('、')||'まだなし')}）。実測が未確認の自家製牡馬：${a.unverified.length}頭（最終5代より外側の馬も含みます）。</p>
 ${missing.length?`<details class="a21-flow"><summary>本人因子の未確認馬（${missing.length}頭）</summary><p>${esc(missing.join('、'))}</p></details>`:''}
 ${mismatch.length?`<div class="notice warn">指定した至高3×4×5の祖先が${esc(mismatch.map(x=>x.path).join('・'))}で一致しません。クロス候補の数字は研究用です。配合開始前に親子・因名を確認してください。</div>`:'<p class="muted">至高用3×4×5の指定祖先は保存ルートと一致。ゲーム内の成立は未確認です。</p>'}
 <p><b>再計算したクロス因子の内訳（研究参考）：</b>${sums}</p>
 <p class="muted">実測因子の反映位置：${esc(observed.slice(0,6).join(" ／ ")||"まだありません")}${observed.length>6?` ほか${observed.length-6}枠`:""}</p>
 <p class="muted">${a.cross.uncertain.length?`因名未確認 ${a.cross.uncertain.length}枠。`:''}${a.cross.conflicts.length?`因子矛盾 ${a.cross.conflicts.length}件。`:''}本人因子の未入力・未確定によって後から変化します。ニトロ、SP/ST、公式BCでの効果の確定値ではありません。</p>
 <details class="a21-flow"><summary>実測因子が入った祖先位置（${observed.length}枠）</summary><p>${esc(observed.join(' ／ ')||'まだありません')}</p></details>
 ${renderGamePedigree20(a.sire,a.mare,a.ped,p)}
 </div>`;
}

function renderPlanStep(s,i,len,p){return`<details class="prod-step" data-step-index="${i}"><summary><span><b>工程${i+1}｜${esc(s.title||'作業工程')}</b><small>${esc(s.cross||'配合内容未入力')}</small></span><span class="prod-step-meta">${esc(s.sex||'性別未設定')} ／ ${s.done?'完了':'未完了'}<span class="prod-step-chevron">詳細</span></span></summary><div class="prod-step-body"><div class="plan-head"><h4>工程${i+1}の編集</h4><div class="btnrow"><button class="btn grey small" data-move-step="up" ${i===0?'disabled':''}>↑</button><button class="btn grey small" data-move-step="down" ${i===len-1?'disabled':''}>↓</button><button class="btn danger small" data-remove-step="1">削除</button></div></div><div class="plan-fields">
<label class="wide"><span class="plan-label">工程名</span><input class="plan-input" data-step-field="title" value="${esc(s.title||'')}" maxlength="120"></label><label class="wide"><span class="plan-label">使用種牡馬・繁殖牝馬／作業内容</span><textarea class="plan-textarea" data-step-field="cross">${esc(s.cross||'')}</textarea></label>
<label><span class="plan-label">必要な性別</span><select class="plan-input" data-step-field="sex">${['','牡','牝','不問'].map(x=>`<option value="${x}" ${s.sex===x?'selected':''}>${x||'未設定'}</option>`).join('')}</select></label><label><span class="plan-label">工程の状態</span><select class="plan-input" data-step-field="done"><option value="false" ${!s.done?'selected':''}>未完了</option><option value="true" ${s.done?'selected':''}>完了</option></select></label>
${v27MaleCore(i+1,p)&&s.sex==='牡'?`<label class="wide">希望する本人因子（仮目標・保証なし）<input class="plan-input" data-step-field="wantedFactors" value="${esc(v27Wanted(p,s))}" placeholder="例：速・長"></label><div class="wide">${v27FactorHint(p,v27Wanted(p,s),p.chain09?.outputs?.[i+1])}</div>`:''}
<label><span class="plan-label">最低許容 SP（数値またはランク）</span><input class="plan-input" data-step-field="minSP" placeholder="未設定" value="${esc(s.minSP||'')}" maxlength="30"></label><label><span class="plan-label">最低許容 ST（数値またはランク）</span><input class="plan-input" data-step-field="minST" placeholder="未設定" value="${esc(s.minST||'')}" maxlength="30"></label>
<label class="wide"><span class="plan-label">実測・馬体解析結果</span><input class="plan-input" data-step-field="result" value="${esc(s.result||'')}" placeholder="例：SP B／ST C、採用" maxlength="250"></label><label class="wide"><span class="plan-label">工程メモ</span><textarea class="plan-textarea" data-step-field="note">${esc(s.note||'')}</textarea></label></div></div></details>`;}
function touchPlan(p){p.updatedAt=nowISO();const ok=persist();renderSavedPlans();const status=$('planSaveStatus');if(status)status.textContent=ok?'保存済み：'+dateJP(p.updatedAt):'保存に失敗しました。データ管理からバックアップを確認してください。';}
function closeEditor(){openPlanId=null;$('planEditor').classList.add('hidden');$('planEditor').innerHTML='';$('savedPlans').classList.remove('hidden');renderSavedPlans();}
$('candidates')?.addEventListener('click',e=>{const btn=e.target.closest('[data-save-candidate]');if(!btn)return;const c=getCandidates()[Number(btn.dataset.saveCandidate)];if(!c)return;const p=newPlan(c);state.plans.unshift(p);persist();switchTab('library');showPlanEditor(p.id);});
if($('createPlan'))$('createPlan').onclick=()=>{const p=newPlan();state.plans.unshift(p);persist();renderSavedPlans();showPlanEditor(p.id);};
$('planSearch').oninput=renderSavedPlans;$('planStatusFilter').onchange=renderSavedPlans;
$('mild119Portfolio')?.addEventListener('change',e=>{if(e.target?.id==='mild119Race')mild119RenderPortfolio();});
$('mild119Portfolio')?.addEventListener('click',e=>{const b=e.target.closest('[data-mild119-open]');if(b)showPlanEditor(b.dataset.mild119Open);});
$('savedPlans').addEventListener('click',e=>{const open=e.target.closest('[data-open-plan]'),dup=e.target.closest('[data-duplicate-plan]'),del=e.target.closest('[data-delete-plan]');if(open){showPlanEditor(open.dataset.openPlan);return;}if(dup){const p=getPlan(dup.dataset.duplicatePlan);if(!p)return;const c=JSON.parse(JSON.stringify(p));c.id=uid();c.title+='（コピー）';c.createdAt=nowISO();c.updatedAt=c.createdAt;state.plans.unshift(c);persist();renderSavedPlans();return;}if(del){const p=getPlan(del.dataset.deletePlan);if(!p)return;if(!confirm('「'+p.title+'」を削除しますか？ この操作は元に戻せません。'))return;state.plans=state.plans.filter(x=>x.id!==p.id);persist();renderSavedPlans();}});
$('planEditor').addEventListener('input',e=>{const p=getPlan(openPlanId);if(!p)return;const v=e.target;const mf=v.dataset.m69Field;
 if(mf&&p.mild67){const kind=v.closest('[data-m69-kind]')?.dataset.m69Kind;
  if(['sire','mare'].includes(kind)&&['done','minSP','minST','result','note'].includes(mf)){
   p.mild67.prepProgress=p.mild67.prepProgress||{};
   const rec=p.mild67.prepProgress[kind]||(p.mild67.prepProgress[kind]={});
   rec[mf]=mf==='done'?v.value==='true':v.value;
   touchPlan(p);return;
  }
 }
 const f=v.dataset.planField;if(f){p[f]=v.value;touchPlan(p);return;}const sf=v.dataset.stepField;if(sf){const i=Number(v.closest('[data-step-index]')?.dataset.stepIndex);if(p.steps[i]){p.steps[i][sf]=sf==='done'?v.value==='true':v.value;touchPlan(p);const missing=$('benchMissingCount');if(missing)missing.textContent=String(p.steps.filter(x=>!x.minSP||!x.minST).length);}}const hf=v.dataset.h23Field;if(hf&&p.hard23){const i=Number(v.closest('[data-h23-index]')?.dataset.h23Index),r=p.hard23.preparations[i];if(r){r[hf]=hf==='done'?v.value==='true':v.value;touchPlan(p);}}});
$('planEditor').addEventListener('change',e=>{if(e.target.matches('select[data-plan-field],select[data-step-field],select[data-h23-field],select[data-m69-field]'))e.target.dispatchEvent(new Event('input',{bubbles:true}));});
$('planEditor').addEventListener('click',e=>{const p=getPlan(openPlanId);if(!p)return;const step=e.target.closest('[data-step-index]'),i=Number(step?.dataset.stepIndex),mv=e.target.closest('[data-move-step]'),rm=e.target.closest('[data-remove-step]');if(!Number.isInteger(i)||!p.steps[i])return;if(rm){if(!confirm('この工程を削除しますか？'))return;p.steps.splice(i,1);touchPlan(p);showPlanEditor(p.id);}else if(mv){const k=i+(mv.dataset.moveStep==='up'?-1:1);if(k<0||k>=p.steps.length)return;[p.steps[i],p.steps[k]]=[p.steps[k],p.steps[i]];touchPlan(p);showPlanEditor(p.id);}});
if($('exportPlans'))$('exportPlans').onclick=()=>dl('dabimas_saved_plans_v13.json',{version:13,plans:state.plans,homebreds:state.homebreds});


// v0.7: Broodmare search and verified-by-source, direct sire x broodmare 5-generation display.
// 'Favorites' means research candidates, NOT verified owned mares.
let mareLimit=35;
function renderMares(){const panel=$('mareList');if(!panel)return;
 const q=key($('mareQuery').value),filter=$('mareFilter').value;
 const gradeFilter=$('mareRankFilter12')?.value||'all';
 let rows=mareRows().filter(r=>(filter!=='saved'||state.mareFavorites[key(r.id)])&&(gradeFilter==='all'||(gradeFilter==='meihin'&&mareRank12(r).value==='名牝')||(gradeFilter==='unknown'&&mareRank12(r).value==='未確認'))&&(!q||key(r.id+' '+r.lineage).includes(q)));
 rows.sort((a,b)=>Number(!!state.mareFavorites[key(b.id)])-Number(!!state.mareFavorites[key(a.id)])||a.id.localeCompare(b.id,'ja'));
 $('mareCount').textContent=`繁殖牝馬：${rows.length}頭中 ${Math.min(mareLimit,rows.length)}頭表示（距離欄なしの公開データ）`;
 panel.innerHTML=rows.slice(0,mareLimit).map(r=>`<div class="mare-list-item"><div><strong>${esc(r.id)}</strong> ${state.mareFavorites[key(r.id)]?chip('研究候補に登録','owned'):''} ${r.sourceUnlisted120?chip('最新CSV未掲載','warn'):''} ${chip(mareRank12(r).value,mareRank12(r).value==='名牝'?'owned':'')}<div class="muted">${esc(r.lineage||'子系統未登録')} ／ 祖先 ${r.ancestry?.length||0}枠</div></div><div class="mare-actions"><label class="mare-grade-label">ランク<select data-mare-grade12="${esc(r.id)}" title="ゲーム内で確認したランクを登録">
 <option value="" ${!state.mareGrades[key(r.id)]?'selected':''}>${esc(mareRank12(r).source==='過去の公開リスト'?'名牝（参考）':'未確認（自動）')}</option>
 ${RANK12_CHOICES.map(grade=>`<option value="${esc(grade)}" ${state.mareGrades[key(r.id)]===grade?'selected':''}>${esc(grade)}</option>`).join('')}</select></label><button class="btn small ghost" data-mare-detail="${esc(r.id)}">血統</button><button class="btn small ${state.mareFavorites[key(r.id)]?'grey':'ghost'}" data-mare-fav="${esc(r.id)}">${state.mareFavorites[key(r.id)]?'候補から外す':'候補に追加'}</button></div></div>`).join('')||'<div class="empty">該当する繁殖牝馬はありません。公開CSVの取り込みを確認してください。</div>';
 $('mareMore').disabled=rows.length<=mareLimit;
}
function mareDetail(id){const r=map.get(key(id));if(!r||horseSex(r)!=='female')return;
 $('marePreview').innerHTML=`<h3>${esc(r.id)}</h3><p class="muted">${esc(r.lineage||'子系統不明')} ／ 公開祖先 ${r.ancestry?.length||0}/15枠。繁殖牝馬の所持状況は確認していません。 ランク：${esc(mareRank12(r).value)}（${esc(mareRank12(r).source)}）。</p><div class="audit-table-wrap"><table><thead><tr><th>位置</th><th>祖先馬</th><th>因子</th><th>子系統</th></tr></thead><tbody>${(r.ancestry||[]).map(a=>`<tr><td>${esc(a.path)}</td><td>${esc(a.horse)}</td><td>${esc((a.factors||[]).join('・')||'—')}</td><td>${esc(a.line||'未登録')}</td></tr>`).join('')}</tbody></table></div><p class="muted">この血統を配合計算に使うには、「保存プラン」の直接配合チェックで牝馬名を選択してください。</p>`;
 $('marePreview').scrollIntoView({block:'nearest'});
}
function getPairParents(p){const x=p.pairCheck||{}; const sire=(x.sireId&&findParentHorse(x.sireId))||(x.sireSnapshot?.id?x.sireSnapshot:null);const mare=(x.mareId&&findParentHorse(x.mareId))||(x.mareSnapshot?.id?x.mareSnapshot:null);return {sire,mare};}
function getFoalPedigree(sire,mare){
 const ancestor64=window.DabimasDirectAncestor64?.inspect(sire,mare)||{blocked:false,unknown:true,paths:[]};
 const close65=window.DabimasCloseCross65?.inspect(sire,mare)||{blocked:false,unknown:true,hits:[]};
 // 1 sire root + 15 male ancestors of each selected parent -> all 31 possible sire positions.
 const at=new Map(),conflicts=[];
 if(ancestor64.blocked)conflicts.push(`直接祖先種付け禁止：${sire.name||sire.id} は母側の祖先（${ancestor64.paths.join('・')}）に存在`);
 if(close65.blocked)conflicts.push(`近親交配回避：2×2・2×3・3×2の共通祖先（${close65.hits.map(h=>h.name+' '+h.degree).join('・')}）`);
 function add(path,name,factors=[],line='',source='',factorVariant='',parentSystem=''){
  if(!path||path.length>5||!name)return;
  if(at.has(path)&&key(at.get(path).name)!==key(name)){conflicts.push(`${path}: ${at.get(path).name} と ${name}`);return;}
  at.set(path,{path,name,factors:Array.isArray(factors)?factors.slice():['未確認形式'],line:line||'',source,factorVariant:factorVariant||'',parentSystem:parentSystem||''});
 }
 if(sire){add('S',sire.name||splitName(sire.id).name,sire.factors,sire.lineage,sire.id,sire.isHomebred?(sire.mode==='real'&&sire.factorsVerified?'実測ID:'+sire.id:''):sire.variant||splitName(sire.id).variant,sire.parentSystem||sire.ancestry?.find(a=>kanaPath(a.path)==='S')?.parentSystem||'');for(const a of sire.ancestry||[])add('S'+kanaPath(a.path),a.horse,a.factors,a.line,sire.id,a.factorVariant||a.variant||'',a.parentSystem||'');}
 if(mare){for(const a of mare.ancestry||[])add('D'+kanaPath(a.path),a.horse,a.factors,a.line,mare.id,a.factorVariant||a.variant||'',a.parentSystem||'');}
 const all=[];for(let d=1;d<=5;d++){const n=2**(d-1);for(let j=0;j<n;j++){let p='';for(let k=d-2;k>=0;k--)p+=j>>k&1?'D':'S';all.push(p+'S');}}
 const rows=all.map(path=>at.get(path)||{path,name:'',factors:[],line:''}),known=rows.filter(x=>x.name);
 const transmission=window.DabimasResearchTransmission39?.verify({rows},sire,mare)||null;
 const byName=new Map();for(const a of known){const k=key(a.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(a);}
 const repeats=[...byName.values()].filter(x=>x.length>1).map(x=>({name:x[0].name,paths:x.map(a=>a.path)}));
 const triple=[...byName.values()].filter(x=>[3,4,5].every(d=>x.some(a=>a.path.length===d))).map(x=>x[0].name);
 const factorCounts=countItems(known.flatMap(x=>window.DabimasMildFactorIntegrity152?.factorRecord(x)||[]));const lineCounts=countItems(known.map(x=>x.line));
 return {rows,known:known.length,repeats,triple,factorCounts,lineCounts,conflicts,transmission,directAncestor:ancestor64,closeCross65:close65,
  crossCheck:classifyIndependentCross15(rows)};
}
function renderPairReport(sire,mare){const a=getFoalPedigree(sire,mare);
 return `<div class="pair-coverage"><div class="stat"><b>${a.known}/31</b><small>種牡馬位置の判明数</small></div><div class="stat"><b>${a.repeats.length}</b><small>名前の重複（未判定含む）</small></div><div class="stat"><b>${a.triple.length}</b><small>3・4・5代に同名祖先</small></div></div>
 <div class="notice ${a.known<31?'warn':''}">${a.known<31?'一部の祖先が未判明です。':'祖先31枠の名前が確認できました。'} ${a.triple.length?`同名の3×4×5候補：${a.triple.map(esc).join('・')}。ただし因名6種類・兄弟姉妹条件・至高成立は未検証です。`:'同名祖先の3×4×5が、この選択ペアの判明分には見つかっていません。'} <b>能力値・勝率を計算したものではありません。</b></div>
 <b>判明分の因子（祖先位置別）</b><div class="metrics">${a.factorCounts.map(([k,v])=>chip(`${k} ×${v}`)).join('')||'未登録'}</div>
 <b>子系統（確認できた数）</b><div class="metrics">${a.lineCounts.slice(0,30).map(([k,v])=>chip(`${k} ×${v}`)).join('')||'未登録'}</div>
 <div class="notice"><b>独立した父母間クロス候補：</b>${esc(a.crossCheck.candidates.map(x=>x.name).join('、')||'未検出')}（${a.crossCheck.candidates.length}種類）<br><b>同じクロスに由来する祖先の派生重複：</b>${esc(a.crossCheck.inherited.map(x=>x.name+'［'+x.via.join('・')+'由来］').join('、')||'なし')}。後者は独立クロスとして二重に加点しません。ゲーム内のクロス表示は別途確認が必要です。</div>
 ${a.repeats.length?`<details class="details"><summary>血統上の同名祖先の重複位置（${a.repeats.length}種類、クロス確定数ではありません）</summary>${a.repeats.map(x=>`<div class="pair-list-row"><b>${esc(x.name)}</b><span>${esc(x.paths.join(' / '))}</span></div>`).join('')}</details>`:''}
 ${a.conflicts.length?`<div class="notice warn">血統の矛盾：${a.conflicts.map(esc).join('、')}</div>`:''}
 ${a.transmission?`<div class="notice ${a.transmission.conflicts.length?'warn':''}"><b>v3.9 親子血統継承：</b>${esc(a.transmission.status)}。照合${a.transmission.compared}枠・矛盾${a.transmission.conflicts.length}件・未収録${a.transmission.unresolved.length}枠。${a.transmission.conflicts.map(x=>esc(x.path+'（'+x.field+'）')).join('、')}。血統上の一致は至高成立を保証しません。</div>`:''}
 ${renderGamePedigree20(sire,mare,a)}
 <details class="details"><summary>産駒の5代血統31枠を表示</summary><div class="audit-table-wrap"><table><thead><tr><th>位置</th><th>代</th><th>祖先馬</th><th>因子</th><th>子系統</th></tr></thead><tbody>${a.rows.map(x=>`<tr><td>${x.path}</td><td>${x.path.length}</td><td>${esc(x.name||'未確認')}</td><td>${esc((x.factors||[]).join('・')||'—')}</td><td>${esc(x.line||'—')}</td></tr>`).join('')}</tbody></table></div></details>
 <p class="muted">これは選択した公開種牡馬と繁殖牝馬の<strong>直接配合</strong>の検査です。仮ルートの最終自家製種牡馬・繁殖牝馬の代替ではありません。また因子の数はそのままニトロやSP/ST補正にはなりません。</p>`;
}
function renderPairEditor(p){const x=p.pairCheck||{}, saved=x.sireId&&x.mareId;
 const sireRows=[...maleRows().filter(r=>r.ancestry?.length),...getHomeParents('male')],mRows=[...mareRows().filter(r=>r.ancestry?.length),...getHomeParents('female')];
 return `<div class="card"><h3>v0.7｜繁殖牝馬と種牡馬の直接配合チェック</h3><p class="muted">種牡馬＋繁殖牝馬の公開血統を結合し、産駒の5代血統31枠を照合。<b>これは現在の9工程とは別の検証メモ</b>としてプランに保存できます。</p>
 <div class="pair-input-row"><label>父（種牡馬・因名）<input class="plan-input" id="pairSire" list="pairSireList" value="${esc(x.sireId||'')}" placeholder="例：ディープインパクト-央獅-" autocomplete="off"></label><label>母（繁殖牝馬）<input class="plan-input" id="pairMare" list="pairMareList" value="${esc(x.mareId||'')}" placeholder="繁殖牝馬名を入力" autocomplete="off"></label></div>
 <datalist id="pairSireList">${sireRows.map(r=>`<option value="${esc(r.id)}"></option>`).join('')}</datalist><datalist id="pairMareList">${mRows.map(r=>`<option value="${esc(r.id)}"></option>`).join('')}</datalist>
 <div class="btnrow"><button class="btn small ghost" id="pairPreview">5代血統を照合</button><button class="btn small" id="pairSave">この組み合わせをプランに保存</button>${saved?'<button class="btn small grey" id="pairClear">検証ペアを解除</button>':''}</div>
 <p class="muted" id="pairStatus">${saved?`保存済み：${esc(x.sireId)} × ${esc(x.mareId)}`:'保存済みの検証ペアはありません。'}</p>
 <div id="pairReport"></div></div>`;
}
function setupPairEditor(el,p){let report=el.querySelector('#pairMateEditor');if(!report)return;
 report.innerHTML=renderPairEditor(p);
 const resolve=()=>{const sid=report.querySelector('#pairSire').value.trim(),mid=report.querySelector('#pairMare').value.trim();const sire=findParentHorse(sid)||(p.pairCheck?.sireSnapshot?.id===sid?p.pairCheck.sireSnapshot:null),mare=findParentHorse(mid)||(p.pairCheck?.mareSnapshot?.id===mid?p.pairCheck.mareSnapshot:null);
 if(!sire||horseSex(sire)!=='male')return {error:'父に、公開マスターに登録された種牡馬を指定してください。'};
 if(!mare||horseSex(mare)!=='female')return {error:'母に、公開マスターに登録された繁殖牝馬を指定してください。'};
 if(!sire.ancestry?.length||!mare.ancestry?.length)return {error:'父か母の血統が未収録です。公開CSVを読み込んでください。'};
 return {sire,mare};};
 const preview=()=>{const pair=resolve();if(pair.error){report.querySelector('#pairStatus').textContent=pair.error;return null;}report.querySelector('#pairReport').innerHTML=renderPairReport(pair.sire,pair.mare);report.querySelector('#pairStatus').textContent='直接配合の確認結果です（まだ保存していません）。';return pair;};
 report.querySelector('#pairPreview').onclick=preview;
 report.querySelector('#pairSave').onclick=()=>{const pair=resolve();if(pair.error){report.querySelector('#pairStatus').textContent=pair.error;return;}p.pairCheck={sireId:pair.sire.id,mareId:pair.mare.id,sireSnapshot:{...pair.sire},mareSnapshot:{...pair.mare},updatedAt:nowISO()};touchPlan(p);report.querySelector('#pairReport').innerHTML=renderPairReport(pair.sire,pair.mare);report.querySelector('#pairStatus').textContent=`保存しました：${pair.sire.id} × ${pair.mare.id}。検索を変えても残ります。`;};
 const clear=report.querySelector('#pairClear');if(clear)clear.onclick=()=>{if(!confirm('保存している直接配合チェックの組み合わせを解除しますか？（工程は消えません）'))return;delete p.pairCheck;touchPlan(p);report.innerHTML=renderPairEditor(p);setupPairEditor(el,p);};
 if(p.pairCheck){const pair=getPairParents(p);if(pair.sire&&pair.mare)report.querySelector('#pairReport').innerHTML=renderPairReport(pair.sire,pair.mare);}
}


// v0.8: offspring from either publicly documented or self-bred parents.
// A foal's 15 ancestor entries (at depths 1..4) are derived from the combined 31-sire-slot pedigree.
// Unknown sire's own factors and in-game performance are NEVER invented.
const homeId = name => `自家製:${String(name||'').trim()}`;
let homeDraftPair=null;
function homeHorseObj(rec){return {id:rec.id,name:rec.name,variant:'',factors:rec.mode==='real'&&rec.factorsVerified?(rec.factors||[]):[],factorsVerified:rec.mode==='real'&&rec.factorsVerified===true,lineage:rec.lineage||'',parentSystem:rec.parentSystem||rec.ancestry?.find(a=>a.path==='S')?.parentSystem||'',sex:rec.sex,ancestry:(rec.ancestry||[]),isHomebred:true,mode:rec.mode,sp:rec.sp,st:rec.st,fatherId:rec.fatherId,motherId:rec.motherId};}
function getHomeParents(sex){return state.homebreds.filter(h=>h.sex===sex).map(homeHorseObj);}
// v156: normalize the requested ID once; materialize only the matched homebred.
// Preserve male-before-female precedence, including legacy duplicate IDs.
let parentIndex166=null;
// Only synchronous search: no await or mutation of state.homebreds in the scope.
function withParentIndex166(fn){if(parentIndex166)return fn();const index=new Map();
 for(const h of state.homebreds){if(h.sex!=='male'&&h.sex!=='female')continue;const k=key(h.id),old=index.get(k);if(!old||(old.sex==='female'&&h.sex==='male'))index.set(k,h);}
 parentIndex166=index;try{return fn();}finally{parentIndex166=null;}}
function findParentHorse(id){if(!id)return null;const target=key(id);if(parentIndex166){const h=parentIndex166.get(target);return h?homeHorseObj(h):map.get(target)||null;}let female=null;
 for(const h of state.homebreds){if((h.sex!=='male'&&h.sex!=='female')||key(h.id)!==target)continue;
  if(h.sex==='male')return homeHorseObj(h);if(!female)female=h;}
 return female?homeHorseObj(female):map.get(target)||null;}

function mergeHomebreds(items){const byId=new Map(state.homebreds.map(h=>[key(h.id),h]));for(const h of items){if(!h||typeof h.name!=='string'||!['male','female'].includes(h.sex)||!Array.isArray(h.ancestry))continue;const id=String(h.id||homeId(h.name));const clean={...h,id,ancestry:h.ancestry.slice(0,31),factors:Array.isArray(h.factors)?h.factors.slice(0,3):[]};const existing=byId.get(key(id));if(!existing||String(clean.updatedAt||'')>String(existing.updatedAt||''))byId.set(key(id),clean);}state.homebreds=[...byId.values()];}
function getPlanTitle(id){return getPlan(id)?.title||'（計画削除または未設定）';}
function renderLinkedHomebreds(p){
 const list=state.homebreds.filter(h=>h.planId===p.id&&h.mode==='real');
 if(!list.length)return '';
 return `<details class="prod-optional"><summary>実際に生産した馬の記録（${list.length}頭）</summary><div class="card">${list.map(h=>`<div class="slot"><strong>${esc(h.name)}</strong><span>${esc(h.sex==='male'?'牡':'牝')}・工程${esc(h.stepNo||'未設定')} ／ SP ${esc(h.sp||'未確認')}・ST ${esc(h.st||'未確認')}</span></div>`).join('')}<button class="btn small ghost" id="linkHomebred">自家製馬記録を開く</button></div></details>`;
}
function initHomeSources(prefer={}){
 const sireList=$('homeSireList'),mareList=$('homeMareList');if(!sireList||!mareList)return;
 sireList.innerHTML=maleRows().filter(r=>r.ancestry?.length).map(r=>`<option value="${esc(r.id)}"></option>`).join('')+getHomeParents('male').map(r=>`<option value="${esc(r.id)}"></option>`).join('');
 mareList.innerHTML=mareRows().filter(r=>r.ancestry?.length).map(r=>`<option value="${esc(r.id)}"></option>`).join('')+getHomeParents('female').map(r=>`<option value="${esc(r.id)}"></option>`).join('');
 const sel=$('homePlan');const chosen=prefer.planId||sel.value;sel.innerHTML='<option value="">紐づけない</option>'+state.plans.map(p=>`<option value="${esc(p.id)}" ${p.id===chosen?'selected':''}>${esc(p.title)}</option>`).join('');
 refreshHomeSteps(prefer.stepNo);
}
function refreshHomeSteps(forced){const plan=getPlan($('homePlan').value),el=$('homeStep');if(!el)return;const selected=forced?String(forced):el.value;el.innerHTML='<option value="">工程を指定しない</option>'+(plan?.steps||[]).map((st,i)=>`<option value="${i+1}" ${selected===String(i+1)?'selected':''}>${i+1}. ${esc(st.title)}</option>`).join('');}
function renderHomebreds(){if(!$('homeList'))return;initHomeSources();const q=key($('homeSearch')?.value);const all=state.homebreds.filter(h=>!q||key([h.id,h.fatherId,h.motherId,getPlanTitle(h.planId)].join(' ')).includes(q));
 $('homeCount').textContent=`登録済み ${state.homebreds.length}頭／表示 ${all.length}頭。記録はこの端末に保存しています。`;
 $('homeList').innerHTML=all.length?all.slice().reverse().map(h=>{const a=(h.ancestry||[]).length;const child=state.homebreds.filter(x=>x.fatherId===h.id||x.motherId===h.id).length;return `<div class="home-row" data-home-id="${esc(h.id)}"><div><b>${esc(h.name)}</b><div class="home-badges">${chip(h.sex==='male'?'牡馬':'牝馬')}${chip(h.mode==='real'?'生産記録':'仮配合','warn')}${chip('祖先'+a+'/'+(a>15?31:15)+'枠')}</div><div class="muted">父：${esc(h.fatherId)} ／ 母：${esc(h.motherId)}<br>SP：${esc(h.sp||'未確認')} ／ ST：${esc(h.st||'未確認')} ／ ${h.sex==='male'?`本人因子：${esc(v27HomeObserved(h.id).text)} ／ `:''}${h.planId?esc(getPlanTitle(h.planId)):'計画なし'} ${h.stepNo?'工程'+h.stepNo:''}</div></div><div class="btnrow"><button class="btn small ghost" data-home-view="${esc(h.id)}">血統</button>${h.sex==='male'?`<button class="btn small ghost" data-home-use="sire">父に使う</button>`:`<button class="btn small ghost" data-home-use="mare">母に使う</button>`}<button class="btn small grey" data-home-edit="${esc(h.id)}">記録を編集</button><button class="btn small danger" data-home-delete="${esc(h.id)}" ${child?'disabled title="子孫がいるので削除不可"':''}>削除</button></div></div>`;}).join(''):'<div class="empty">自家製馬はまだありません。父母を選んで産駒を登録してください。</div>';
}
function getHomePair(){const sid=$('homeSire').value.trim(),mid=$('homeMare').value.trim();const sire=findParentHorse(sid),mare=findParentHorse(mid);
 if(!sire||horseSex(sire)!=='male')return {error:'父には公開種牡馬または登録済み自家製牡馬を指定してください。'};
 if(!mare||horseSex(mare)!=='female')return {error:'母には公開繁殖牝馬または登録済み自家製牝馬を指定してください。'};
 if(!sire.ancestry?.length||!mare.ancestry?.length)return {error:'選択した親の5代血統データが不足しています。公開CSVの読み込みを確認してください。'};
 return {sire,mare};
}
function previewHomePair(){const pair=getHomePair();homeDraftPair=null;if(pair.error){$('homeStatus').textContent=pair.error;$('homePreviewArea').innerHTML='';return null;}
 const a=getFoalPedigree(pair.sire,pair.mare);homeDraftPair={sireId:pair.sire.id,mareId:pair.mare.id};
 $('homePreviewArea').innerHTML=renderPairReport(pair.sire,pair.mare);$('homeStatus').textContent=`父 ${pair.sire.id} × 母 ${pair.mare.id}：判明${a.known}/31枠。本人因子と能力はまだ推定していません。`;return pair;
}
function refreshHomePlanDetail(){if(openPlanId){const card=$('planEditor')?.querySelector('#homePlanInline');if(card){const p=getPlan(openPlanId);card.innerHTML=renderLinkedHomebreds(p);const btn=card.querySelector('#linkHomebred');if(btn)btn.onclick=()=>{switchTab('homebreds');$('homePlan').value=p.id;refreshHomeSteps();};}}}
function registerHomebred(){const pair=getHomePair();if(pair.error){$('homeSaveStatus').textContent=pair.error;return;}
 const name=$('homeName').value.trim(),sex=$('homeSex').value,mode=$('homeMode').value;
 if(!name||name.length>70){$('homeSaveStatus').textContent='自家製馬の名前を入力してください（70文字以内）。';return;}
 if(!['male','female'].includes(sex)||!['draft','real'].includes(mode)){ $('homeSaveStatus').textContent='性別と登録区分を確認してください。';return; }
 if(name.startsWith('自家製:')){ $('homeSaveStatus').textContent='馬名に「自家製:」という接頭辞は使えません。';return; }
 const id=homeId(name);if(state.homebreds.some(h=>key(h.id)===key(id))){$('homeSaveStatus').textContent='同じ名前の自家製馬が登録済みです。別の名前を付けてください。';return;}
 if(key(pair.sire.id)===key(id)||key(pair.mare.id)===key(id)){ $('homeSaveStatus').textContent='自分自身を親にすることはできません。';return;}
 const ped=getFoalPedigree(pair.sire,pair.mare),anc=ped.rows.filter(x=>x.path.length<=5&&x.name).map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}));
 const now=nowISO();const r={id,name,sex,mode,sp:$('homeSP').value.trim(),st:$('homeST').value.trim(),note:$('homeNote').value.trim(),fatherId:pair.sire.id,motherId:pair.mare.id,ancestry:anc,factors:[],lineage:pair.sire.lineage||'',lineageAssumed:!!pair.sire.lineage,planId:$('homePlan').value||'',stepNo:Number($('homeStep').value)||null,createdAt:now,updatedAt:now};
 state.homebreds.push(r);if(!persist()){state.homebreds.pop();$('homeSaveStatus').textContent='端末に保存できませんでした。空き容量を確認してください。';return;}
 $('homeSaveStatus').textContent=`${r.name}を${mode==='real'?'実際の生産記録':'仮配合の記録'}として保存しました。祖先 ${anc.length}/31枠（5代の判明分）。次の交配で親に選べます。`;
 $('homeName').value='';$('homeSP').value='';$('homeST').value='';$('homeNote').value='';renderHomebreds();refreshHomePlanDetail();
}
function displayHomePedigree(id){const rec=state.homebreds.find(h=>key(h.id)===key(id));if(!rec)return;const row=$('homeList').querySelectorAll('[data-home-id]');const el=[...row].find(x=>key(x.dataset.homeId)===key(id));if(!el)return;let target=el.querySelector('.home-info');if(target){target.remove();return;}
 target=document.createElement('div');target.className='home-info';target.style.width='100%';target.innerHTML=`<b>${esc(rec.name)}：血統の引き継ぎ</b><p class="muted">父：${esc(rec.fatherId)} ／ 母：${esc(rec.motherId)}。親血統から判明した祖先${rec.ancestry.length}/${rec.ancestry.length>15?31:15}枠。自家製馬本人の因子：${esc(v27HomeObserved(rec.id).text)}。${rec.lineageAssumed?'子系統は父系からの推定で、ゲーム表示とは照合していません。':''}</p><div class="audit-table-wrap"><table><thead><tr><th>位置</th><th>祖先馬</th><th>因子</th><th>子系統</th></tr></thead><tbody>${rec.ancestry.map(a=>`<tr><td>${esc(a.path)}</td><td>${esc(a.horse)}</td><td>${esc((a.factors||[]).join('・')||'—')}</td><td>${esc(a.line||'—')}</td></tr>`).join('')}</tbody></table></div>`;el.after(target);
}
function editHomebred(id){const rec=state.homebreds.find(h=>key(h.id)===key(id));if(!rec)return;const el=[...$('homeList').querySelectorAll('[data-home-id]')].find(x=>key(x.dataset.homeId)===key(id));if(!el)return;let target=el.querySelector('.home-edit');if(target){target.remove();return;}target=document.createElement('div');target.className='home-edit';target.innerHTML=`<div class="home-fields"><label>区分<select class="plan-input" data-home-field="mode"><option value="draft" ${rec.mode==='draft'?'selected':''}>仮馬</option><option value="real" ${rec.mode==='real'?'selected':''}>実際に生産</option></select></label><label>SP（実測、任意）<input class="plan-input" data-home-field="sp" value="${esc(rec.sp||'')}"></label><label>ST（実測、任意）<input class="plan-input" data-home-field="st" value="${esc(rec.st||'')}"></label>${rec.sex==='male'?`<label class="wide">実際の本人因子（自家製種牡馬にした後、ゲーム内で確認）<input class="plan-input" data-home-field="factorsObserved" value="${esc(rec.factorsVerified?((rec.factors||[]).join('・')||'なし'):'')}" placeholder="例：速・短／0個なら『なし』"></label>`:''}<label class="wide">メモ<textarea class="plan-textarea" data-home-field="note">${esc(rec.note||'')}</textarea></label></div><div class="btnrow topgap"><button class="btn small" data-home-commit="${esc(id)}">記録を更新</button></div>`;el.after(target);
}
function updateHomebred(id){const rec=state.homebreds.find(h=>key(h.id)===key(id));if(!rec)return;const edit=[...$('homeList').querySelectorAll('.home-edit')].find(e=>key(e.previousElementSibling?.dataset.homeId||'')===key(id));if(!edit)return;
 // Validate first: invalid input must not partially mutate the existing record.
 const mode=edit.querySelector('[data-home-field="mode"]')?.value||rec.mode;
 const text=rec.sex==='male'?edit.querySelector('[data-home-field="factorsObserved"]')?.value||'':'';
 const parsed=v27ParseObserved(text);
 if(!parsed.ok){$('homeSaveStatus').textContent=parsed.message;return;}
 for(const f of ['sp','st','note','mode'])rec[f]=edit.querySelector(`[data-home-field="${f}"]`)?.value||'';
 if(rec.sex==='male'){
  if(mode==='real'){
   rec.factors=parsed.factors;
   rec.factorsVerified=parsed.verified;
   rec.factorsSource=rec.factorsVerified?'game_user_input':'';
  }
  // Switching back to a draft masks factor use, but keeps historical observations.
 }
 rec.updatedAt=nowISO();persist();renderHomebreds();refreshHomePlanDetail();$('homeSaveStatus').textContent=`${rec.name}の記録を更新しました。${rec.factorsVerified?'本人因子を実測として登録（保存プランの実測因子プレビューで確認可能）。':''}`;
}


// v0.9 — explicit dependency DAG for the nine-generation-draft steps.
// A saved offspring is a HYPOTHETICAL horse, not an actual game breeding result.
// Every calculation relies solely on documented sire positions of selected parents.
const CHAIN09_DEF=[
 {n:1,sireSlot:'g3',mareInput:true,output:'A1牡',sex:'male'},
 {n:2,sireStep:1,mareInput:true,output:'A2牡',sex:'male'},
 {n:3,sireSlot:'g4',mareInput:true,output:'B1牡',sex:'male'},
 {n:4,sireStep:3,mareInput:true,output:'B2牡',sex:'male'},
 {n:5,sireSlot:'g5',mareInput:true,output:'C1牡',sex:'male'},
 {n:6,sireStep:5,mareInput:true,output:'C2牝',sex:'female'},
 {n:7,sireInput:true,mareStep:6,output:'C3牝',sex:'female'},
 {n:8,sireStep:4,mareStep:7,output:'最終M牝',sex:'female'},
 {n:9,sireStep:2,mareStep:8,output:'最終候補',sex:'male'}
];
// v6.6: maternal Deep 3rd generation, paternal 4th/5th. New plans only;
// old saved plans without layout continue using the original immutable DAG.
function isMaternal66(p){return (p?.routeDraft?.layout==='maternal-g3'&&!!window.DabimasMaternal66)||(p?.routeDraft?.layout==='maternal-dds-g3'&&!!window.DabimasMaternalDDS67);}
function maternalApi67(p){return p?.routeDraft?.layout==='maternal-dds-g3'?window.DabimasMaternalDDS67:window.DabimasMaternal66;}
function isMaternalDDS67(p){return p?.routeDraft?.layout==='maternal-dds-g3'&&!!window.DabimasMaternalDDS67;}
function anchorPaths66(p){return isMaternal66(p)?maternalApi67(p).anchorPaths:{g3:'SSS',g4:'DSSS',g5:'DDDSS'};}
function anchorPositions66(p){const paths=anchorPaths66(p);return ['g3','g4','g5'].map(slot=>[paths[slot],slot]);}
function chain09Definitions(p){return isMaternal66(p)?maternalApi67(p).definitions:CHAIN09_DEF;}
function chain09ClosureStep(p){return isMaternal66(p)?2:8;}
function buildMaternal66Steps(slots,route='maternal-g3'){const api=route==='maternal-dds-g3'?window.DabimasMaternalDDS67:window.DabimasMaternal66;return api.steps(slots).map((d,i)=>makeStep(
  `${String(i+1).padStart(2,'0')} ${i===1?'締め肌M':i===7?'最終種牡馬':i===8?'公式BC本番':'血統の仕込み'}・${d.sex==='female'?'牝':'牡'}`,
  d.cross,d.n===9?'不問':d.sex==='female'?'牝':'牡',
  route==='maternal-dds-g3'?'v6.9：母側DDS／父側SSSS・SDSSS。工程2は既存種牡馬（必要なら1代仕込み）×選択した至高3代目の直仔牝馬。ゲーム内成立未確認。':'v6.6：母側DSS／父側SSSS・SDSSSを9工程の仮交配で構築。至高・途中理論・本人因子・SP/STはゲーム内未確認。'
 ));}
function chain09Data(p){if(!p.chain09||typeof p.chain09!=='object')p.chain09={};
 const ch=p.chain09;if(!ch.mares||typeof ch.mares!=='object')ch.mares={};
 if(!ch.outputs||typeof ch.outputs!=='object')ch.outputs={};
 if(!ch.xId)ch.xId=p.routeDraft?.xSire||'';
 if(!['male','female'].includes(ch.finalSex))ch.finalSex='male';
 return ch;
}
function chain09ExpectedSex(p,n){return n===9?chain09Data(p).finalSex:chain09Definitions(p)[n-1].sex;}
function chain09Output(p,n){
 if(!n||n>9)return {horse:null};
 const ch=chain09Data(p),id=ch.outputs[n];
 const linked=id?state.homebreds.find(h=>key(h.id)===key(id)):null;
 const fallback=!id?state.homebreds.filter(h=>h.planId===p.id&&Number(h.stepNo)===n).slice(-1)[0]:null;
 const horse=linked||fallback;
 if(!horse)return {horse:null,reason:id?'登録済み産駒が見つかりません':'産駒未登録'};
 const reuse=ch.reused50?.[n];
 if(!reuse&&(horse.planId!==p.id||Number(horse.stepNo)!==n))return {horse:null,reason:'別の計画・工程の馬が割り当てられています'};
 if(horse.sex!==chain09ExpectedSex(p,n))return {horse:null,reason:'登録した産駒の性別が工程の条件と異なります'};
 // Re-check BOTH the linked real horse and the expected bloodline after any
 // later change of the parents or source record. Never silently retarget.
 const pair=chain09Parents(p,n);
 if(!pair.ready||!pair.sireId||!pair.mareId)return {horse:null,reason:'前工程または親馬の指定が変更されています'};
 if(key(horse.fatherId)!==key(pair.sireId)||key(horse.motherId)!==key(pair.mareId))return {horse:null,reason:'親馬が変更されています。別の仮馬を作成してください'};
 if(reuse){
  const api=window.DabimasCoreReuse76||window.DabimasReuse50;
  if(!api?.verifyLink(horse,reuse,{step:n,sex:chain09ExpectedSex(p,n),sireId:pair.sireId,mareId:pair.mareId,lineage:pair.sire?.lineage||'',rows:pair.ped?.rows}))
   return {horse:null,reason:'再利用実馬の血統・因子・親馬が変更されました。再検証が必要です'};
  return {horse,reason:'',reused:true};
 }
 return {horse,reason:''};
}
function chain09Parents(p,n){
 const def=chain09Definitions(p)[n-1],ch=chain09Data(p),slots=p.routeDraft?.slots||{};
 const depS=def.sireStep?chain09Output(p,def.sireStep):null;
 const depM=def.mareStep?chain09Output(p,def.mareStep):null;
 const sireId=def.sireSlot?(slots[def.sireSlot]||''):def.sireStep?(depS?.horse?.id||''):(ch.xId||'');
 const mareId=def.mareStep?(depM?.horse?.id||''):(ch.mares[n]||'');
 const problems=[];
 if(def.sireStep&&!depS?.horse)problems.push(`工程${def.sireStep}の有効な産駒が必要`);
 if(def.mareStep&&!depM?.horse)problems.push(`工程${def.mareStep}の有効な産駒が必要`);
 if(!sireId)problems.push(def.sireInput?'補助種牡馬Xを指定':'父馬が未確定');
 if(!mareId)problems.push(def.mareInput?'基礎繁殖牝馬を指定':'母馬が未確定');
 const sire=findParentHorse(sireId),mare=findParentHorse(mareId);
 if(sireId&&!sire)problems.push('父馬がマスター未登録');
 if(mareId&&!mare)problems.push('母馬がマスター未登録');
 if(sire&&horseSex(sire)!=='male')problems.push('父馬は牡馬である必要があります');
 if(mare&&horseSex(mare)!=='female')problems.push('母馬は牝馬である必要があります');
 if(sire&&mare&&key(sire.id)===key(mare.id))problems.push('同じ馬を父母に指定できません');
 if(sire?.isHomebred&&sire.id.startsWith('自家製:')&&state.homebreds.some(h=>h.id===sire.id&&h.planId===p.id&&Number(h.stepNo)>=n))problems.push('この工程以降の自家製馬は親にできません');
 if(mare?.isHomebred&&mare.id.startsWith('自家製:')&&state.homebreds.some(h=>h.id===mare.id&&h.planId===p.id&&Number(h.stepNo)>=n))problems.push('この工程以降の自家製馬は親にできません');
 if(sire&&!sire.ancestry?.length)problems.push('父の公開血統が未登録');
 if(mare&&!mare.ancestry?.length)problems.push('母の公開血統が未登録');
 let ped=null;
 if(sire&&mare&&horseSex(sire)==='male'&&horseSex(mare)==='female'){
  ped=getFoalPedigree(sire,mare);
  if(ped.known<31)problems.push(`祖先${ped.known}/31枠：不足している血統を確認`);
  if(ped.directAncestor?.blocked)problems.push(`直接祖先種付け禁止：${sire.name||sire.id} が母の血統内（${ped.directAncestor.paths.join('・')}）に存在します。種牡馬を変更してください`);
  if(ped.closeCross65?.blocked)problems.push(`近親交配回避：${ped.closeCross65.hits.map(h=>h.name+' '+h.degree).join('・')} が父母双方にあります。種牡馬または繁殖牝馬を変更してください`);
  if(ped.conflicts.length&&!ped.directAncestor?.blocked)problems.push('祖先位置の矛盾あり');
 }
 return {sireId,mareId,sire,mare,ped,problems,ready:problems.length===0};
}
function chain09Summary(p){
 let linked=0,ready=0,stale=0,remaining=[];
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(p,n), out=chain09Output(p,n);
  if(out.horse)linked++;
  else if(out.reason&&out.reason!=='産駒未登録')stale++;
  if(pair.ready&&!out.horse){ready++;remaining.push(n);}
 }
 return {linked,ready,stale,remaining};
}
// The next unfinished stage (not necessarily the next available one). This keeps the
// user in numbered order and exposes missing parents instead of silently skipping them.
function chain09NextUnfinished(p,start=1){
 for(let n=Math.max(1,start);n<=9;n++)if(!chain09Output(p,n).horse)return n;
 for(let n=1;n<Math.max(1,start);n++)if(!chain09Output(p,n).horse)return n;
 return null;
}
function chain09MoveTo(root,n,notice=''){
 const target=n?root.querySelector(`[data-chain-tile="${n}"]`):root.querySelector('.chain-final')||root.querySelector('.chain-summary');
 if(!target)return;
 target.classList.add('chain-current');
 if(notice){const hint=document.createElement('p');hint.className='chain-jump-note';hint.textContent=notice;
  const heading=target.querySelector('.chain-title');if(heading)heading.after(hint);else target.prepend(hint);}
 requestAnimationFrame(()=>{target.scrollIntoView({behavior:'smooth',block:'start'});});
}
// v5.6: read-only parent-system evidence. Never infer from the CSV's child line.
// This examines the CURRENT stage-8 mating that produces the closing mare M,
// not the stage-9 Shiko mating, and never changes a saved plan.
function mild56TheoryHtml(plan){
 if(plan.hard23||!plan.routeDraft?.slots||!plan.steps?.length)return '';
 const api=currentParentTheory68();
 if(!api)return '<div class="notice warn">v5.6 親系統診断モジュールが未読込です。</div>';
 const closingStep=chain09ClosureStep(plan),pair=chain09Parents(plan,closingStep);
 if(!pair.ready||!pair.ped)return `<div class="notice warn"><b>v5.6 工程${closingStep}（締め肌M）の途中配合理論：</b>未確認。${esc(pair.problems.join('・')||'親子血統の再連結が必要です')}。締め肌を生産する前の工程を連結後に再判定します。</div>`;
 const r=api.inspect(pair.ped);
 const unknown=r.missing||[];
 const refs=api.PROFILES.map(p=>p.source);
 const status=x=>`<b>${esc(x)}</b>`;
 const issue=r.blocked?`<p class="notice warn">${esc((r.reasons||[]).join('・'))}</p>`:'';
 const anchor=isMaternalDDS67(plan)?routeSnapshotMember(plan.routeDraft.slots.g3,plan):null;
 const foundation=isMaternalDDS67(plan)?window.DabimasInverseMild69?.fixedFromAnchor?.(anchor,api):null;
 const foundationHtml=foundation?`<p class="muted"><b>至高の中心種牡馬：</b>${esc(anchor?.id||'未収録')} ／ <b>固定する親系統：</b>${esc(foundation.values[0]||'未確認')}・${esc(foundation.values[1]||'未確認')}（中心種牡馬の父系と母父系から取得）。締め肌の父Xは固定せず、見事・面白8枠が成立する組を所持種牡馬から逆算します。${foundation.ready?'公開記録で照合済み':'不足があるため逆算は未確認'}。ゲーム内成立は未確認。</p>`:'';
 return `<details class="a21-flow" open><summary>v5.6｜工程${closingStep}：締め肌を作る途中配合理論（三値診断）</summary>
 <p class="muted">${esc(pair.sire?.name||pair.sireId)} × ${esc(pair.mare?.name||pair.mareId)} → 最終繁殖牝馬M。<b>子系統とは別の親系統で判定</b>。${esc(parentRegistryNotice68())} 公式資料は限定4件で、公開CSVは第三者収録データです。</p>
 ${foundationHtml}
 <div class="metrics">${chip('完璧：'+r.perfect)} ${chip('超完璧：'+r.superPerfect)} ${chip('奇跡：'+r.miracle+'（参考・マイルド探索対象外）')}</div>
 <p class="muted">面白7系統以上：${status(r.interesting)}（判明${esc(r.interestingDistinct??0)}種類）／見事4枠一致：${status(r.matching)}／面白8系統：${status(r.interestingEight||'未確認')}／奇跡用4×3：${status(r.miracleCross||'未確認')}。</p>
 ${r.miraclePaths?.length?`<p class="muted">4×3の同名候補位置：${esc(r.miraclePaths.join('・'))} × DDS（クロス条件の照合のみ）。</p>`:''}
 ${!r.blocked?`<details class="details"><summary>面白8枠・見事4対4枠の親系統を確認（根拠つき）</summary>
 <div class="audit-table-wrap"><table><thead><tr><th>条件</th><th>位置</th><th>祖先馬</th><th>親系統</th></tr></thead><tbody>
 ${[...api.FAMILIES.interestingSire.map(x=>['面白・種',x]),...api.FAMILIES.interestingMare.map(x=>['面白・肌',x]),...api.FAMILIES.matchingSire.map(x=>['見事・種',x]),...api.FAMILIES.matchingMare.map(x=>['見事・肌',x])].map(([grp,path])=>{const a=pair.ped.rows.find(x=>x.path===path);return `<tr><td>${esc(grp)}</td><td>${esc(path)}</td><td>${esc(a?.name||'未収録')}</td><td>${esc(r.lineages[path]||'未確認')}</td></tr>`;}).join('')}
 </tbody></table></div><p class="muted">親系統は公開CSVのpa列・公式限定資料・判明した父系継承で照合。子系統chi列とは別です。ゲーム内成立の証明ではありません。</p></details>`:''}

 ${unknown.length?`<details><summary>親系統が未照合の重要位置：${esc(unknown.length)}枠</summary><p class="muted">${esc(unknown.map(x=>x.path+' '+x.name).join('／'))}</p></details>`:'<p class="muted">対象の親系統枠は資料上すべて照合できました。</p>'}
 ${issue}<p class="r12-foot"><b>研究上の三値判定であり、ゲーム内成立を確認したものではありません。</b> 成立と出ても生産前にゲーム画面で確認してください。全兄弟姉妹・特殊なクロス排除条件は未検証です。未収録を「不成立」に置き換えません。至高の最終工程9の判定・生産ルートは変更していません。</p>
 <p class="r12-foot">出典（2026-11-09確認）：<a href="https://dabimas.jp/kouryaku/guide/introduction-to-breeding-theories.html" target="_blank" rel="noopener">公式配合理論</a>、<a href="https://dabimas.jp/kouryaku/guide/advisor-05.html" target="_blank" rel="noopener">公式応用解説</a>、${refs.map((src,i)=>`<a href="${src}" target="_blank" rel="noopener">公式血統${i+1}</a>`).join('・')}、<a href="https://github.com/takana666/DBMSdata_search" target="_blank" rel="noopener">公開CSV親系統pa列（2026-11-11照合）</a>。公開情報と現行ゲーム仕様が一致する保証はありません。</p></details>`;
}
function chain09FinalAudit(p){
 const last=chain09Output(p,9);
 if(!last.horse)return '';
 const pair=chain09Parents(p,9);if(!pair.ready||!pair.ped)return '';
 const expected=anchorPositions66(p);
 const rows=new Map(pair.ped.rows.map(r=>[r.path,r]));let matches=0;
 const details=expected.map(([path,g])=>{
  const a=rows.get(path),id=p.routeDraft?.slots?.[g]||'',original=routeSnapshotMember(id,p);
  if(!original)return {path,ok:false,msg:'基礎種牡馬が未登録'};
  const have=(a?.factors||[]).slice().sort().join('|'),want=(original.factors||[]).slice().sort().join('|');
  const identity=anchorIdentity92(a,original,id);
  const ok=identity.ok;
  if(ok)matches++;
  return {path,ok,msg:`${a?.name||'不明'} [${(a?.factors||[]).join('・')||'因子未確認'}] ／ 指定 ${id} ／ ${identity.reason}`};
 });
 return `<div class="chain-final"><b>最終仮馬の祖先・因子照合：${matches}/3箇所一致</b><p class="chain-note">5代血統：${pair.ped.known}/31枠、同名祖先の重複${pair.ped.repeats.length}種類／独立クロス候補${pair.ped.crossCheck.candidates.length}種類／派生重複${pair.ped.crossCheck.inherited.length}種類。各指定位置と因子を比較しました。</p>${details.map(x=>`<div class="chain-state">${x.ok?'✓':'要確認'} ${esc(x.path)}：${esc(x.msg)}</div>`).join('')}<div class="notice warn"><b>ゲーム内の「至高の配合」成立確定ではありません。</b> 全兄弟姉妹や特殊条件、公式BCでの能力は別途ゲーム内で確認してください。SP/ST・合格ラインの予想値も未計算です。</div></div>`;
}
function renderChain09(p){
 if(!p.routeDraft?.slots||!p.steps||p.steps.length<9)return `<div class="card"><h3>v0.9｜9工程を自動連結</h3><p class="muted">この機能は「9工程の仮ルート」を生成した保存プランで使用できます。既存プランを削除する必要はありません。</p></div>`;
 const ch=chain09Data(p),ss=chain09Summary(p);
 const mareOpts=[...mareRows(),...getHomeParents('female')].map(r=>`<option value="${esc(r.id)}"></option>`).join('');
 const sireOpts=[...maleRows(),...getHomeParents('male')].map(r=>`<option value="${esc(r.id)}"></option>`).join('');
 let body=`<div class="card"><h3>${mild69PrepStages(p).length?`v6.9b｜生産全${mild69FlowCount(p)}工程（準備${mild69PrepStages(p).length}＋基幹9）の血統連結`:'v1.1｜9工程の血統を自動で連結'}</h3><p class="muted">${isMaternal66(p)?isMaternalDDS67(p)?'P1・Q1・Q2・R1・R2・R3の名牝と所持種牡馬A（必要時は1代仕込み）を使用。工程1は指定された至高3代目の直仔牝、工程2で締め肌を作ります。':'登録済みのP1・P2・Q1・Q2・R1・R2・R3と取得済みの至高3異因名を使います。補助種牡馬Xは不要です。':'登録済みのP1〜R2と補助種牡馬Xを使います。'}<b>順番に進める</b>場合は作成後に次の工程へ移動し、<b>一括連結</b>では親の揃った工程を1→9の順で自動生成します。途中で親馬が不足していればそこで止まります。生成する馬はすべて<b>未生産の計画上の仮馬</b>です。</p><div class="chain-summary"><b>有効な連結 ${ss.linked}/9工程</b> ／ 次に生成できる工程 ${ss.ready}件 ／ 再確認が必要 ${ss.stale}件<br><span class="chain-note">後から親を変更した場合は影響を受ける工程の仮馬を再生成します。古い仮馬の記録は削除されません。</span></div><div class="chain-actions"><button class="btn small ghost" id="chain09GoNext">次の未完了工程へ移動</button><button class="btn small" id="chain09AutoAll" ${ss.linked===9?'disabled':''}>残りを1→9で一括仮連結</button></div><p id="chain09Status" class="chain09-status" role="status" aria-live="polite"></p><datalist id="chainMareList09">${mareOpts}</datalist><datalist id="chainSireList09">${sireOpts}</datalist><div class="chain-grid">`;
 // v6.7: show the optional 10th birth explicitly; it is not an untracked 'X'.
 if(isMaternalDDS67(p)&&p.mild67?.prep){
  const prep=p.mild67.prep,prepared=state.homebreds.find(h=>key(h.id)===key(prep.foalId));
  body+=`<div class="chain-tile ${prepared?'ok':'stale'}" data-chain-tile="prep"><div class="chain-title">準備1｜締め肌の父Aを1代生産（基幹工程1より前）</div><div class="chain-parents"><label>父（取得済み種牡馬）<div class="chain-parent-static">${esc(prep.fatherId)}</div></label><label>母（公開名牝）<div class="chain-parent-static">${esc(prep.motherId)}</div></label></div><div class="chain-state">牡馬を生産・選別。G1実績や実測値が必要かはゲーム内で確認。</div><div class="chain-output">産駒：${esc(prepared?.name||'未登録・要確認')} ${chip(prepared?.mode==='real'?'実馬':'未生産の仮馬',prepared?.mode==='real'?'owned':'warn')}</div></div>`;
 }
 if(isMaternalDDS67(p)&&p.mild67?.marePrep){
  const prep=p.mild67.marePrep,prepared=state.homebreds.find(h=>key(h.id)===key(prep.foalId));
  body+=`<div class="chain-tile ${prepared?'ok':'stale'}" data-chain-tile="prep-mare"><div class="chain-title">準備${p.mild67?.prep?2:1}｜至高3代目に付ける基礎繁殖牝馬を1代生産（基幹工程1より前）</div><div class="chain-parents"><label>父（取得済み種牡馬）<div class="chain-parent-static">${esc(prep.fatherId)}</div></label><label>母（公開名牝）<div class="chain-parent-static">${esc(prep.motherId)}</div></label></div><div class="chain-state">牝馬を生産して選択した至高3代目種牡馬に種付けします。ゲーム内理論・能力は未確認。</div><div class="chain-output">産駒：${esc(prepared?.name||'未登録・要確認')} ${chip(prepared?.mode==='real'?'実馬':'未生産の仮馬',prepared?.mode==='real'?'owned':'warn')}</div></div>`;
 }
 for(const d of chain09Definitions(p)){
  const pair=chain09Parents(p,d.n),out=chain09Output(p,d.n),status=out.horse?'次工程へ連結済み':pair.ready?'親が揃いました。仮馬を作成できます':pair.problems.join(' ／ ');
  const cls=out.horse?'ok':out.reason&&out.reason!=='産駒未登録'?'stale':'';
  const sireCtrl=d.sireInput?`<input data-chain-edit="sire" data-chain-no="${d.n}" list="chainSireList09" value="${esc(ch.xId||'')}" placeholder="種牡馬Xを選ぶ">`:`<div class="chain-parent-static">${esc(pair.sireId||'前工程待ち')}</div>`;
  const mareCtrl=d.mareInput?`<input data-chain-edit="mare" data-chain-no="${d.n}" list="chainMareList09" value="${esc(ch.mares[d.n]||'')}" placeholder="繁殖牝馬名を入力">`:`<div class="chain-parent-static">${esc(pair.mareId||'前工程待ち')}</div>`;
  const outcome=out.horse?`<strong>${esc(out.horse.name)}</strong> ${chip(out.reused?'実馬を再利用・生産不要':out.horse.mode==='real'?'実馬':'仮馬',out.reused?'owned':'warn')}`:out.reason&&out.reason!=='産駒未登録'?`<span class="pill-status">${esc(out.reason)}</span>`:'未登録';
  body+=`<div class="chain-tile ${cls}" data-chain-tile="${d.n}"><div class="chain-title">工程${d.n}｜${esc(p.steps[d.n-1]?.title||d.output)}</div><div class="chain-parents"><label>父（種牡馬）${sireCtrl}</label><label>母（繁殖牝馬）${mareCtrl}</label></div><div class="chain-state">${esc(status)}</div><div class="chain-output">産駒：${outcome}</div>`;
  if(d.n===9)body+=`<label class="chain-note">最終仮馬の性別 <select data-chain-edit="sex"><option value="male" ${ch.finalSex==='male'?'selected':''}>牡馬</option><option value="female" ${ch.finalSex==='female'?'selected':''}>牝馬</option></select></label>`;
  body+=`<div class="btnrow"><button class="btn small ghost" data-chain-preview="${d.n}" ${pair.sire&&pair.mare?'':'disabled'}>血統を確認</button><button class="btn small" data-chain-generate="${d.n}" ${pair.ready&&!out.horse?'':'disabled'}>${out.reason&&out.reason!=='産駒未登録'?'再作成して次へ':'仮馬を作成→次へ'}</button></div></div>`;
 }
 body+='</div>'+mild56TheoryHtml(p)+chain09FinalAudit(p)+'<div id="chain09Preview" class="chain-note"></div><p class="chain-note">配合理論・能力の自動保証は未実装。各工程のSP/ST最低許容値は従来どおり未設定で、入力した実測値だけ記録します。生成済みの仮馬は「自家製馬」タブで血統・親子関係を確認できます。</p></div>';
 return body;
}
function chain09Message(root,msg){let node=root.querySelector('#chain09Preview');if(node){node.innerHTML=`<div class="notice warn">${esc(msg)}</div>`;node.scrollIntoView({block:'nearest'});}}
function makeChain09Foal(p,n){
 const pair=chain09Parents(p,n),already=chain09Output(p,n);
 if(!pair.ready)return {error:'この工程は親馬・血統が揃っていません：'+pair.problems.join('、')};
 if(already.horse)return {error:'この工程はすでに有効な産駒が連結されています。'};
 const sex=chain09ExpectedSex(p,n),ped=pair.ped;
 if(!ped||ped.known!==31)return {error:'血統が31枠に満たないため生成しません。'};
 const short=String(p.title||'計画').replace(/[^\p{L}\p{N}ー]/gu,'').slice(0,12)||'配合';
 let idx=1,name;do{name=`${short}・工程${n}・仮${idx++}`;}while(state.homebreds.some(h=>key(h.id)===key(homeId(name))));
 const now=nowISO();const ancestors=ped.rows.filter(r=>r.path.length<=5&&r.name).map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}));
 const rec={id:homeId(name),name,sex,mode:'draft',sp:'',st:'',fatherId:pair.sireId,motherId:pair.mareId,ancestry:ancestors,factors:[],lineage:pair.sire.lineage||'',lineageAssumed:!!pair.sire.lineage,planId:p.id,stepNo:n,note:'v0.9 連結プランで生成した未生産の仮馬。ゲーム内で未確認。',createdAt:now,updatedAt:now};
 state.homebreds.push(rec);const ch=chain09Data(p),old=ch.outputs[n],oldReuse=ch.reused50?.[n];
 if(ch.reused50)delete ch.reused50[n]; // stale reused source must never poison a regenerated draft.
 ch.outputs[n]=rec.id;p.updatedAt=now;
 if(!persist()){state.homebreds.pop();if(old)ch.outputs[n]=old;else delete ch.outputs[n];if(oldReuse)ch.reused50[n]=oldReuse;return {error:'保存に失敗しました。空き容量を確認してください。'};}
 return {horse:rec};
}
// v5.0: before producing any draft, replace a logical step with an existing
// verified real horse only when parents, sex and all 31 known sire slots match.
// The original real-horse record is never modified or copied into this plan.
function mild50ReuseStep(p,n){
 const api=window.DabimasCoreReuse76||window.DabimasReuse50;if(!api)return {error:'実馬再利用検査モジュール未読込'};
 const pair=chain09Parents(p,n);
 if(!pair.ready)return {error:'工程'+n+'の親馬・血統が未完成'};
 const ch=chain09Data(p);
 const used=Object.values(ch.outputs||{});
 const req={step:n,sex:chain09ExpectedSex(p,n),sireId:pair.sireId,mareId:pair.mareId,lineage:pair.sire.lineage||'',rows:pair.ped.rows};
 const chosen=api.pick(state.homebreds,req,used);
 if(!chosen)return {reused:false};
 ch.reused50=ch.reused50||{};
 ch.outputs[n]=chosen.id;ch.reused50[n]=chosen;
 const result=chain09Output(p,n);
 if(!result.horse){delete ch.outputs[n];delete ch.reused50[n];return {error:'再利用馬の連結検査が失敗'};}
 return {reused:true,horse:result.horse};
}
function setupChainPlanner09(el,p){const root=el.querySelector('#chainPlanner09');if(!root)return;
 const rerender=(message='')=>{
  root.innerHTML=renderChain09(p);
  renderReview12(p);renderProductionGuide13(p);renderCompare12();
  const status=root.querySelector('#chain09Status');if(status)status.textContent=message;
 };
 rerender();
 root.addEventListener('change',e=>{
  const t=e.target,edit=t.dataset.chainEdit;if(!edit)return;
  const ch=chain09Data(p),n=Number(t.dataset.chainNo);
  if(edit==='mare'&&n>=1&&n<=(isMaternalDDS67(p)?7:isMaternal66(p)?7:6))ch.mares[n]=t.value.trim();
  else if(edit==='sire'&&(n===7||isMaternalDDS67(p)&&n===2))ch.xId=t.value.trim();
  else if(edit==='sex')ch.finalSex=t.value;
  else return;
  p.updatedAt=nowISO();persist();
  // Defer the replacement of the focused input to avoid reentrant change/blur DOM updates.
  setTimeout(()=>{if(root.isConnected)rerender();},0);
 });
 root.addEventListener('click',e=>{
  if(e.target.closest('#chain09GoNext')){
   const next=chain09NextUnfinished(p);
   if(next){chain09MoveTo(root,next,'ここから続きを作成してください。');}
   else chain09MoveTo(root,null,'9工程すべて連結済みです。');
   return;
  }
  if(e.target.closest('#chain09AutoAll')){
   const next=chain09NextUnfinished(p);
   if(next===null){rerender('9工程すべて連結済みです。');chain09MoveTo(root,null);return;}
   if(!confirm('未完了の工程を1→9の順に仮馬で連結します。途中で親の指定・血統が不足している場合は停止します。実際のゲームでは生産しません。よろしいですか？'))return;
   let created=0,stopAt=null,reason='';
   for(let n=1;n<=9;n++){
    if(chain09Output(p,n).horse)continue;
    const result=makeChain09Foal(p,n);
    if(result.error){stopAt=n;reason=result.error;break;}
    created++;
   }
   const finish=chain09NextUnfinished(p);
   const info=finish===null?`一括仮連結：${created}工程を生成しました。全9工程の連結が完了しました。`:
    `一括仮連結：${created}工程を生成し、工程${stopAt||finish}で停止しました。${reason}`;
   rerender(info);refreshHomePlanDetail();
   if(finish!==null)chain09MoveTo(root,stopAt||finish,created?'ここで停止しました。入力を確認して再開できます。':'必要な親馬・血統を確認してください。');
   else chain09MoveTo(root,null,'連結が完了しました。最終血統を確認してください。');
   return;
  }
  const btn=e.target.closest('button[data-chain-generate],button[data-chain-preview]');if(!btn)return;
  const preview=btn.dataset.chainPreview!==undefined,n=Number(preview?btn.dataset.chainPreview:btn.dataset.chainGenerate);
  const pair=chain09Parents(p,n);
  if(preview){if(!pair.sire||!pair.mare){chain09Message(root,'父母を入力してください。');return;}
   const report=root.querySelector('#chain09Preview');report.innerHTML=`<h4>工程${n}：血統の確認</h4>${renderPairReport(pair.sire,pair.mare)}`;report.scrollIntoView({block:'nearest'});return;}
  const result=makeChain09Foal(p,n);
  if(result.error){rerender(`工程${n}：${result.error}`);chain09MoveTo(root,n,'内容を確認してください。');return;}
  const next=chain09NextUnfinished(p,n+1);
  const message=next?`工程${n}の仮馬を登録しました。次は工程${next}です。`:`工程${n}の仮馬を登録しました。9工程すべて連結済みです。`;
  rerender(message);refreshHomePlanDetail();
  chain09MoveTo(root,next,next?'次はこの工程です。':'最終血統を確認してください。');
 });
}


// v1.0: Research-only what-if 9-step pedigree comparison.
// No ability-point, nitro bonus or '至高成立' assertions are made.
const OPT10_MARE_STEPS=[1,2,3,4,5,6];
const OPT10_SP_FACTORS=['短','速','走'];
const OPT10_ST_FACTORS=['長','中'];
function opt10Self(r){return (r.ancestry||[]).length>=15;}
function opt10MarePool(p,scope){
 const fav=state.mareFavorites||{};
 const selected=new Set(Object.values(chain09Data(p).mares||{}).map(key));
 const needFav=scope==='fav'||scope==='fav_meihin';
 const onlyMeihin=scope==='meihin'||scope==='fav_meihin';
 const base=mareRows().filter(r=>opt10Self(r)&&(!needFav||fav[key(r.id)])&&(!onlyMeihin||mareRank12(r).value==='名牝'));
 // The source index treats entries without a distance field as broodmares;
 // this is a source convention and does not establish game ownership.
 const goal=p.goal||'balanced';
 const entry=r=>{
   const a=r.ancestry||[],fs=a.flatMap(x=>x.factors||[]),lines=a.map(x=>canonicalLine(x.line));
   const sp=fs.filter(f=>OPT10_SP_FACTORS.includes(f)).length,
         st=fs.filter(f=>OPT10_ST_FACTORS.includes(f)).length,
         sl=lines.filter(l=>BONUS_SPEED.has(l)).length,tl=lines.filter(l=>BONUS_STAMINA.has(l)).length;
   const score=goal==='speed'?sp*2+sl+st:goal==='stamina'?st*2+tl+sp:sp+st+sl+tl;
   return {r,score};
 };
 let data=base.map(entry).sort((a,b)=>b.score-a.score||Number(!!fav[key(b.r.id)])-Number(!!fav[key(a.r.id)])||a.r.id.localeCompare(b.r.id,'ja'));
 // Bounded pool for responsive on-device search. Always include already selected mares.
 const pool=data.slice(0,36).map(x=>x.r);
 for(const x of data){if(selected.has(key(x.r.id))&&!pool.some(r=>key(r.id)===key(x.r.id)))pool.push(x.r);}
 return {pool,eligible:data.length};
}
function opt10XPool(p){
 const anchor=new Set(Object.values(p.routeDraft?.slots||{}).map(id=>key(splitName(id).name)));
 const current=chain09Data(p).xId||p.routeDraft?.xSire||'';
 const pool=maleRows().filter(r=>isOwned(r)&&opt10Self(r)&&!anchor.has(key(r.name)))
   .map(r=>({r,s:(r.ancestry||[]).filter(a=>BONUS_SPEED.has(canonicalLine(a.line))||BONUS_STAMINA.has(canonicalLine(a.line))).length}));
 pool.sort((a,b)=>b.s-a.s||a.r.id.localeCompare(b.r.id,'ja'));
 let out=pool.slice(0,28).map(x=>x.r);
 const chosen=map.get(key(current));
 if(chosen&&isOwned(chosen)&&horseSex(chosen)==='male'&&opt10Self(chosen)&&!out.some(x=>key(x.id)===key(current)))out.unshift(chosen);
 return {pool:out,all:pool.map(v=>v.r),eligible:pool.length};
}
function opt10Trial(p,choices,xId,xCandidate=null,mareCandidates=null){
 const slots=p.routeDraft?.slots||{},outputs={};
 const selected=[];
 for(let n=1;n<=9;n++){
  const d=chain09Definitions(p)[n-1];
  const sire=d.sireSlot?routeSnapshotMember(slots[d.sireSlot],p):d.sireStep?outputs[d.sireStep]:(xCandidate||findParentHorse(xId));
  const mare=d.mareStep?outputs[d.mareStep]:(mareCandidates?.[n]||map.get(key(choices[n]||'')));
  if(!sire||!mare||horseSex(sire)!=='male'||horseSex(mare)!=='female'||!opt10Self(sire)||!opt10Self(mare))return null;
  const ped=getFoalPedigree(sire,mare);
  if(ped.conflicts.length||ped.known!==31)return null;
  const childName='計画内仮馬'+n;
  outputs[n]={id:'__trial'+n,name:childName,sex:d.sex,ancestry:ped.rows.filter(x=>x.path.length<=5&&x.name).map(x=>({path:x.path,horse:x.name,factors:x.factors,line:x.line,factorVariant:x.factorVariant||'',parentSystem:x.parentSystem||''})),factors:[],lineage:sire.lineage||'',distance:d.sex==='male'?'仮馬':'',isHomebred:true};
  selected.push(ped);
 }
 const final=selected[8];
 const byPath=new Map(final.rows.map(x=>[x.path,x]));
 const anchors=anchorPositions66(p).map(([path,slot])=>[path,slots[slot]]);
 const matches=anchors.filter(([path,id])=>{
  const r=routeSnapshotMember(id,p),a=byPath.get(path);
  return anchorIdentity92(a,r,id).ok;
 }).length;
 const cnt=Object.fromEntries(final.factorCounts),sp=OPT10_SP_FACTORS.reduce((v,f)=>v+(cnt[f]||0),0),
 st=OPT10_ST_FACTORS.reduce((v,f)=>v+(cnt[f]||0),0),
 spL=final.rows.filter(x=>x.path.length>=4&&BONUS_SPEED.has(canonicalLine(x.line))).length,
 stL=final.rows.filter(x=>x.path.length>=4&&BONUS_STAMINA.has(canonicalLine(x.line))).length;
 const baseName=key(splitName(slots.g3||'').name);
 const extra=final.crossCheck.candidates.filter(x=>key(x.name)!==baseName);
 // v3.1 research-only ranking: distinguish useful independent cross factors
 // from raw factors that merely appear in a pedigree once. Same-lineage alone
 // does NOT make X optimal. Actual game nitro/SP/ST effects are not inferred.
 const effective=effectiveCrossFactors16(final.rows,p);
 const {origin:extraOrigin126,pairs:extraPairs138}=mildExtraCross143(final.rows,p,effective);
 const extraEffective=extraPairs138?.filtered||[]; // only actual independent outside pairs
 const extras={};for(const c of extraEffective)for(const [factor,n] of Object.entries(c.counts))extras[factor]=(extras[factor]||0)+n;
 const fc=f=>extras[f]||0;
 const crossScore=p.goal==='speed'?fc('走')*5+fc('中')*4+fc('短')*2+fc('速')*2+fc('長')
    :p.goal==='stamina'?fc('中')*5+fc('長')*4+fc('底')*2+fc('走')*2+fc('速')
    :fc('走')*4+fc('中')*4+fc('短')*2+fc('速')*2+fc('長')*2+fc('底');
 const lineScore=p.goal==='speed'?spL*2+stL:p.goal==='stamina'?stL*2+spL:spL+stL;
 const risk=extra.filter(x=>x.paths.some(path=>path.length<=3)).length;
 const idx=lineScore+crossScore-risk*2-effective.uncertain.length;
 const centerFocus=isMaternalDDS67(p)?window.DabimasInverseMild69?.fixedFromAnchor?.(
  routeSnapshotMember(slots.g3,p),currentParentTheory68())?.values?.[0]||null:'Royal Charger';
 return {diversity60:window.DabimasMildDiversity60?.summarize(final,currentParentTheory68(),
  {anchors:Object.values(anchorPaths66(p)),focusParent:centerFocus})||null,choices:{...choices},xId,full:final,closingPed:selected[chain09ClosureStep(p)-1],closingSirePed:selected[(isMaternal66(p)?8:2)-1],finalSire:outputs[isMaternal66(p)?8:2],finalMare:outputs[isMaternal66(p)?2:8],sp,st,spL,stL,extra,idx,matches,risk,extraEffective,extraOrigin126,extraFactorCounts:extras,unresolvedCount:effective.uncertain.length,conflictCount:effective.conflicts.length,
   xLineage:(map.get(key(xId))||{}).lineage||'',xResearchFactors:[...(map.get(key(xId))?.factors||[])],xSearchCount:0};
}
// v6.6: Seven public meihin dams + three owned Deep variants, nine REAL mating steps.
// Conservative: unknown intermediate theory is NOT treated as a success.
function opt66TheoryRank(candidate){
 const verdict=candidate?.theory66;if(!verdict||verdict.blocked)return -1;
 return verdict.superPerfect==='成立'?3:verdict.perfect==='成立'?2:
  verdict.superPerfect==='未確認'||verdict.perfect==='未確認'?1:0;
}
function opt66Compare(a,b){
 if(!a)return 1;if(!b)return -1;
 if(a.matches!==b.matches)return b.matches-a.matches;
 const ta=opt66TheoryRank(a),tb=opt66TheoryRank(b);
 if(ta!==tb)return tb-ta;
 return opt10Sort(a,b);
}
function opt66Find(p,scope){return withParentIndex166(()=>opt66FindImpl166(p,scope));}
function opt66FindImpl166(p,scope){
 const fast=scope==='meihin_fast',mareData=opt10MarePool(p,'meihin');
 const ordered=window.DabimasMildDiversity60?.orderCandidates(mareData.pool,currentParentTheory68(),{mare:true,
  favorites:Object.fromEntries(mareData.pool.map(r=>[r.id,!!state.mareFavorites[key(r.id)]]))})||mareData.pool;
 const pool=ordered.slice(0,fast?12:24),mareSteps=window.DabimasMaternal66.mareSteps;
 if(pool.length<7)return {results:[],tests:0,mares:mareData.eligible,x:0,message:'母側3代目ルートには7枠の名牝候補が必要です。'};
 const cache=new Map();let count=0;
 function evaluate(choices){
  const signature=mareSteps.map(n=>key(choices[n])).join('|');
  if(cache.has(signature))return cache.get(signature);
  count++;
  let c=opt10Trial(p,choices,'');
  if(c?.matches===3){
   const verdict=currentParentTheory68()?.inspect?.(c.closingPed)||null;
   c.theory66=verdict;c.maternal66={closingStep:2,gameVerified:false};
   const members=Object.fromEntries(['g3','g4','g5'].map(k=>[k,routeSnapshotMember(p.routeDraft.slots[k],p)]));
   const v=window.DabimasMaternal66.validateFinal(c.full,p.routeDraft.slots,members);
   if(!v.ok)c=null;
  }else c=null;
  cache.set(signature,c);return c;
 }
 const results=[];const unique=new Set(),limit=fast?240:560;
 for(let seed=0;seed<(fast?3:5)&&count<limit;seed++){
  const choices={};
  mareSteps.forEach((n,i)=>{choices[n]=pool[(seed*7+i*3)%pool.length].id;});
  // Births are separate, even when their shared base mare would be reusable;
  // distinct source mares reduce hidden near-relative concerns.
  mareSteps.forEach((n,i)=>{
   if(mareSteps.slice(0,i).some(prior=>key(choices[prior])===key(choices[n])))
    choices[n]=pool.find(r=>!mareSteps.slice(0,i).some(prior=>key(choices[prior])===key(r.id)))?.id||choices[n];
  });
  let best=evaluate(choices);if(!best)continue;
  for(let round=0;round<2&&count<limit;round++){
   for(const n of mareSteps){
    let local=best,chosen=choices[n];
    for(const record of pool){
     if(count>=limit)break;
     if(mareSteps.some(other=>other!==n&&key(choices[other])===key(record.id)))continue;
     const test=evaluate({...choices,[n]:record.id});
     if(test&&opt66Compare(test,local)<0){local=test;chosen=record.id;}
    }
    choices[n]=chosen;best=local;
   }
  }
  if(best){const k=mareSteps.map(n=>key(best.choices[n])).join('|');if(!unique.has(k)){unique.add(k);results.push(best);}}
 }
 // v6.6a: Local hill-climbing cannot recover when all its initial seeds fail.
 // Try alternative mothers at the actual rejected generation; keep every
 // pedigree, conflict, 31-slot, and distinct-factor validation unchanged.
 let rescueReport=null;
 if(!results.length&&window.DabimasMaternalRescue66a){
  // Feasibility must not depend entirely on a goal-biased top-36 shortlist.
  // Include other explicitly registered/historic meihin (not unranked mares),
  // while keeping the original candidates first and the search bounded.
  const allVerified=mareRows().filter(r=>opt10Self(r)&&mareRank12(r).value==='名牝');
  const merged=[...ordered,...allVerified];
  const seenMares=new Set();
  const rescuePool=merged.filter(r=>{const id=key(r.id);if(seenMares.has(id))return false;seenMares.add(id);return true;}).slice(0,fast?64:96);
  rescueReport=window.DabimasMaternalRescue66a.rescue({
   definitions:window.DabimasMaternal66.definitions,slots:p.routeDraft.slots,mares:rescuePool,
   maxChecks:fast?540:1200,maxAttempts:fast?72:140,
   getSire:id=>routeSnapshotMember(id,p),
   breed:(sire,mare)=>{
    if(horseSex(sire)!=='male'||horseSex(mare)!=='female'||!opt10Self(sire)||!opt10Self(mare))return null;
    return getFoalPedigree(sire,mare);
   },
   createChild:({definition:d,pedigree:ped,sire})=>({
    id:'__trial'+d.n,name:'計画内仮馬'+d.n,sex:d.sex,
    ancestry:ped.rows.filter(x=>x.path.length<=5&&x.name).map(x=>({path:x.path,horse:x.name,factors:x.factors,line:x.line,factorVariant:x.factorVariant||'',parentSystem:x.parentSystem||''})),
    factors:[],lineage:sire.lineage||'',distance:d.sex==='male'?'仮馬':'',isHomebred:true
   }),
   complete:choices=>evaluate(choices)
  });
  if(rescueReport.candidate)results.push(rescueReport.candidate);
 }
 results.sort(opt66Compare);
 return {scope,results:results.slice(0,3),tests:count+(rescueReport?.checks||0),mares:mareData.eligible,x:0,
  limited:count>=limit||!!rescueReport?.budgetExceeded,rescueChecks:rescueReport?.checks||0,
  message:results.length?'':`母側3代目の9工程で候補を確定できませんでした（初期探索${count}件・再探索${rescueReport?.checks||0}工程検査）。限定探索であり不可能の判定ではありません。`};
}
// v6.7: Maternal DDS is a DIFFERENT dependency DAG from v6.6b DSS.
// Rank the closing mare's father and its Deep-daughter mate first. Unknown
// parent systems are not treated as mismatches, and simulated theory is not
// a game-proven success. No mutation until all nine stages pass validation.
function opt67Find(p,scope){
 const api=window.DabimasMaternalDDS67,theory=currentParentTheory68();
 if(!api?.validateGraph?.().ok||!theory)return {results:[],tests:0,message:'DDS新ルートまたは親系統モジュールが利用できません'};
 const fast=scope==='meihin_fast',poolData=opt10MarePool(p,'meihin');
 const sourceMares=window.DabimasMildDiversity60?.orderCandidates(poolData.pool,theory,{mare:true})||poolData.pool;
 const otherMares=mareRows().filter(m=>opt10Self(m)&&mareRank12(m).value==='名牝');
 const candidateMares=[...sourceMares,...otherMares].filter((r,i,a)=>a.findIndex(x=>key(x.id)===key(r.id))===i);
 const mares=candidateMares.slice(0,parentRegistry68?.observed?(fast?60:96):(fast?20:36));
 const deep=routeSnapshotMember(p.routeDraft?.slots?.g3,p);
 if(!deep||mares.length<6)return {results:[],tests:0,mares:poolData.eligible,message:'DDSルートには6頭以上の名牝と選択した至高3代目種牡馬の実血統が必要です'};
 const anchorNames=new Set(Object.values(p.routeDraft.slots).map(v=>key(splitName(v).name)));
 const wanted=p.goal==='speed'?['短','速','走']:p.goal==='stamina'?['長','中','底']:['短','速','走','長','中'];
 const factorScore=r=>(r?.ancestry||[]).flatMap(x=>x.factors||[]).reduce((v,f)=>v+(wanted.includes(f)?2:0.4),0);
 const allSires68=maleRows().filter(r=>isOwned(r)&&opt10Self(r)&&!anchorNames.has(key(r.name))).map(r=>({r,pre:api.sirePrecheck(r,theory)}));
 const sires=allSires68.filter(x=>x.pre.possible)
  .sort((a,b)=>b.pre.maxInterestingDistinct-a.pre.maxInterestingDistinct||b.pre.matchingRoNe-a.pre.matchingRoNe||Number(!!b.pre.notInteresting)-Number(!!a.pre.notInteresting)||b.pre.known-a.pre.known||factorScore(b.r)-factorScore(a.r)||a.r.id.localeCompare(b.r.id,'ja'))
  .slice(0,fast?28:72);
 let tests=0,invalid=0,checkedOwned=0,checkedPrepared=0;
 const foal=(n,pedigree,sire)=>({id:'__trial67_'+n,name:'逆算仮馬'+n,sex:api.definitions[n-1]?.sex||'male',ancestry:pedigree.rows.filter(r=>r.name).map(r=>({path:r.path,horse:r.name,line:r.line,factors:[...(r.factors||[])],factorVariant:r.factorVariant||'',parentSystem:r.parentSystem||''})),factors:[],lineage:sire.lineage||'',distance:(api.definitions[n-1]?.sex||'male')==='male'?'仮馬':'',isHomebred:true});
 const valid=ped=>ped?.known===31&&!ped.conflicts?.length&&!ped.transmission?.conflicts?.length&&!ped.transmission?.invalid?.length;
 const first=[];
 // v6.8: before a costly 31-slot mating, reject only PROVEN impossibility
 // of matching four paternal systems to Ro/Ne + base-mare S/DS.
 const fixedMareMatching68=one=>{
  const find=k=>(one.mare.ancestry||[]).find(a=>a.path===k)?.horse||'';
  return ['Royal Charger','Nearctic',theory.lookup(find('父'))?.parent||null,theory.lookup(find('母父'))?.parent||null];
 };
 let prunedMatching68=0,prunedInteresting68=allSires68.filter(x=>!x.pre.interestingPossible).length;
 for(const mare of mares){tests++;const ped=getFoalPedigree(deep,mare);if(!valid(ped)){invalid++;continue;}first.push({mare,child:foal(1,ped,deep),ped});}
 const rankVerdict=v=>v?.blocked?0:v?.superPerfect==='成立'?3:v?.perfect==='成立'?2:v?.superPerfect==='未確認'||v?.perfect==='未確認'?1:0;
 const bestPairs=[];
 function pairProbe(sire,prepared=null){
  if(horseSex(sire)!=='male'||!opt10Self(sire))return;
  const pre=api.sirePrecheck(sire,theory);if(!pre.possible){if(!pre.interestingPossible)prunedInteresting68++;return;}
  for(const one of first){
   const early=theory.matching(pre.matching||[null,null,null,null],fixedMareMatching68(one));
   if(early.status==='不成立'){prunedMatching68++;continue;}
   tests++;const closing=getFoalPedigree(sire,one.child);
   if(!valid(closing)){invalid++;continue;}
   const v=theory.inspect(closing),rank=rankVerdict(v);
   if(prepared)checkedPrepared++;else checkedOwned++;
   // A documented failure of perfect and super-perfect must not be
   // disguised as a usable DDS closing mare. UNKNOWN remains provisional.
   if(rank<2)continue; // no provisional UNKNOWN is a completed perfect closing-mare plan
   bestPairs.push({sire,one,closing,theory:v,rank,prepared,evidence:factorScore(sire)+factorScore(one.mare)+Math.max(0,v.evidenceCount||0),pre});
  }
 }
 // Read-only inverse search: select the source sire before optimizing six mares.
 for(const {r} of sires)pairProbe(r);
 bestPairs.sort((a,b)=>b.rank-a.rank||Number(!!b.pre.notInteresting)-Number(!!a.pre.notInteresting)||b.pre.matchingRoNe-a.pre.matchingRoNe||b.evidence-a.evidence||a.sire.id.localeCompare(b.sire.id,'ja'));
 const hasProvenCandidate=bestPairs.some(x=>x.rank>=2);
 // If NO owned sire has a demonstrated perfect/super-perfect result,
 // explore an additional ONE-generation sire (owned sire x meihin).
 // Avoid selecting the extra generation unless it improves theory evidence.
 if(!hasProvenCandidate){
  const basePool=maleRows().filter(r=>isOwned(r)&&opt10Self(r)&&!anchorNames.has(key(r.name)))
   .sort((a,b)=>factorScore(b)-factorScore(a)||a.id.localeCompare(b.id,'ja')).slice(0,fast?12:24);
  const marePool=[...sourceMares,...otherMares].filter((r,i,arr)=>arr.findIndex(x=>key(x.id)===key(r.id))===i).slice(0,fast?8:12);
  const firstForPrepared=first.slice(0,fast?5:8);
  for(const father of basePool){
   for(const m of marePool){tests++;const ped=getFoalPedigree(father,m);
    if(!valid(ped)){invalid++;continue;}
    const candidate={...foal(0,ped,father),id:'__prepared67_'+father.id+'_'+m.id,name:'自家製締め肌父A・仮',sex:'male',distance:'仮馬'};
    const pre=api.sirePrecheck(candidate,theory);if(!pre.possible){if(!pre.interestingPossible)prunedInteresting68++;continue;}
    for(const one of firstForPrepared){
     if(theory.matching(pre.matching||[null,null,null,null],fixedMareMatching68(one)).status==='不成立'){prunedMatching68++;continue;}
     tests++;const closing=getFoalPedigree(candidate,one.child);
     if(!valid(closing)){invalid++;continue;}
     const v=theory.inspect(closing),rank=rankVerdict(v);
     if(rank<2)continue; // no extra birth for UNKNOWN or unsupported theory.
     checkedPrepared++;
     bestPairs.push({sire:candidate,one,closing,theory:v,rank,evidence:factorScore(candidate)+factorScore(one.mare)+(v.evidenceCount||0),
      pre,prepared:{fatherId:father.id,motherId:m.id,pedigree:ped,horse:candidate}});
    }
   }
  }
 }
 bestPairs.sort((a,b)=>b.rank-a.rank||Number(!!a.prepared)-Number(!!b.prepared)||Number(!!b.pre.notInteresting)-Number(!!a.pre.notInteresting)||b.pre.matchingRoNe-a.pre.matchingRoNe||b.evidence-a.evidence||a.sire.id.localeCompare(b.sire.id,'ja'));
 const uniquePairs=[],seenSires=new Map();
 for(const pair of bestPairs){const k=key(pair.sire.id);if((seenSires.get(k)||0)>=2)continue;
  seenSires.set(k,(seenSires.get(k)||0)+1);uniquePairs.push(pair);if(uniquePairs.length>=(fast?30:80))break;}
 const results=[];
 for(let seed=0;seed<uniquePairs.length;seed++){
  const pair=uniquePairs[seed];let made=false;
  for(let salt=0;salt<(fast?2:3)&&!made;salt++){
   const outputs={1:pair.one.child,2:foal(2,pair.closing,pair.sire)},choices={1:pair.one.mare.id},used=new Set([key(pair.one.mare.id)]);
   let ok=true;
   for(const d of api.definitions.slice(2,7)){
    const sire=d.sireSlot?routeSnapshotMember(p.routeDraft.slots[d.sireSlot],p):outputs[d.sireStep];
    let chosen=null;
    if(!sire){ok=false;break;}
    const start=(seed*7+salt*11+d.n*5)%mares.length;
    for(let i=0;i<mares.length;i++){
     const mare=mares[(start+i)%mares.length];if(used.has(key(mare.id)))continue;
     tests++;const ped=getFoalPedigree(sire,mare);
     if(valid(ped)){chosen={mare,ped};break;}invalid++;
    }
    if(!chosen){ok=false;break;}
    used.add(key(chosen.mare.id));choices[d.n]=chosen.mare.id;outputs[d.n]=foal(d.n,chosen.ped,sire);
   }
   if(!ok)continue;
   tests++;const lastSire=getFoalPedigree(outputs[4],outputs[7]);if(!valid(lastSire))continue;
   outputs[8]=foal(8,lastSire,outputs[4]);
   tests++;const final=getFoalPedigree(outputs[8],outputs[2]);if(!valid(final))continue;
   const xId=pair.sire.id,c=opt10Trial(p,choices,xId,pair.prepared?pair.sire:null);
   if(!c||c.matches!==3||!api.validateFinal(c.full,p.routeDraft.slots,Object.fromEntries(['g3','g4','g5'].map(k=>[k,routeSnapshotMember(p.routeDraft.slots[k],p)]))).ok)continue;
   c.theory66=pair.theory;c.maternal67={closingStep:2,gameVerified:false,ownedSire:!pair.prepared,checkedOwned,checkedPrepared};
   c.xPrep=pair.prepared||null;c.xResearchFactors=pair.sire.factors||[];c.xSearchCount=sires.length;results.push(c);made=true;
  }
  if(results.length>=(fast?6:12))break;
 }
 results.sort((a,b)=>opt66Compare(a,b)||Number(!!a.xPrep)-Number(!!b.xPrep));
 return {scope,results:results.slice(0,3),tests,mares:poolData.eligible,x:sires.length,limited:true,
  checkedOwned,checkedPrepared,invalid,prunedMatching68,prunedInteresting68,parentEvidence68:parentRegistry68?.observed||0,message:results.length?'':`DDS配置は候補を特定できませんでした。既存種牡馬${sires.length}頭、締め肌父×至高3代目直仔牝馬${checkedOwned+checkedPrepared}組を部分探索。DSS旧ルートを自動試行します。`};
}
// v6.9: sire-first eight-system reverse search (with optional ONE-birth sire
// and ONE-birth foundation mare). Unlike the legacy search, no top-12 mare
// truncation occurs before inverse parent-line matching. The final pedigree,
// early-cross guard, sex graph, and saved 31-slot structure remain mandatory.
function opt69Find(p,scope,inverseMemo79=null,inverseStats79=null){return withParentIndex166(()=>opt69FindImpl166(p,scope,inverseMemo79,inverseStats79));}
function opt69FindImpl166(p,scope,inverseMemo79=null,inverseStats79=null){
 const api=window.DabimasMaternalDDS67,inv=window.DabimasInverseMild69,theory=currentParentTheory68();
 if(!api?.validateGraph?.().ok||!inv||!theory||!parentRegistry68?.observed)
  return {results:[],tests:0,message:'v6.9逆算探索にはpa親系統付き公開CSVが必要です。データ管理で添付mydata.csvを読み込んでください。'};
 const center=routeSnapshotMember(p.routeDraft?.slots?.g3,p);
 const fixed=inv.fixedFromAnchor(center,theory);
 if(!fixed.ready)return {results:[],tests:0,gameVerified:false,
  message:'至高3代目の種牡馬 '+(center?.id||'未収録')+' の親系統（父・母父）が不足：'+fixed.missing.join('・')+'。未確認の系統は推測せず、完璧判定に使いません。'};
 const mares=mareRows().filter(m=>opt10Self(m)&&mareRank12(m).value==='名牝');
 const anchorNames=new Set(Object.values(p.routeDraft.slots).map(v=>key(splitName(v).name)));
 const owned=maleRows().filter(r=>isOwned(r)&&opt10Self(r)&&!anchorNames.has(key(r.name)));
 if(!center||!mares.length||!owned.length)return {results:[],tests:0,message:'至高の中心種牡馬・所持種牡馬・名牝のいずれかが不足しています'};
 const wanted=p.goal==='speed'?['短','速','走']:p.goal==='stamina'?['長','中','底']:['短','速','走','長','中','底'];
 const factorScore=r=>(r?.ancestry||[]).flatMap(a=>window.DabimasMildFactorIntegrity152?.factorRecord(a)||[]).reduce((n,f)=>n+(wanted.includes(f)?2:0.4),0);
 // v7.9: two DDS layouts often differ ONLY in g4/g5 order.  Their
 // closing-mare inverse index is identical (same exclusions, owned sires,
 // published mares and goal). Reuse it within this one button click ONLY.
 // No persistent memo: importing a new CSV or changing acquired sires must
 // take effect on the very next search.
 const exclusions=Object.values(p.routeDraft.slots).map(id=>splitName(id).name);
 const memoKey=JSON.stringify([scope,p.goal||'balance',fixed.values,2,[...new Set(exclusions.map(x=>key(x)))].sort()]);
 let inverse=inverseMemo79?.get(memoKey);
 if(inverse){if(inverseStats79)inverseStats79.hits++;}
 else{
  // v8.9: reserve a SECOND finite verification window only for cases where
  // the first ranked window yields no complete 31-slot pedigree. Do not run
  // another 315 x 62 precheck; reuse the one search and its diversified order.
  const primaryLimit=scope==='meihin_fast'?100:260;
  const rescueLimit=scope==='meihin_fast'?60:120;
  inverse=inv.search({ownedSires:owned,mares,theory,score:factorScore,excludeNames:exclusions,
   fixedMareLines:fixed.values,limit:primaryLimit+rescueLimit,maxAdditionalBirths:2});
  inverseMemo79?.set(memoKey,inverse);
  if(inverseStats79)inverseStats79.misses++;
 }
 let tests=inverse.stats?.precheckedPrepared||0,invalid=0,theoryRejected=0;
 const reject88={preparedSire31:0,preparedMare31:0,missingParents:0,directDaughter31:0,closingMare31:0,closingTheory:0,supportMare31:0,supportNotFound:0,parentChain31:0,finalFoal31:0,anchorPositions:0,recipesTried:0,completeCandidates:0};
 const foal=(n,pedigree,sire,sex=api.definitions[n-1]?.sex||'male')=>({id:'__trial69_'+n,name:'逆算仮馬'+n,sex,ancestry:pedigree.rows.filter(r=>r.name).map(r=>({path:r.path,horse:r.name,line:r.line,factors:[...(r.factors||[])],factorVariant:r.factorVariant||'',parentSystem:r.parentSystem||''})),factors:[],lineage:sire.lineage||'',distance:sex==='male'?'仮馬':'',isHomebred:true});
 const valid=ped=>ped?.known===31&&!ped.conflicts?.length&&!ped.transmission?.conflicts?.length&&!ped.transmission?.invalid?.length&&window.DabimasMildFactorIntegrity152.audit(ped.rows).available;
 const results=[],seen=new Set(),supportSignatures=new Set();
 // v153: retain one representative per validated theory/route lane.
 const lane153=window.DabimasMildLane153?.create((a,b)=>window.DabimasMildFinish610?.compare(a,b,p.goal)||0,p.goal);
 // v105: track only successful complete pedigrees, not unverified eight-line prechecks.
 const completeFatherFamilies105=new Set();
 const candidateFatherFamilies105=new Set();
 const primaryLimit=scope==='meihin_fast'?100:260;
 const rescueLimit=scope==='meihin_fast'?60:120;
 const offered=inverse.candidates.length;
 let rescueInspected=0;
 const grade3Families128=new Set();
 let primaryGrade3Families128=0;
 let bestTheoryGrade=0; // v9.0: 2=perfect precheck, 3=super-perfect precheck
 let gradeAtPrimaryEnd=0;
 let rescueTrigger='第2枠は未使用';
 const completeLimit=scope==='meihin_fast'?10:20;
 for(let recipeIndex=0;recipeIndex<offered;recipeIndex++){
  // v9.0: a perfect-only first window is NOT grounds for stopping before
  // the separately budgeted super-perfect alternatives. All comparisons
  // remain document prechecks, not game confirmations.
  if(recipeIndex===primaryLimit){
   gradeAtPrimaryEnd=bestTheoryGrade;
   primaryGrade3Families128=grade3Families128.size;
   rescueTrigger=bestTheoryGrade===3?'第1枠で超完璧候補を確認（別父系の不足も検査）':
    bestTheoryGrade===2?'第1枠で完璧候補のみ（超完璧を追加探索）':'第1枠で完成候補なし（追加探索）';
  }
  if(!(window.DabimasMildRescue128?.shouldInspect?.({
   index:recipeIndex,bestGrade:bestTheoryGrade,grade3Families:grade3Families128.size,
   availableFamilies:inverse.stats?.diverseSireFamilies||0,primary:primaryLimit,reserve:rescueLimit,
   diversityReserve:scope==='meihin_fast'?40:60,targetFamilies:3}) ??
   (typeof inv.shouldInspect90==='function'?inv.shouldInspect90(recipeIndex,bestTheoryGrade,primaryLimit,rescueLimit):
   (recipeIndex>=0&&recipeIndex<primaryLimit+rescueLimit&&(recipeIndex<primaryLimit||bestTheoryGrade<3)))))break;
  // v105: filling the retention cap is NOT a reason to skip later fathers.
  const recipe=inverse.candidates[recipeIndex];
  candidateFatherFamilies105.add(String(recipe.sirePrep?.fatherId||recipe.sireId||'未確認'));
  if(recipeIndex>=primaryLimit)rescueInspected++;
  reject88.recipesTried++;
  const father=recipe.sirePrep?findParentHorse(recipe.sirePrep.fatherId):findParentHorse(recipe.sireId);
  const mother=recipe.sirePrep?findParentHorse(recipe.sirePrep.motherId):null;
  let xPrep=null,sire=father,prepTheory=null;
  if(recipe.sirePrep){tests++;const ped=getFoalPedigree(father,mother);if(!valid(ped)){invalid++;reject88.preparedSire31++;continue;}
   prepTheory=theory.inspect(ped);if(prepTheory?.blocked){invalid++;reject88.preparedSire31++;continue;}
   sire={...foal(0,ped,father,'male'),id:'__prep_sire69_'+recipe.sirePrep.fatherId+'_'+recipe.sirePrep.motherId,name:'自家製締め肌父・仮'};
   xPrep={...recipe.sirePrep,pedigree:ped,horse:sire};
  }
  const baseFather=recipe.basePrep?findParentHorse(recipe.basePrep.fatherId):null;
  const baseMother=recipe.basePrep?findParentHorse(recipe.basePrep.motherId):null;
  let marePrep=null,base=recipe.baseMareId?findParentHorse(recipe.baseMareId):null;
  if(recipe.basePrep){tests++;const ped=getFoalPedigree(baseFather,baseMother);if(!valid(ped)){invalid++;reject88.preparedMare31++;continue;}
   base={...foal(0,ped,baseFather,'female'),id:'__prep_mare69_'+recipe.basePrep.fatherId+'_'+recipe.basePrep.motherId,name:'自家製・至高3代目基礎牝・仮',distance:''};
   marePrep={...recipe.basePrep,pedigree:ped,horse:base};
  }
  if(!sire||!base){reject88.missingParents++;continue;}
  tests++;const ped1=getFoalPedigree(center,base);if(!valid(ped1)){invalid++;reject88.directDaughter31++;continue;}
  const direct=foal(1,ped1,center,'female');
  tests++;const closing=getFoalPedigree(sire,direct);if(!valid(closing)){invalid++;reject88.closingMare31++;continue;}
  const closingTheory=theory.inspect(closing);
  const theoryGrade=closingTheory?.superPerfect==='成立'?8:closingTheory?.perfect==='成立'?7:0;
  // Never use the eight-lineage shortcut alone as game/theory confirmation.
  if(theoryGrade<7||theoryGrade!==recipe.distinct){theoryRejected++;reject88.closingTheory++;continue;}
  // Save at most the bounded amount of grade-7 evidence. Still inspect
  // later recipes, as one may be a verified 31-slot grade-8 challenger.
  if(!lane153&&theoryGrade===7&&results.length>=completeLimit&&results.every(t=>opt66TheoryRank(t)>2))continue;
  const sireKey=recipe.sireId||recipe.sireName;
  // Diversity across candidate sire recipes: preserve alternatives for factor/cross assessment.
  const signature=[sireKey,base.id].join('|');if(seen.has(signature))continue;seen.add(signature);
  const makeMore=(seed,salt)=>{
   const outputs={1:direct,2:foal(2,closing,sire,'female')},choices={1:base.id};
   const used=new Set([key(recipe.baseMareId||recipe.baseName)]);
   for(const def of api.definitions.slice(2,7)){
    const dad=def.sireSlot?routeSnapshotMember(p.routeDraft.slots[def.sireSlot],p):outputs[def.sireStep];
    if(!dad)return null;
    // At this point select only 4/5-generation supporting mares; exact rank
    // can be improved later, but never substitute an unverified pedigree.
    const start=(seed*13+salt*17+def.n*7)%mares.length;let match=null;
    for(let j=0;j<mares.length;j++){
     const m=mares[(start+j)%mares.length];if(used.has(key(m.id)))continue;
     tests++;const ped=getFoalPedigree(dad,m);
     if(valid(ped)){match={m,ped};break;}invalid++;reject88.supportMare31++;
    }
    if(!match){reject88.supportNotFound++;return null;}
    used.add(key(match.m.id));choices[def.n]=match.m.id;outputs[def.n]=foal(def.n,match.ped,dad);
   }
   tests++;const ped8=getFoalPedigree(outputs[4],outputs[7]);if(!valid(ped8)){reject88.parentChain31++;return null;}
   outputs[8]=foal(8,ped8,outputs[4]);tests++;const full=getFoalPedigree(outputs[8],outputs[2]);if(!valid(full)){reject88.finalFoal31++;return null;}
   // Re-evaluate via the same route/lineage validation as saved production.
   const trial=opt10Trial(p,choices,sire.id,xPrep?sire:null,marePrep?{1:base}:null);
   if(!trial||trial.matches!==3||!api.validateFinal(trial.full,p.routeDraft.slots,Object.fromEntries(['g3','g4','g5'].map(k=>[k,routeSnapshotMember(p.routeDraft.slots[k],p)]))).ok){reject88.anchorPositions++;return null;}
   trial.theory66=closingTheory;trial.xPrep=xPrep;trial.marePrep=marePrep;
   trial.prepSireTheory=prepTheory?{perfect:prepTheory.perfect,superPerfect:prepTheory.superPerfect,gameVerified:false}:null;
   trial.maternal67={closingStep:2,gameVerified:false,ownedSire:!xPrep,preparedMare:!!marePrep,sourceEight:recipe.distinct};
   trial.xSearchCount=inverse.stats.ownedEightEligible+inverse.stats.preparedEightEligible;
   trial.additionalBirths=recipe.additionalBirths;
   trial.closingSireFamily105=String(recipe.sirePrep?.fatherId||recipe.sireId||'未確認');
   return trial;
  };
  for(let salt=0;salt<2;salt++){
   const trial=makeMore(recipeIndex,salt);if(trial){
    const supportKey=JSON.stringify([signature,trial.choices]);
    if(supportSignatures.has(supportKey))continue;supportSignatures.add(supportKey);
    reject88.completeCandidates++;
    lane153?.observe(trial);
    const grade=opt66TheoryRank(trial);
    bestTheoryGrade=Math.max(bestTheoryGrade,grade);
    if(grade===3)grade3Families128.add(String(trial.closingSireFamily105||'未確認').normalize('NFKC'));
    completeFatherFamilies105.add(trial.closingSireFamily105);
    const retained=typeof inv.retainDiverse105==='function'?
     inv.retainDiverse105(results,trial,completeLimit,opt66TheoryRank,x=>x.closingSireFamily105,
      (a,b)=>window.DabimasMildFinish610?.compare(a,b,p.goal)||0):
     (typeof inv.retainStrongest90==='function'?inv.retainStrongest90(results,trial,completeLimit,opt66TheoryRank):
      [...results,trial].sort((a,b)=>opt66TheoryRank(b)-opt66TheoryRank(a)).slice(0,completeLimit));
    results.splice(0,results.length,...retained);
   }
  }
 }
 // v6.10: The earlier DDS search picked the FIRST valid supporting mares.
 // Keep the confirmed closing sire+Deep mare fixed, then rerun the COMPLETE
 // nine-step pedigree for bounded same-generation swaps at steps 3..7.
 // No added births, no changed Deep variants, and no provisional theory.
 const finish610=window.DabimasMildFinish610;
 if(finish610?.optimize){
  results.sort((a,b)=>finish610.compare(a,b,p.goal)||opt66Compare(a,b));
  for(let i=0;i<Math.min(results.length,scope==='meihin_fast'?2:3);i++){
   const starting=results[i];
   const refinement=finish610.optimize({initial:starting,mares,goal:p.goal,
    maxTests:scope==='meihin_fast'?35:70,steps:isMaternalDDS67(p)&&!starting.marePrep?[1,3,4,5,6,7]:[3,4,5,6,7],projectDDS:isMaternalDDS67(p),
    evaluate:choices=>{
     const replacement=opt10Trial(p,choices,starting.xId,
      starting.xPrep?.horse||null,starting.marePrep?{1:starting.marePrep.horse}:null);
     if(!replacement||replacement.matches!==3)return null;
     const verified=api.validateFinal(replacement.full,p.routeDraft.slots,
      Object.fromEntries(['g3','g4','g5'].map(k=>[k,routeSnapshotMember(p.routeDraft.slots[k],p)])));
     if(!verified.ok)return null;
     const inspected=theory.inspect(replacement.closingPed);
     if(inspected.blocked||inspected.superPerfect!==starting.theory66?.superPerfect||
        inspected.perfect!==starting.theory66?.perfect)return null;
     replacement.theory66=inspected;
     replacement.xPrep=starting.xPrep||null;replacement.marePrep=starting.marePrep||null;
     replacement.prepSireTheory=starting.prepSireTheory||null;
     replacement.additionalBirths=starting.additionalBirths;
     replacement.maternal67=starting.maternal67;
     replacement.xSearchCount=starting.xSearchCount;replacement.closingSireFamily105=starting.closingSireFamily105;
     lane153?.observe(replacement); // v161: retain validated single-step alternatives, even if not local winner
     return replacement;
    }});
   if(refinement?.audit){results[i]=refinement.winner;
    results[i].finish610=refinement.audit;
    tests+=refinement.audit.tests||0;}
  }
 }
 // v7.1: 1-at-a-time substitutions can miss a valid/stronger pedigree
 // that needs TWO supporting mares changed together (e.g. a cross conflict
 // disappears only after replacing both). This is bounded, validated,
 // and never relaxes the closing-mare grade or the 31 ancestral slots.
 const efficiency71=window.DabimasMildEfficiency71;
 if(finish610?.metric&&efficiency71?.improve){
  results.sort((a,b)=>finish610.compare(a,b,p.goal)||opt66Compare(a,b));
  for(let i=0;i<Math.min(results.length,scope==='meihin_fast'?1:2);i++){
   const original=results[i];
   const two=efficiency71.improve({initial:original,mares,goal:p.goal,
    maxTests:scope==='meihin_fast'?26:50,refiner:finish610,projectDDS:isMaternalDDS67(p),steps:isMaternalDDS67(p)&&!original.marePrep?[1,3,4,5,6,7]:[3,4,5,6,7],
    evaluate:choices=>{
     const candidate=opt10Trial(p,choices,original.xId,
      original.xPrep?.horse||null,original.marePrep?{1:original.marePrep.horse}:null);
     if(!candidate||candidate.matches!==3)return null;
     const anchors=Object.fromEntries(['g3','g4','g5'].map(k=>[k,routeSnapshotMember(p.routeDraft.slots[k],p)]));
     if(!api.validateFinal(candidate.full,p.routeDraft.slots,anchors).ok)return null;
     const inspected=theory.inspect(candidate.closingPed);
     if(inspected.blocked||inspected.superPerfect!==original.theory66?.superPerfect||
        inspected.perfect!==original.theory66?.perfect)return null;
     candidate.theory66=inspected;candidate.xPrep=original.xPrep||null;
     candidate.marePrep=original.marePrep||null;
     candidate.prepSireTheory=original.prepSireTheory||null;
     candidate.additionalBirths=original.additionalBirths;
     candidate.maternal67=original.maternal67;
     candidate.xSearchCount=original.xSearchCount;candidate.closingSireFamily105=original.closingSireFamily105;
     candidate.finish610=original.finish610||null;
     lane153?.observe(candidate); // v161: retain validated pair alternatives
     return candidate;
    }});
   results[i]=two.winner;
   if(two.audit)results[i].efficiency71=two.audit;
   tests+=two.audit?.tested||0;
  }
 }
 // v96: revisit the prepared closing-sire's PUBLIC father.  A factor-variant
 // swap is never a text replacement in a saved pedigree: the prep sire and
 // all nine subsequent matings are recomputed from the actual alternate horse.
 // This is limited to DDS prepared sire candidates; it does not silently
 // change the three fixed Shiko variants or mutate existing saved plans.
 const variant96=window.DabimasMildVariants96;
 if(variant96?.optimize){
  const ownedVariants=maleRows().filter(r=>isOwned(r)&&opt10Self(r));
  const members96=Object.fromEntries(['g3','g4','g5'].map(k=>[k,routeSnapshotMember(p.routeDraft.slots[k],p)]));
  for(let i=0;i<results.length;i++){
   const original=results[i];if(!original?.xPrep?.fatherId||!original?.xPrep?.motherId)continue;
   const parent=findParentHorse(original.xPrep.fatherId),mare=findParentHorse(original.xPrep.motherId);
   if(!parent||!mare)continue;
   const check=variant96.optimize({current:original,originalSire:parent,owned:ownedVariants,goal:p.goal,
    rights:id=>state.owned[key(id)]?.rights||0,metric:finish610?.metric,maxVariants:12,
    evaluate:alternative=>{
     if(!isOwned(alternative)||!variant96.equivalent(parent,alternative))return null;
     const preparedPed=getFoalPedigree(alternative,mare);tests++;
     if(!valid(preparedPed))return null;
     const preparedHorse={...foal(0,preparedPed,alternative,'male'),id:original.xPrep.horse.id,
      name:original.xPrep.horse.name};
     const newTrial=opt10Trial(p,original.choices,original.xId,preparedHorse,
      original.marePrep?{1:original.marePrep.horse}:null);tests++;
     if(!newTrial||newTrial.matches!==3||!valid(newTrial.full)||!valid(newTrial.closingPed)||
        !api.validateFinal(newTrial.full,p.routeDraft.slots,members96).ok)return null;
     const inspected=theory.inspect(newTrial.closingPed);
     if(inspected.blocked||inspected.perfect!==original.theory66?.perfect||
        inspected.superPerfect!==original.theory66?.superPerfect||
        opt66TheoryRank({...newTrial,theory66:inspected})<2)return null;
     if(window.DabimasMildSiblings95?.inspect?.({plan:p,pedigree:newTrial.full})?.blocked)return null;
     const preparedVerdict=theory.inspect(preparedPed);
     if(preparedVerdict?.blocked)return null;
     newTrial.theory66=inspected;
     newTrial.xPrep={...original.xPrep,fatherId:alternative.id,pedigree:preparedPed,horse:preparedHorse};
     newTrial.marePrep=original.marePrep||null;
     newTrial.prepSireTheory={perfect:preparedVerdict?.perfect||'未確認',
      superPerfect:preparedVerdict?.superPerfect||'未確認',gameVerified:false};
     newTrial.additionalBirths=original.additionalBirths;
     newTrial.maternal67=original.maternal67;
     newTrial.xSearchCount=original.xSearchCount;newTrial.closingSireFamily105=original.closingSireFamily105;
     newTrial.finish610=original.finish610||null;
     newTrial.efficiency71=original.efficiency71||null;
     lane153?.observe(newTrial); // v161: retain validated variant alternatives
     return newTrial;
    }});
   results[i]=check.winner;
   if(check.audit)results[i].variant96=check.audit;
  }
 }
 results.sort((a,b)=>finish610?.compare(a,b,p.goal)||opt66TheoryRank(b)-opt66TheoryRank(a)||a.additionalBirths-b.additionalBirths||opt66Compare(a,b));
 // v8.5: do not discard the prepared-sire challenger AGAIN when the small
 // finalist cap is reached. At least one documented equal-or-better-theory
 // one-birth recipe must reach the final 31-slot quality comparison.
 let finalists=results.slice(0,4);
 const directBest=results.find(x=>(x.additionalBirths||0)===0);
 const challenger=directBest&&results.find(x=>x.xPrep&&!x.marePrep&&x.additionalBirths===1&&
  opt66TheoryRank(x)>=opt66TheoryRank(directBest));
 if(challenger&&finalists.length>=2&&!finalists.includes(challenger))finalists[finalists.length-1]=challenger;
 const retained153=lane153?.finish([...finalists,...results.filter(x=>!finalists.includes(x))],finalists.length);
 if(retained153)finalists=retained153.results;

 const notReviewed=Math.max(0,offered-reject88.recipesTried);
 const outsideShortlist=Math.max(0,(inverse.stats.ranked||0)-offered);
 const perfectCandidates=results.filter(x=>opt66TheoryRank(x)===2).length;
 const superPerfectCandidates=results.filter(x=>opt66TheoryRank(x)===3).length;
 if(rescueTrigger==='第2枠は未使用')rescueTrigger=bestTheoryGrade===3?'第1枠で超完璧候補を確認（追加不要）':
  '第1枠を最後まで検査する前に候補リストを使い切り';
 if(reject88.recipesTried<primaryLimit){primaryGrade3Families128=grade3Families128.size;gradeAtPrimaryEnd=bestTheoryGrade;}
 const rescue128=window.DabimasMildRescue128?.snapshot?.({offered,inspected:reject88.recipesTried,
  primary:primaryLimit,reserve:rescueLimit,diversityReserve:scope==='meihin_fast'?40:60,
  availableFamilies:inverse.stats?.diverseSireFamilies||0,primaryGrade3Families:primaryGrade3Families128,
  grade3Families:grade3Families128.size,primaryGrade:gradeAtPrimaryEnd,finalGrade:bestTheoryGrade,
  prechecked:inverse.stats?.ranked||0})||null;
 const coverage89={version:90,gameVerified:false,primaryLimit,rescueLimit,rescue128,
  rescueTrigger,gradeAtPrimaryEnd,bestTheoryGrade,perfectCandidates,superPerfectCandidates,completeLimit,lane153:retained153?.audit||null,
  precheckRecipes:inverse.stats.ranked||0,offered,inspected:reject88.recipesTried,
  rescueInspected,completeCandidates:reject88.completeCandidates,
  fatherFamiliesInspected105:candidateFatherFamilies105.size,
  fatherFamiliesCompleted105:completeFatherFamilies105.size,
  fatherFamiliesFinal105:new Set(finalists.map(x=>x.closingSireFamily105||x.xId||'')).size,
  fatherExamples105:[...completeFatherFamilies105].slice(0,8),
  retentionPolicy105:'同じ理論・追加工程数の範囲で別の締め肌父を比較枠に残す（探索上限あり）',
  notReviewed,
  outsideShortlist,exhaustive:outsideShortlist===0&&notReviewed===0,
  stopReason:results.length?(rescueInspected?'第2枠まで比較して完成候補を発見':'第1検査枠で完成候補を発見'):
   (outsideShortlist+notReviewed?'限定探索内に完成候補なし':'公開データ上の今回の全事前レシピを調査'),
  caveat:'親系統の事前条件・31枠の公開血統・締め肌理論の一次判定。ゲーム内成立や強さの保証ではありません。'};
 return {scope,results:finalists,tests,mares:mares.length,x:inverse.stats.ownedEightEligible,
  limited:!coverage89.exhaustive,coverage89,
  inverse69:{...inverse.stats,invalid,theoryRejected,rejectReasons88:reject88,coverage89},centerParentLines:{anchorId:center.id,values:[...fixed.values],missing:[],gameVerified:false},parentEvidence68:parentRegistry68.observed,
  message:results.length?'':`8枠逆算では公開血統上の完璧・超完璧の一次条件を満たす完成9工程を見つけられませんでした。種牡馬1代仕込み事前候補${inverse.stats.preparedEightEligible}組・31枠詳細検査${reject88.recipesTried}案（2段目${rescueInspected}案）、検査枠外${outsideShortlist+notReviewed}案。種側・肌側それぞれ1代までの限定探索です。候補なしは配合不可能の証明ではありません。`};
}

// Persist the optional one-birth father as a separate draft horse BEFORE the
// normal nine-step DAG. Its parents and all 31 sire ancestors stay attached.
// Called only inside the existing atomic stagingAuto21 transaction.
function mild67StagePreparation(plan,prep,sex='male'){
 const sire=findParentHorse(prep.fatherId),mare=findParentHorse(prep.motherId);
 if(!sire||!mare||!isOwned(sire)||horseSex(sire)!=='male'||horseSex(mare)!=='female'||!opt10Self(sire)||!opt10Self(mare))
  return {error:'1代仕込みの父母または所持状態に不整合があります'};
 const ped=getFoalPedigree(sire,mare);
 if(ped.known!==31||ped.conflicts.length||ped.transmission?.conflicts?.length)return {error:'1代仕込み馬の31枠が矛盾'};
 // v7.5: An already PRODUCED real horse with the exact same parents, sex,
 // all 31 pedigree rows and (for a sire) observed personal factors can
 // replace this prerequisite. The real record is NEVER overwritten.
 const reuse75=window.DabimasMildPrepReuse75?.pick(state.homebreds,{
  fatherId:sire.id,motherId:mare.id,sex,rows:ped.rows,lineage:sire.lineage||'',
  excludeIds:Object.values(chain09Data(plan).outputs||{})
 },window.DabimasReuse50?.signature);
 if(reuse75){const existing=state.homebreds.find(h=>key(h.id)===key(reuse75.id));
  if(existing)return {horse:existing,reused:true,reuseAudit:reuse75};}
 // Multiple plans may share the same title and use the same prepared sire.
 // Keep legacy draft IDs untouched; allocate a new unique provisional name.
 // The ID must be chosen BEFORE linking it into the nine-step plan.
 const short=String(plan.title||'DDS').replace(/[^\p{L}\p{N}ー]/gu,'').slice(0,12)||'DDS';
 const role=sex==='female'?'至高3代目基礎牝':'締め肌父';
 let index=1,name,id;
 do {name=`${short}・${role}仕込み・仮${index++}`;id=homeId(name);}
 while(state.homebreds.some(h=>key(h.id)===key(id)));

 const rec={id,name,sex,mode:'draft',sp:'',st:'',factors:[],lineage:sire.lineage||'',lineageAssumed:!!sire.lineage,
  fatherId:sire.id,motherId:mare.id,ancestry:ped.rows.filter(r=>r.name).map(r=>({path:r.path,horse:r.name,factors:[...(r.factors||[])],line:r.line||'',factorVariant:r.factorVariant||'',parentSystem:r.parentSystem||''})),
  planId:plan.id,stepNo:null,mild67Prep:true,createdAt:nowISO(),updatedAt:nowISO(),note:sex==='female'?'v6.9：至高3代目直仔牝馬の基礎牝を所持種牡馬×名牝で1代仕込む未生産の仮馬。':'v6.9：締め肌の父を所持種牡馬×名牝で1代仕込む未生産の仮馬。'};
 state.homebreds.push(rec);return {horse:rec};
}

function opt10Sort(a,b){
 // Full specified positions first, then a research sorting index, then fewer early overlaps.
 return b.matches-a.matches||b.idx-a.idx||(window.DabimasMildDiversity60?.compareAtTie(a.diversity60,b.diversity60)||0)||a.risk-b.risk||a.extra.length-b.extra.length;
}
function opt10UniqueKey(t){return OPT10_MARE_STEPS.map(n=>key(t.choices[n])).join('|')+'|'+key(t.xId);}
function opt10Find(p,scope){return withParentIndex166(()=>opt10FindImpl166(p,scope));}
function opt10FindImpl166(p,scope){
 const fast=scope==='meihin_fast';
 const mares=opt10MarePool(p,fast?'meihin':scope),x=opt10XPool(p),ch=chain09Data(p);
 if(fast){
  // Small, deterministic shortlist; favorites are preferred, but never overwrite saved flags.
  mares.pool=window.DabimasMildDiversity60?.orderCandidates(mares.pool,currentParentTheory68(),{mare:true,favorites:Object.fromEntries(mares.pool.map(r=>[r.id,!!state.mareFavorites[key(r.id)]]))})||mares.pool;
  mares.pool=mares.pool.slice(0,12);
  x.pool=(window.DabimasMildDiversity60?.orderCandidates(x.pool,currentParentTheory68())||x.pool).slice(0,8);
 }
 const obstacles=[];
 if(!mares.pool.length)obstacles.push('対象ランクで血統15枠の揃った繁殖牝馬が見つかりません。名牝の区分を繁殖牝馬タブで確認・登録するか、探索範囲を変更してください。');
 if(!x.pool.length)obstacles.push('血統が揃う所持種牡馬Xがありません。所持チェックを確認してください。');
 if(obstacles.length)return {scope,results:[],tests:0,mares:mares.eligible,x:x.eligible,message:obstacles.join(' ')};
 let evalCount=0;const cache=new Map();
 function evaluate(choices,xId){const k=OPT10_MARE_STEPS.map(n=>key(choices[n]||'')).join('|')+'|'+key(xId);if(cache.has(k))return cache.get(k);evalCount++;const r=opt10Trial(p,choices,xId);cache.set(k,r);return r;}
 const options=mares.pool.map(r=>r.id),xopts=x.pool.map(r=>r.id),seeds=[],seen=new Set();
 // Include current choices in the starts without treating them as validated/optimal.
 for(let seed=0;seed<(fast?2:4);seed++){
  const chs={};for(let i=0;i<OPT10_MARE_STEPS.length;i++){
   const n=OPT10_MARE_STEPS[i],chosen=ch.mares[n];
   chs[n]=seed===0&&options.includes(chosen)?chosen:options[(seed*7+i*3)%options.length];
  }
  // avoid selecting identical listed mares for multiple generation steps where possible
  for(let i=0;i<OPT10_MARE_STEPS.length;i++){
   const n=OPT10_MARE_STEPS[i];
   if(OPT10_MARE_STEPS.slice(0,i).some(k=>key(chs[k])===key(chs[n]))){
    chs[n]=options.find(o=>!OPT10_MARE_STEPS.slice(0,i).some(k=>key(chs[k])===key(o)))||chs[n];
   }
  }
  const initialX=seed===0&&xopts.includes(ch.xId)?ch.xId:xopts[seed%xopts.length];
  let best=evaluate(chs,initialX);if(!best)continue;
  let current={choices:{...chs},xId:initialX};
  for(let round=0;round<(fast?1:2);round++){
   for(const n of OPT10_MARE_STEPS){
    let local=best,cid=current.choices[n];
    for(const id of options){
     if(OPT10_MARE_STEPS.some(other=>other!==n&&key(current.choices[other])===key(id)))continue;
     const test=evaluate({...current.choices,[n]:id},current.xId);
     if(test&&opt10Sort(test,local)<0){local=test;cid=id;}
    }
    current.choices[n]=cid;best=local;
   }
   let local=best,chosen=current.xId;
   for(const id of xopts){const test=evaluate(current.choices,id);if(test&&opt10Sort(test,local)<0){local=test;chosen=id;}}
   current.xId=chosen;best=local;
  }
   // Full X pass for the fixed six-mare slate. This closes the top-28-X
   // omission that could choose a suboptimal Nureyev over owned Lyphard or
   // El Condor Pasa. The six-mare joint search remains bounded.
   let chosen=best,chosenX=current.xId;
   for(const sire of (fast?x.pool:x.all)){const test=evaluate(current.choices,sire.id);
    if(test&&opt10Sort(test,chosen)<0){chosen=test;chosenX=sire.id;}
   }
   current.xId=chosenX;best=chosen;
   // One last mare sweep after X has changed avoids an obviously stale slate.
   for(const n of OPT10_MARE_STEPS){let local=best,cid=current.choices[n];
    for(const id of options){if(OPT10_MARE_STEPS.some(other=>other!==n&&key(current.choices[other])===key(id)))continue;
     const test=evaluate({...current.choices,[n]:id},current.xId);
     if(test&&opt10Sort(test,local)<0){local=test;cid=id;}
    }current.choices[n]=cid;best=local;
   }
   // Score X again under the new slate; no claim of global joint optimality.
   for(const sire of (fast?x.pool:x.all)){const test=evaluate(current.choices,sire.id);
    if(test&&opt10Sort(test,best)<0)best=test;
   }
   if(best){best.xSearchCount=x.all.length;const k=opt10UniqueKey(best);if(!seen.has(k)){seeds.push(best);seen.add(k);}}
 }
 seeds.sort(opt10Sort);
 // v3.2: X is NOT uniquely optimal if other owned X horses tie under the same
 // fixed six-mare slate. Evaluate a candidate at the exact same slate and use
 // the existing comparator (including the early-overlap tie-break). These are
 // research-equivalent, NOT proven equivalent game outcomes. Keep the normal
 // selected X and never alter pre-existing saved plans or owner flags.
 for(const result of seeds.slice(0,3)){
  const equivalents=[];
  for(const sire of (fast?x.pool:x.all)){
   const trial=evaluate(result.choices,sire.id);
   if(trial&&opt10Sort(trial,result)===0)equivalents.push(sire.id);
  }
  result.xTieCount=equivalents.length;
  result.xTieIds=equivalents.slice(0,5);
 }
 return {scope,results:seeds.slice(0,3),tests:evalCount,mares:mares.eligible,x:x.eligible,
  message:seeds.length?'':'候補の5代血統が不完全で、最後まで計算できる組み合わせがありません。'};
}
function opt10SaveProposal(p,result,index){
 if(!result||result.matches!==3)return {error:'指定3頭の位置または因子が一致しない候補は保存できません。'};
 const duplicate=JSON.parse(JSON.stringify(p)),now=nowISO();
 duplicate.id=uid();duplicate.createdAt=now;duplicate.updatedAt=now;
 duplicate.title=p.title.replace(/（研究案\d+）$/,'').slice(0,110)+`（研究案${index+1}）`;
 duplicate.status='構想';
 const ch=chain09Data(duplicate);ch.outputs={};ch.mares={...result.choices};ch.xId=result.xId;
 duplicate.routeDraft.xSire=result.xId;
 const x=map.get(key(result.xId));if(x)duplicate.routeDraft.xSireSnapshot={id:x.id,name:x.name,variant:x.variant,lineage:x.lineage,factors:x.factors,ancestry:x.ancestry};
 const slots=duplicate.routeDraft.slots,mares=result.choices;
 const texts=[`${slots.g3} × ${mares[1]} → A1牡`,`A1牡 × ${mares[2]} → A2牡`,`${slots.g4} × ${mares[3]} → B1牡`,`B1牡 × ${mares[4]} → B2牡`,`${slots.g5} × ${mares[5]} → C1牡`,`C1牡 × ${mares[6]} → C2牝`,`${result.xId} × C2牝 → C3牝`,'B2牡 × C3牝 → 最終繁殖牝馬M','A2牡 × M牝 → 公式BC候補'];
 (duplicate.steps||[]).slice(0,9).forEach((s,i)=>{s.cross=texts[i];s.done=false;s.minSP='';s.minST='';s.result='';});
 duplicate.note=(duplicate.note?duplicate.note+'\n':'')+
  `【v1.0研究案】公開血統による暫定比較。SP参考因子群${result.sp}、ST参考因子群${result.st}、SP/ST対象子系統${result.spL}/${result.stL}。真のニトロ、至高成立、SP/ST能力値、繁殖牝馬の所持可否は未確認。`;
 duplicate.research10={createdAt:now,sortIndex:result.idx,summary:{sp:result.sp,st:result.st,spL:result.spL,stL:result.stL,otherCrosses:result.extra.length},sourcePlanId:p.id};
 state.plans.unshift(duplicate);
 if(!persist()){state.plans.shift();return {error:'保存に失敗しました。データ管理でバックアップを確認してください。'};}
 return {id:duplicate.id};
}
function opt10RenderRoot(p){
 if(isMaternal66(p))return '<div class="optimize10"><h3>母側3代目ルートの名牝探索</h3><p class="muted">このルートは自動設計で7頭を同時に選択・保存しました。旧式の6名牝＋補助Xの局所比較は、この別ルートでは利用できません。再計算する場合はホームからマイルド自動設計をご利用ください。</p></div>';
 if(!p.routeDraft?.slots||p.steps?.length<9)return '<div class="optimize10"><h3>v1.0｜繁殖牝馬の配合候補比較</h3><p class="muted">9工程の仮ルートを生成した保存プランで使用できます。</p></div>';
 return `<section class="optimize10" aria-label="研究用配合候補探索"><h3>v1.0｜繁殖牝馬P1〜R2と種牡馬Xの候補を一括比較</h3>
 <p class="muted">現在の9工程を<b>変更せず</b>、公開血統から最終産駒まで仮想計算します。候補を残すときだけ<b>別の保存プラン</b>にします。権利数0の所持種牡馬も含めます。</p>
 <div class="opt10-tools"><label>繁殖牝馬の探索範囲<select id="opt10Scope"><option value="meihin" selected>名牝だけ（確認済み）</option><option value="fav_meihin">研究候補に登録した名牝だけ</option><option value="all">公開繁殖牝馬（ランク制限なし）</option><option value="fav">研究候補に登録した牝馬（ランク制限なし）</option></select></label><button class="btn" id="opt10Run">候補の比較を実行</button></div>
 <p class="muted">名牝判定は過去の公開一覧と、繁殖牝馬タブで手動登録した区分を使用。<b>ランク未確認の牝馬は名牝限定検索に含めません。</b>最新のゲーム内ランクは必要に応じて登録してください。</p>
 <div class="opt10-warning">保存済みの旧研究案は、自動で名牝限定に置き換えません。今回は新規探索のP1〜R2を名牝で絞り込めます。
 これは<b>研究用の部分探索</b>です。ゲームのニトロ計算・特殊な至高成立判定・能力予測式とは異なります。繁殖牝馬を実際に所持しているか、入手できるかは未確認です。因子と子系統の数字が多くても最強馬を保証しません。</div>
 <div id="opt10Result" aria-live="polite"><div class="opt10-empty">「候補の比較を実行」を押すと、上位案を表示します。</div></div></section>`;
}
function opt10RenderResults(data,p){
 if(!data.results.length)return `<div class="opt10-empty">${esc(data.message||'対象がありません。')}</div>`;
 return `<p class="opt10-strip"><b>繁殖牝馬条件：${esc(data.scope==='meihin'?'名牝のみ':data.scope==='fav_meihin'?'登録済み名牝のみ':'ランク制限なし')}</b><br>探索対象：公開牝馬 ${data.mares}頭・所持種牡馬X ${data.x}頭／実際に試算した組み合わせ ${data.tests}通り。候補の一部から絞り込む方式で、全組み合わせの総当たりではありません。</p>
 ${data.results.map((r,i)=>`<article class="opt10-choice"><div class="line between"><strong>研究案 ${i+1}</strong><span class="muted">旧暫定指数 ${r.idx}（有効クロス因子の順位ではありません）</span></div>
 <div class="opt10-grid"><div class="opt10-metric"><b>${r.sp} / ${r.st}</b><small>短・速・走 ／ 長・中 の因子位置数</small></div>
 <div class="opt10-metric"><b>${r.spL} / ${r.stL}</b><small>4〜5代 SP/ST研究対象子系統の位置数</small></div>
 <div class="opt10-metric"><b>${r.matches}/3</b><small>指定3頭の位置・因子一致／追加同名祖先${r.extra.length}件</small></div></div>
 <div class="opt10-pairs">${OPT10_MARE_STEPS.map((n,i)=>`<div><b>${['P1','P2','Q1','Q2','R1','R2'][i]}</b>：${esc(r.choices[n])}</div>`).join('')}<div><b>補助X</b>：${esc(r.xId)}</div><div><b>最終血統</b>：${r.full.known}/31 枠</div></div>
 <details class="details"><summary>因子別・クロスの内訳</summary><div class="metrics">${r.full.factorCounts.map(([f,n])=>chip(`${f} ×${n}`)).join('')}</div><p class="opt10-strip">独立した追加クロス候補：${esc(r.extra.map(x=>`${x.name}（${x.paths.join('/')}）`).join('、')||'なし')}。追加クロスは不成立や有利不利を直接示すものではありません。</p></details>
 <div class="btnrow topgap"><button class="btn small" data-opt10-save="${i}">この研究案を別プランに保存</button></div></article>`).join('')}
 <p class="opt10-strip">指数の計算：目的に応じた指定因子群の位置数と4〜5代の研究対象子系統を重み付けし、近い代での追加同名祖先があれば減点。<b>当アプリ内で案を並べるためだけの任意の指標</b>です。工程1〜7は血統継承が優先、工程8の繁殖牝馬・工程9の本番産駒についてはゲーム内の解析でSP/STを厳選してください。根拠のない数値基準は設定しません。</p>`;
}
function setupOptimizer10(el,p){
 const root=el.querySelector('#routeOptimizer10');if(!root)return;
 root.innerHTML=opt10RenderRoot(p);
 const run=root.querySelector('#opt10Run');if(!run)return;
 let results=[];
 run.onclick=()=>{
  const display=root.querySelector('#opt10Result');display.innerHTML='<p class="opt10-loading">血統候補を比較しています…</p>';
  // Schedule computation for next frame so the progress message is rendered first.
  requestAnimationFrame(()=>setTimeout(()=>{
   try{const data=opt10Find(p,root.querySelector('#opt10Scope').value);results=data.results;display.innerHTML=opt10RenderResults(data,p);}
   catch(e){display.innerHTML=`<div class="opt10-warning">候補比較でエラーが発生しました。${esc(e.message)}</div>`;}
  },0));
 };
 root.addEventListener('click',e=>{
  const btn=e.target.closest('[data-opt10-save]');if(!btn)return;
  const index=Number(btn.dataset.opt10Save),item=results[index];if(!item)return;
  const ok=opt10SaveProposal(p,item,index);
  if(!ok.error){const np=getPlan(ok.id);if(np){np.research10.mareScope=root.querySelector('#opt10Scope').value;np.research10.mareGradesAtSave={...state.mareGrades};persist();}}
  if(ok.error){alert(ok.error);return;}
  showPlanEditor(ok.id);
 });
}




// v1.8: Study-backed decision aid. This is NOT the game's SP/ST/nitro formula.
// Source: 2026-03-15 ふふ牧場 research and 2026-06-30 こーら牧場 BC record.
// Race course and distance govern choice of speed/stamina emphasis.
const BC18_GOALS={
 speed:{name:'短距離・スピード重視',target:'4代目のSP研究対象子系統を優先、走5・中5を目標',factors:['短','速','走','中']},
 balance:{name:'万能・合計能力重視',target:'4代目にSP/ST系統を適切に配分、走5・中5を目標',factors:['短','速','長','走','中']},
 stamina:{name:'中長距離・スタミナ重視',target:'4代目のST研究対象子系統を優先、中4以上を目標',factors:['長','中','底']}
};
function prep18PairWeight(pair,goal='balance'){
 // Tie-breaking/ordering of pair choices ONLY, not an ability estimate.
 const count=f=>pair.factors.filter(x=>x===f).length;
 if(goal==='speed')return count('走')*5+count('短')*4+count('速')*3+count('中')*2+count('雷');
 if(goal==='stamina')return count('中')*5+count('長')*4+count('底')*2+count('走');
 return count('走')*4+count('中')*4+count('速')*3+count('長')*3+count('短')*2+count('底');
}
function prep18SortPairs(items,goal){return [...items].sort((a,b)=>prep18PairWeight(b,goal)-prep18PairWeight(a,goal)||a.name.localeCompare(b.name,'ja')||a.id.localeCompare(b.id,'ja'));}
function prep18Review(t,goal='balance'){
 const cfg=BC18_GOALS[goal]||BC18_GOALS.balance;
 const rows=t.final.rows;
 const countFactor=(d,f)=>rows.filter(r=>r.path.length===d).reduce((n,r)=>n+(r.factors||[]).filter(x=>x===f).length,0);
 const lineCount=(d,set)=>rows.filter(r=>r.path.length===d&&set.has(canonicalLine(r.line))).length;
 const metrics=[
  ['4代目SP研究系統',lineCount(4,BONUS_SPEED)],['4代目ST研究系統',lineCount(4,BONUS_STAMINA)],
  ['5代目SP研究系統',lineCount(5,BONUS_SPEED)],['5代目ST研究系統',lineCount(5,BONUS_STAMINA)]
 ];
 const factorKinds=['短','速','長','走','中','底','雷'];
 const whole=Object.fromEntries(factorKinds.map(f=>[f,countFactor(4,f)+countFactor(5,f)]));
 const summary=['短','速','長','走','中'].map(f=>`<span class="p18-factor">${esc(f)}<b>${whole[f]||0}</b><small>祖先位置数（参考）</small></span>`).join('');
 const badges=metrics.map(([label,count])=>`<div class="r12-metric"><strong>${count}</strong><span>${label}</span></div>`).join('');
 const advice=goal==='speed'? '短距離の実例では、SP優先・雷因子によるST低下を許容した例があります。ただし他の距離では同じ選択が有利とは限りません。':
 goal==='stamina'?'長・中と4代目ST系統を優先。ただし相性・能力の高い肌馬・ゲノム解析を欠かさないでください。':
 'スピードだけでなくSTと合計値を比較。4代目SP/ST系統のバランスと高能力肌馬を優先。';
 return `<div class="p18-review"><h4>v1.8｜公式BC配合研究・目標との照合</h4>
 <p class="r12-foot"><b>${esc(cfg.name)}</b>：${esc(cfg.target)}。${esc(advice)}</p>
 <div class="p18-metrics">${badges}</div>
 <p class="r12-foot"><b>4・5代目の因子位置数（参考）</b>：実際のニトロの数値ではありません。同じ祖先の重複・因名を正しく整理したニトロの確定計算は未実装です。</p>
 <div class="p18-factors">${summary}</div>
 <p class="r12-foot">研究資料ではニトロの目安として短10・速20・長9・走5・中5などが示されていますが、この祖先位置数とは算定方法が違うため、達成判定はしていません。</p>
 <p class="r12-foot">至高成立、因名別の有効クロス、ニトロ、子系統の期待値は<strong>別指標</strong>です。素体の最大値・ゲノム解析と対象BCのコース・距離で最終選定してください。4代目子系統を優先する考え方と走・中の目標は研究者の推奨であり、実ゲームの確定ボーナス値ではありません。</p>
 <details class="r12-details"><summary><b>参考にした上位牧場の配合研究・実践例</b></summary>
 <p class="r12-foot"><a href="https://note.com/huh_ds/n/nda77b134971b" target="_blank" rel="noopener">ふふ牧場：子系統を意識した配合の組み方（2026/3）</a>―4代目に強いボーナス系統、5代目の効き方には不確実性があるという研究。</p>
 <p class="r12-foot"><a href="https://note.com/huh_ds/n/n0eb8a439d3f3" target="_blank" rel="noopener">ふふ牧場：ダビマス備忘録</a>―ニトロの段階・走中因子・肌馬素体・至高条件の検証。</p>
 <p class="r12-foot"><a href="https://note.com/taroimon/n/n869ee61fe6cb" target="_blank" rel="noopener">こーら牧場：第74回公式BC高松宮記念の配合・結果（2026/6）</a>―コースに合わせてSP/ST目標と因子を見直した優勝事例。</p>
 <p class="r12-foot"><a href="https://www.dabimasu.work/entry/2026/06/26/112109" target="_blank" rel="noopener">ぐー牧場：ヒズマジェスティ至高の配合（2026/6）</a>―肌の仕込み、ボーナス子系統、異なるクロス設計の実例。</p>
 </details></div>`;
}

// v1.7: Optional four preliminary broodmares (4 preparatory matings + 9 fixed matings).
// Inserts TWO additional named-stallion crosses without displacing the 3x4x5 anchor.
// Does not claim that a homebred mare herself has factors: only her named sire enters the pedigree.
// All outputs are hypothetical and kept separate from the source plan.
const PREP17_SLOTS=[
 {name:'P1',step:1,side:'父系4代目',path:'SSDS',group:'B',which:'left'},
 {name:'P2',step:2,side:'父系3代目',path:'SDS',group:'A',which:'left'},
 {name:'Q1',step:3,side:'母系5代目',path:'DSSDS',group:'A',which:'right'},
 {name:'R2',step:6,side:'母系5代目',path:'DDDDS',group:'B',which:'right'}
];
function prep17PairChoices(p){
 const anchorNames=new Set(Object.values(p.routeDraft?.slots||{}).map(x=>key(splitName(x).name)));
 const grouped=new Map();
 for(const r of maleRows()){
  if(!isOwned(r)||!r.variant||!Array.isArray(r.factors)||r.factors.length!==3||!(r.ancestry||[]).length||anchorNames.has(key(r.name)))continue;
  const k=key(r.name);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(r);
 }
 const results=[];
 for(const group of grouped.values())for(const a of group)for(const b of group){
  if(key(a.id)===key(b.id)||key(a.variant)===key(b.variant))continue;
  const factors=[...a.factors,...b.factors],sp=factors.filter(f=>['短','速','走'].includes(f)).length,st=factors.filter(f=>['長','中','底'].includes(f)).length;
  results.push({id:a.id+'|'+b.id,name:a.name,a,b,sp,st,factors});
 }
 return results.sort((a,b)=>b.sp-a.sp||b.st-a.st||a.name.localeCompare(b.name,'ja'));
}
function prep17Selection(p){const items=prep17PairChoices(p);
 const pick=(horse,variants)=>items.find(x=>x.name===horse&&variants.every((s,i)=>x[i?'b':'a'].variant===s))?.id;
 const defA=pick('エルコンドルパサー',['央燕','翔瑚']);
 const defB=pick('アイアンリージ',['煌魂','龍闘']);
 const a=defA||items[0]?.id||'',b=(defB&&defB.split('|')[0].split('-')[0]!==a.split('|')[0].split('-')[0]?defB:items.find(x=>key(x.name)!==key((items.find(y=>y.id===a)||{}).name))?.id)||'';
 return {items,a,b};
}
function prep17Mare(sire,baseMare,tag){
 const ped=getFoalPedigree(sire,baseMare);
 if(ped.known!==31||ped.conflicts.length||ped.transmission?.conflicts.length)return {error:`${tag}：基礎牝馬または種牡馬の血統が不足・矛盾しています（${ped.known}/31）`};
 const id='__prep17_'+tag;
 const mare={id,name:'準備'+tag+'牝',sex:'female',isHomebred:true,mode:'draft',fatherId:sire.id,motherId:baseMare.id,factors:[],lineage:sire.lineage||'',ancestry:ped.rows.filter(x=>x.name&&x.path.length<=5).map(x=>({path:x.path,horse:x.name,factors:[...x.factors],line:x.line,factorVariant:x.factorVariant||'',parentSystem:x.parentSystem||''}))};
 return {mare,ped};
}
function prep17Trial(p,selectedA,selectedB,choicePool=null,extra22=null){
 const choices=choicePool||prep17PairChoices(p),a=choices.find(x=>x.id===selectedA),b=choices.find(x=>x.id===selectedB);
 if(!a||!b)return {error:'所持済みの3因子・異因名2頭を、それぞれ2組選択してください。公開マスターの血統読込も必要です。'};
 if(key(a.name)===key(b.name))return {error:'2組の追加クロスには異なる種牡馬名を指定してください。'};
 const ch=chain09Data(p),parents={},preps={};
 const assigned={P1:b.a,P2:a.a,Q1:a.b,R2:b.b};
 let deep22=null;
 if(extra22){
  const c=choices.find(x=>x.id===extra22);
  if(!c||[a.name,b.name].some(name=>key(name)===key(c.name)))return {error:'3組目には既存の追加クロスと別名の異因名ペアを指定してください。'};
  const originalP1Id=p.deep22?.originalMares?.[1]||
   (p.prep17?.steps||[]).find(x=>x.targetStep===1)?.mother||ch.mares[1];
  const originalQ2Id=p.deep22?.originalMares?.[4]||
   (p.prep17?.steps||[]).find(x=>x.targetStep===4)?.mother||ch.mares[4];
  const originalP1=findParentHorse(originalP1Id),originalQ2=findParentHorse(originalQ2Id);
  if(!originalP1||!originalQ2)return {error:'本気型の追加仕込みに必要な元の名牝P1/Q2が見つかりません。'};
  const inner=prep17Mare(c.a,originalP1,'P1内側'),q2=prep17Mare(c.b,originalQ2,'Q2');
  if(inner.error||q2.error)return {error:inner.error||q2.error};
  deep22={pairC:c,originalMares:{1:originalP1Id,4:originalQ2Id},inner:{sire:c.a,base:originalP1,mare:inner.mare,path:'SSDDS'},q2:{sire:c.b,base:originalQ2,mare:q2.mare,path:'DSDS'}};
  preps[4]=q2.mare;
 }

 for(const slot of PREP17_SLOTS){
  // If opening an existing 13-stage saved plan, REPLACE its four preparation horses,
  // not layer a second four-horse preparation onto their descendants.
  const previous=(p.prep17?.steps||[]).find(x=>Number(x.targetStep)===slot.step);
  const baseId=deep22&&slot.name==='P1'?deep22.inner.mare.id:(p.deep22?.originalMares?.[slot.step]||previous?.mother||ch.mares[slot.step]||'');
  const base=deep22&&slot.name==='P1'?deep22.inner.mare:findParentHorse(baseId);
  if(!base||horseSex(base)!=='female')return {error:`${slot.name}の元になる繁殖牝馬が未指定・未登録です。現在の9工程で先に牝馬を設定してください。`};
  const built=prep17Mare(assigned[slot.name],base,slot.name);
  if(built.error)return {error:built.error};
  parents[slot.name]={sire:assigned[slot.name],base,mare:built.mare,path:slot.path};
  preps[slot.step]=built.mare;
 }
 const slots=p.routeDraft?.slots||{},outputs={};let final=null,finalSire=null,finalMare=null;
 for(let n=1;n<=9;n++){
  const d=CHAIN09_DEF[n-1];
  const sire=d.sireSlot?routeSnapshotMember(slots[d.sireSlot],p):d.sireStep?outputs[d.sireStep]:findParentHorse(ch.xId||p.routeDraft?.xSire||'');
  const mare=d.mareStep?outputs[d.mareStep]:preps[n]||findParentHorse(ch.mares[n]);
  if(!sire||!mare||horseSex(sire)!=='male'||horseSex(mare)!=='female')return {error:`通常工程${n}の親馬が見つからないか、牡牝の条件が合いません。`};
  const ped=getFoalPedigree(sire,mare);
  if(ped.known!==31||ped.conflicts.length||ped.transmission?.conflicts.length)return {error:`通常工程${n}の血統が不完全です（${ped.known}/31）。祖先情報のある公開CSVが必要です。`};
  outputs[n]={id:'__prep17_foal_'+n,name:'追加クロス計画の仮馬'+n,sex:d.sex,isHomebred:true,factors:[],lineage:sire.lineage||'',ancestry:ped.rows.filter(x=>x.name&&x.path.length<=5).map(x=>({path:x.path,horse:x.name,factors:[...x.factors],line:x.line,factorVariant:x.factorVariant||'',parentSystem:x.parentSystem||''}))};
  final=ped;if(n===9){finalSire=sire;finalMare=mare;}
 }
 const byPath=new Map(final.rows.map(r=>[r.path,r]));
 const anchors=[['SSS','g3'],['DSSS','g4'],['DDDSS','g5']].map(([path,g])=>{
  const target=routeSnapshotMember(slots[g],p),r=byPath.get(path);
  return anchorIdentity92(r,target,slots[g]).ok;
 });
 if(anchors.filter(Boolean).length!==3)return {error:'至高の指定3頭の血統位置が維持できません。別の組み合わせを選んでください。'};
 const cross=effectiveCrossFactors16(final.rows,p);
 const extras=cross.crosses.filter(c=>key(c.name)!==key(splitName(slots.g3||'').name));
 if(!extras.some(c=>key(c.name)===key(a.name))||!extras.some(c=>key(c.name)===key(b.name))){
  return {error:'指定した追加2組が独立クロス候補として成立しませんでした。別の組み合わせを選択してください。'};
 }
 if(deep22&&!extras.some(x=>key(x.name)===key(deep22.pairC.name)))return {error:'3組目の独立クロスが成立しませんでした。'};
 return {a,b,parents,deep22,final,finalSire,finalMare,anchors,cross,extras,totalStages:deep22?15:13,baseMares:{...ch.mares},xId:ch.xId||p.routeDraft?.xSire||''};
}
function prep17Render(p){
 if(isMaternal66(p))return '<section class="r12-card"><h3>追加クロス仕込み</h3><p>母側3代目の新ルートには旧父側3代目専用の仕込みを適用できません。9工程を維持し、確定した血統と途中理論を先に検証してください。</p></section>';
 if(!p.routeDraft?.slots||p.steps?.length<9)return '<section class="r12-card"><h3>v1.7｜多重クロス仕込み</h3><p>至高の9工程プランで利用できます。</p></section>';
 const eligible=prep17Selection(p);
 const opt=(id)=>prep18SortPairs(eligible.items,p.goal||'balance').map(x=>`<option value="${esc(x.id)}" ${id===x.id?'selected':''}>${esc(x.name)}〔${esc(x.a.variant)} × ${esc(x.b.variant)}〕・${x.sp}SP系／${x.st}ST系・所持済</option>`).join('');
 const old=p.prep17?.steps||[];
 return `<section class="r12-card" aria-label="至高配合の追加仕込み"><h3>v2.0｜追加2クロスの仕込み牝馬（4工程追加）</h3>
 <p class="r12-foot"><b>ディープ3×4×5は固定</b>。4頭の自家製牝馬を先に作り、既存の9工程へ接続する13工程プランを別保存します。自家製牝馬本人が3因子になるという意味ではなく、<b>3因子種牡馬を牝馬の父として祖先に仕込む</b>方法です。</p>
 <label class="p18-goal-label">公式BCの目標<select id="prep18Goal" class="plan-input"><option value="balance" ${p.goal!=='speed'&&p.goal!=='stamina'?'selected':''}>万能・合計能力</option><option value="speed" ${p.goal==='speed'?'selected':''}>短距離・スピード優先</option><option value="stamina" ${p.goal==='stamina'?'selected':''}>中長距離・スタミナ優先</option></select></label>
 <p class="r12-foot">この選択は因子構成を参考順に並べ替え、試算結果に研究上の評価を表示します。実際のSP/ST・公式BC勝率を予測するものではありません。</p>
 <div class="r12-cols"><div><b>追加A：3×5</b><p class="r12-foot">父系P2の父（SDS） × 母系Q1の父（DSSDS）</p><label>同名・異因名の種牡馬<select id="prep17A" class="plan-input">${opt(eligible.a)}</select></label></div>
 <div><b>追加B：4×5</b><p class="r12-foot">父系P1の父（SSDS） × 母系R2の父（DDDDS）</p><label>別名の異因名種牡馬<select id="prep17B" class="plan-input">${opt(eligible.b)}</select></label></div></div>
 <p class="r12-foot">対象は所持チェック済みで、各馬に3因子・詳細血統がある異因名の組のみ。権利数0も除外しません。ディープは追加クロス対象から除外。元の6頭の繁殖牝馬、補助Xは現プランの設定を継承します。</p>
 ${p.prep17?`<div class="notice"><b>このプランには仕込み工程が登録済みです：</b> ${esc(old.map(x=>x.label+' '+x.father+' × '+x.mother).join('／'))}<p class="r12-foot">まだゲーム内で生産したという意味ではありません。</p></div>`:''}
 <section class="p19-autoplacement" aria-label="所持種牡馬の自動配置">
 <h4>v2.0｜所持種牡馬から自動配置</h4>
 <p class="r12-foot">選択中の公式BC目標に合わせて、<b>所持済みの異因名ペアを全候補から組み合わせ</b>、父系・母系の4枠を自動試算します。至高3×4×5と元の繁殖牝馬6頭・補助Xは固定。権利数は判定に使いません。</p>
 <button class="btn small" id="prep19Optimize" type="button">取得済み種牡馬から配置を自動探索</button>
 <div id="prep19Results" class="p19-results" aria-live="polite"></div>
 </section>
 <div class="btnrow"><button class="btn small ghost" id="prep17Preview">13工程を試算</button><button class="btn small" id="prep17Save" disabled>試算した13工程を別プランに保存</button></div><div id="prep17Result" aria-live="polite"></div></section>`;
}
function prep17Report(p,t,goal=p.goal||'balance'){
 if(t.error)return `<div class="r12-warn">${esc(t.error)}</div>`;
 const wanted=t.extras.filter(c=>[key(t.a.name),key(t.b.name)].includes(key(c.name)));
 const list=PREP17_SLOTS.map(slot=>{
  const r=t.parents[slot.name];return `<div><b>準備${esc(slot.name)}牝：</b>${esc(r.sire.id)} × ${esc(r.base.id)} → 牝馬を作り、通常工程${slot.step}で使用（${slot.side}：${slot.path}）</div>`;
 }).join('');
 const counted=Object.entries(t.cross.frequency).map(([k,n])=>chip(`${k} ×${n}`)).join('');
 return `<div class="r12-cols"><div class="r12-metric"><strong>${t.cross.total}${t.cross.complete?'':'+'}</strong><span>判明した独立クロス因子（下限の場合あり）</span></div><div class="r12-metric"><strong>${t.cross.independentCount}組</strong><span>独立クロス候補（うち追加${t.extras.length}組）</span></div></div>
 <div class="r12-pills">${counted}</div><p class="r12-foot">追加された独立クロス候補：${esc(t.extras.map(c=>`${c.name}（${c.paths.join('・')}）`).join('／'))}</p>
 <details class="r12-details" open><summary><b>先に生産する仕込み牝馬4頭</b></summary>${list}</details>
 <p class="r12-foot"><b>その後の通常9工程</b>：P1/P2/Q1/R2を仕込み牝馬へ置き換え、元の至高ルートを進めます。ディープ3・4・5代の指定位置は3/3一致。最終産駒の種牡馬祖先 ${t.final.known}/31枠。</p>
 ${t.cross.uncertain.length?`<div class="r12-warn">因名未確認の祖先が${t.cross.uncertain.length}枠あるため、表示因子は下限です。</div>`:''}
 ${prep18Review(t,goal)}
 ${renderGamePedigree20(t.finalSire,t.finalMare,t.final,p)}
 <div class="r12-warn"><b>注意：</b>これは血統の事前シミュレーションで、ゲーム内成立・有効因子・SP/STを保証しません。至高の全兄弟姉妹の除外条件と体質・相性を別途確認。権利数は探索条件にも評価点にも使いません。実際に生産するときだけ必要な権利を用意してください。</div>`;
}
function prep17Save(p,t,goal=p.goal||'balance'){
 if(t.error||!t.parents)return {error:'保存できる試算がありません。'};
 const copy=JSON.parse(JSON.stringify(p)),now=nowISO();copy.id=uid();copy.createdAt=now;copy.updatedAt=now;
 copy.title=(p.title||'至高の配合').replace(/（研究案\d+）$/,'').slice(0,105)+(t.deep22?'（追加3クロス・15工程）':'（追加2クロス・13工程）');copy.status='構想';copy.goal=goal;
 delete copy.autoPlacement19;
 if(t.auto19){copy.autoPlacement19={createdAt:now,sourcePlanId:p.id,goal:t.auto19.goal,score:t.auto19.score,tested:t.auto19.tested,valid:t.auto19.valid,metrics:t.auto19.metrics};}
 const cp=chain09Data(copy);cp.outputs={};
 copy.prep17={sourcePlanId:p.id,createdAt:now,pairA:[t.a.a.id,t.a.b.id],pairB:[t.b.a.id,t.b.b.id],steps:[],expectedCrosses:t.extras.map(x=>x.name),researchGoal:goal,theory:'未確認'};
 copy.production13={genomes:{},theory:'未確認'};
 for(const s of copy.steps.slice(0,9)){s.done=false;s.minSP='';s.minST='';s.result='';}
 const names={1:'P1',2:'P2',3:'Q1',6:'R2'},records=[];
 if(t.deep22){
  copy.deep22={sourcePlanId:p.id,createdAt:now,pairC:[t.deep22.pairC.a.id,t.deep22.pairC.b.id],originalMares:{...t.deep22.originalMares},extraCross:t.deep22.pairC.name};
  const r=t.deep22.inner,name='仕込みP1内側_'+copy.id.slice(0,8),id=homeId(name);
  records.push({id,name,sex:'female',mode:'draft',sp:'',st:'',note:'15工程：P1の母方5代目に追加クロスCを置くための内側仕込み。',fatherId:r.sire.id,motherId:r.base.id,
   ancestry:r.mare.ancestry.map(x=>({...x})),factors:[],lineage:r.sire.lineage||'',lineageAssumed:!!r.sire.lineage,planId:copy.id,stepNo:null,createdAt:now,updatedAt:now});
  copy.prep17.steps.push({label:'P1内側',father:r.sire.id,mother:r.base.id,foal:id,targetStep:0,path:r.path,done:false});
  copy.deep22.innerFoal=id;
 }

 for(const step of [1,2,3,6]){
  const tag=names[step],r=t.parents[tag],name='仕込み'+tag+'_'+copy.id.slice(0,8),id=homeId(name);
  const sourceMother=t.deep22&&tag==='P1'?copy.deep22.innerFoal:r.base.id;
  const record={id,name,sex:'female',mode:'draft',sp:'',st:'',note:`v2.2 追加クロス仕込み。元の繁殖牝馬：${t.deep22&&tag==='P1'?t.deep22.originalMares[1]:r.base.id}。自家製牝馬本人に因子を保証しない。`,fatherId:r.sire.id,motherId:sourceMother,
   ancestry:r.mare.ancestry.map(x=>({...x})),factors:[],lineage:r.sire.lineage||'',lineageAssumed:!!r.sire.lineage,planId:copy.id,stepNo:null,createdAt:now,updatedAt:now};
  records.push(record);cp.mares[step]=id;
  copy.prep17.steps.push({label:tag,father:r.sire.id,mother:sourceMother,foal:id,targetStep:step,path:r.path,done:false});
 }
 if(t.deep22){
  const r=t.deep22.q2,name='仕込みQ2_'+copy.id.slice(0,8),id=homeId(name);
  records.push({id,name,sex:'female',mode:'draft',sp:'',st:'',note:'15工程：Q2の父系4代目に追加クロスCを置く。',fatherId:r.sire.id,motherId:r.base.id,
   ancestry:r.mare.ancestry.map(x=>({...x})),factors:[],lineage:r.sire.lineage||'',lineageAssumed:!!r.sire.lineage,planId:copy.id,stepNo:null,createdAt:now,updatedAt:now});
  cp.mares[4]=id;
  copy.prep17.steps.push({label:'Q2',father:r.sire.id,mother:r.base.id,foal:id,targetStep:4,path:r.path,done:false});
 }
 const slots=copy.routeDraft.slots,x=cp.xId,mares=cp.mares;
 const texts=[`${slots.g3} × ${mares[1]} → A1牡`,`A1牡 × ${mares[2]} → A2牡`,`${slots.g4} × ${mares[3]} → B1牡`,`B1牡 × ${mares[4]} → B2牡`,`${slots.g5} × ${mares[5]} → C1牡`,`C1牡 × ${mares[6]} → C2牝`,`${x} × C2牝 → C3牝`,'B2牡 × C3牝 → M牝','A2牡 × M牝 → 公式BC候補'];
 copy.steps.slice(0,9).forEach((s,i)=>{s.cross=texts[i];});
 copy.note=(copy.note?copy.note+'\n':'')+(copy.autoPlacement19?`【v1.9自動配置】目標${copy.autoPlacement19.goal}・研究用評価${copy.autoPlacement19.score}。ゲーム内能力値ではない。\n`:'')+(t.deep22?'【v2.2】準備6工程で3独立追加クロスを狙う計15工程。':'【v1.9】準備4工程で計13工程。')+'仮馬は生産済みではない。至高成立・クロス効果・能力・全兄弟条件は未確認。';
 // v4.2: do not commit a grafted plan with broken dependencies.
 const productionCheck=window.DabimasProductionGuard42?.verify(copy,records,state.homebreds);
 if(!productionCheck?.ok)return {error:`本気型の生産順を検証できません：${(productionCheck?.errors||['検査モジュール未読込']).slice(0,3).join('／')}`};
 state.plans.unshift(copy);state.homebreds.push(...records);
 if(!persist()){state.plans.shift();state.homebreds.splice(-records.length);return {error:'データの保存に失敗しました。バックアップを確認してください。'};}
 return {id:copy.id};
}

// v1.9 — finite, reproducible optimization of the FOUR preparatory SIRE slots only.
// No purchased rights, race result, game nitro, or gamete factors are inferred.
// Base six mares, X sire and the deep 3x4x5 anchor stay fixed.
const PREP19_MAX_TRIALS=1800;
function prep19Score(t,goal='balance'){
 const freq=t.cross.frequency, f=k=>freq[k]||0;
 const rows=t.final.rows;
 const byGen=(depth,set)=>rows.filter(r=>r.path.length===depth&&set.has(canonicalLine(r.line))).length;
 const sp4=byGen(4,BONUS_SPEED),st4=byGen(4,BONUS_STAMINA),sp5=byGen(5,BONUS_SPEED),st5=byGen(5,BONUS_STAMINA);
 const factor4_5=Object.fromEntries(['短','速','長','走','中','底'].map(k=>[k,rows.filter(r=>r.path.length>=4&&r.path.length<=5).reduce((n,r)=>n+(r.factors||[]).filter(x=>x===k).length,0)]));
 // Pure RESEARCH ranking weights, not in-game SP/ST increases or verified nitro coefficients.
 const weights={
  speed:{'短':1.0,'速':3.0,'長':0.7,'走':4.5,'中':3.3,'底':0.1,'雷':-.6},
  balance:{'短':0.7,'速':2.7,'長':2.5,'走':4.5,'中':4.5,'底':0.35,'雷':-.7},
  stamina:{'短':-.5,'速':0.9,'長':3.5,'走':1.8,'中':4.8,'底':0.5,'雷':-1.1}
 }[goal]||null;
 const w=weights||{'短':0.7,'速':2.7,'長':2.5,'走':4.5,'中':4.5,'底':0.35,'雷':-.7};
 const crossPart=Object.entries(freq).reduce((a,[k,n])=>a+n*(w[k]??0),0);
 const linePart=goal==='speed'?sp4*4+st4*.8+sp5*1.1+st5*.2:
  goal==='stamina'?st4*4+sp4*.7+st5*1.1+sp5*.2:
  sp4*3.2+st4*3.2+sp5*.8+st5*.8+Math.min(sp4,st4)*1.5;
 // Factor positions are supporting evidence only. Do not call this a nitro calculation.
 const desired=goal==='speed'?['速','走','中']:goal==='stamina'?['長','中']:['速','長','走','中'];
 const positionPart=desired.reduce((a,k)=>a+Math.min(8,factor4_5[k]||0)*.15,0);
 const uncertain=t.cross.uncertain.length,conflicts=t.cross.conflicts.length;
 const riskPart=uncertain*2.5+conflicts*10;
 const independent=t.cross.independentCount;
 const bonusPart=Math.max(0,independent-1)*2;
 const score=crossPart+linePart+positionPart+bonusPart-riskPart;
 return {score:Math.round(score*10)/10,sp4,st4,sp5,st5,factor4_5,
  crossPart:Math.round(crossPart*10)/10,linePart:Math.round(linePart*10)/10,
  independent,uncertain,conflicts,frequency:{...freq}};
}
function prep19Optimize(p,goal='balance',maxTrials=PREP19_MAX_TRIALS){
 if(!p.routeDraft?.slots)return {results:[],tested:0,valid:0,message:'至高3×4×5の指定が必要です。'};
 const pool=prep17PairChoices(p);
 if(!pool.length)return {results:[],tested:0,valid:0,message:'所持済みの異因名ペアが見つかりません。公開CSV・所持チェックを確認してください。'};
 const grouped=new Map();for(const pair of pool){const k=key(pair.name);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(pair);}
 if(grouped.size<2)return {results:[],tested:0,valid:0,message:'追加2クロスには別名の種牡馬ペアが2組必要です。取得済みの異因名ペアを確認してください。'};
 const results=[];let tested=0,valid=0;
 // Full enumeration until the published safety limit. Keep iteration deterministic for reproducibility.
 outer:for(const a of pool){for(const b of pool){
  if(key(a.name)===key(b.name))continue;
  if(tested>=maxTrials)break outer;
  tested++;
  const t=prep17Trial(p,a.id,b.id,pool);
  if(t.error)continue;
  valid++;
  const metrics=prep19Score(t,goal);
  results.push({pairA:a.id,pairB:b.id,a,b,metrics,trial:t});
 }}
 results.sort((a,b)=>b.metrics.score-a.metrics.score||b.trial.cross.total-a.trial.cross.total||
  b.metrics.sp4-a.metrics.sp4||a.pairA.localeCompare(b.pairA,'ja')||a.pairB.localeCompare(b.pairB,'ja'));
 // Keep 5 distinct unordered pair-combinations / orientations when possible;
 // include same-name combo with reversed factor variants when it actually scores differently.
 return {results:results.slice(0,5),tested,valid,eligible:pool.length,limited:tested>=maxTrials,
  message:valid?'':`${tested}配置を試しましたが、至高3×4×5と追加2クロスを維持できる候補がありませんでした。`};
}
// v2.2: bounded extension of existing two-cross search by a third independent named cross.
// C sire (left) enters as P1's maternal fifth-gen ancestor SSDDS; C sire (right)
// enters maternal-side Q2 at DSDS (fourth gen). Both are within the FINAL foal's
// 5-generation sire ancestor slots. Only add the two extra production matings if
// all three named crosses remain independent and the research objective improves.
function deep22Optimize(plan,goal='balance',baseFound=null){
 const basics=baseFound||prep19Optimize(plan,goal,450),pool=prep17PairChoices(plan);
 const baseline=basics.results[0]||null;
 if(!baseline)return {best:null,base:baseline,tested:0,valid:0,message:'13工程の基準案が成立しません。'};
 let best=null,tested=0,valid=0;
 for(const seed of basics.results){
  for(const c of pool){
   if([seed.a.name,seed.b.name].some(x=>key(x)===key(c.name)))continue;
   tested++;
   const trial=prep17Trial(plan,seed.pairA,seed.pairB,pool,c.id);
   if(trial.error||trial.cross.independentCount<4)continue;
   if(trial.anchors.filter(Boolean).length!==3||trial.final.known!==31)continue;
   // A 3rd cross should increase known effective factors; not just increase matings.
   if(trial.cross.total<=seed.trial.cross.total)continue;
   const metrics=prep19Score(trial,goal);valid++;
   const item={trial,metrics,seed,c};
   if(!best||metrics.score>best.metrics.score||(metrics.score===best.metrics.score&&trial.cross.total>best.trial.cross.total))best=item;
  }
 }
 const gain=best?Math.round((best.metrics.score-baseline.metrics.score)*10)/10:0;
 return {base:baseline,best:best&&gain>0?best:null,tested,valid,gain,
  message:best&&gain>0?`3組目の独立クロスを追加し、研究指数が${gain.toFixed(1)}改善しました。`:
  `追加${tested}配置を検討しましたが、改善を確認できず13工程を採用します。`};
}
function prep19Render(result,goal){
 if(result.message&&!result.results.length)return `<div class="r12-warn">${esc(result.message)}</div>`;
 const limited=result.limited?'（上限到達・部分探索）':'（候補内を全探索）';
 const list=result.results.map((r,i)=>{
  const m=r.metrics,counts=Object.entries(m.frequency).filter(([k])=>['短','速','長','走','中'].includes(k)).map(([k,n])=>`${k}${n}`).join('・');
  return `<div class="p19-choice"><div class="p19-choice-main"><b>候補${i+1}｜研究用評価 ${m.score.toFixed(1)}</b>
   <p class="r12-foot">追加A 3×5：${esc(r.a.a.id)} ／ ${esc(r.a.b.id)}</p>
   <p class="r12-foot">追加B 4×5：${esc(r.b.a.id)} ／ ${esc(r.b.b.id)}</p>
   <p class="r12-foot">独立クロス${m.independent}組・判明クロス因子${r.trial.cross.total}個 ｜ ${esc(counts)} ｜ 4代目SP/ST ${m.sp4}/${m.st4}・5代目 ${m.sp5}/${m.st5}${m.uncertain?' ／ 因名未確認'+m.uncertain+'枠':''}</p></div>
   <button type="button" class="btn small ghost" data-p19-apply="${i}">この配置を試算</button></div>`;
 }).join('');
 return `<p class="r12-foot"><b>自動配置の結果：</b>${result.tested}通り試算・${result.valid}通り適合・上位${result.results.length}案 ${limited}。異因名ペア${result.eligible}組を対象。元のプランは未変更です。</p>
 <div class="p19-list">${list}</div>
 <p class="r12-foot">評価点は<b>ゲームの能力値ではありません</b>。独立クロスの判明因子を中心に、4代目のSP/ST系統、5代目の系統、因子位置数を参考加点しています。ニトロの段階・兄弟姉妹の成立阻害・実際の肌馬能力は未判定です。複製保存するまではプランを変更しません。</p>`;
}
function setupPrep17(el,p){const root=el.querySelector('#prep17');if(!root)return;if(p.hard23){root.innerHTML='';return;}
 root.innerHTML=prep17Render(p);
 const a=root.querySelector('#prep17A'),b=root.querySelector('#prep17B'),goal=root.querySelector('#prep18Goal'),preview=root.querySelector('#prep17Preview'),save=root.querySelector('#prep17Save'),out=root.querySelector('#prep17Result'),auto=root.querySelector('#prep19Optimize'),autoOut=root.querySelector('#prep19Results');
 if(!a||!b||!goal)return;let trial=null;
 const invalidate=()=>{trial=null;save.disabled=true;out.innerHTML='';};a.onchange=invalidate;b.onchange=invalidate;
 goal.onchange=()=>{const left=a.value,right=b.value;
  const sorted=prep18SortPairs(prep17PairChoices(p),goal.value);
  for(const select of [a,b]){select.innerHTML=sorted.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}〔${esc(x.a.variant)} × ${esc(x.b.variant)}〕・${x.sp}SP系／${x.st}ST系・所持済</option>`).join('');}
  a.value=left;b.value=right;invalidate();autoOut.innerHTML='';};
 preview.onclick=()=>{try{trial=prep17Trial(p,a.value,b.value);out.innerHTML=prep17Report(p,trial,goal.value);save.disabled=!!trial.error;}catch(e){trial=null;out.innerHTML='<div class="r12-warn">試算エラー：'+esc(e.message)+'</div>';save.disabled=true;}};
 auto.onclick=()=>{try{
  const found=prep19Optimize(p,goal.value);
  autoOut.innerHTML=prep19Render(found,goal.value);
  autoOut.querySelectorAll('[data-p19-apply]').forEach(button=>button.onclick=()=>{
   const chosen=found.results[Number(button.dataset.p19Apply)];if(!chosen)return;
   a.value=chosen.pairA;b.value=chosen.pairB;
   if(a.value!==chosen.pairA||b.value!==chosen.pairB){autoOut.insertAdjacentHTML('afterbegin','<div class="r12-warn">候補の選択に失敗しました。再読込して確認してください。</div>');return;}
   trial=chosen.trial;trial.auto19={goal:goal.value,score:chosen.metrics.score,tested:found.tested,valid:found.valid,metrics:{...chosen.metrics}};out.innerHTML=prep17Report(p,trial,goal.value);save.disabled=false;
   out.scrollIntoView({behavior:'smooth',block:'nearest'});
  });
 }catch(e){autoOut.innerHTML='<div class="r12-warn">自動探索エラー：'+esc(e.message)+'</div>';}};

 save.onclick=()=>{if(!trial||trial.error)return;const result=prep17Save(p,trial,goal.value);if(result.error){out.innerHTML='<div class="r12-warn">'+esc(result.error)+'</div>';return;}showPlanEditor(result.id);};
}

// v1.2: compare CURRENT FINAL 9-step bloodlines. No game-stat formula is implied.
const R12_SUMMARY_FACTORS=['短','速','走','長','中','底'];
function reviewMetrics12(p){
 const linked=p?.routeDraft?.slots?chain09Summary(p).linked:0;
 if(linked<9)return {ready:false,linked,reason:`連結済み ${linked}/9工程。残りの仮馬を連結すると、最新の最終血統を比較できます。`};
 const out=chain09Output(p,9),pair=chain09Parents(p,9);
 if(!out.horse||!pair.ready||!pair.ped||pair.ped.known!==31||pair.ped.conflicts.length)return {ready:false,linked,reason:'最終工程の父母または血統に変更・欠落があります。工程9の血統を再確認してください。'};
 const ped=pair.ped,rows=ped.rows,depths={};for(let d=1;d<=5;d++)depths[d]=rows.filter(r=>r.path.length===d);
 const freq=Object.fromEntries(ped.factorCounts),sum=(fs)=>fs.reduce((n,k)=>n+(freq[k]||0),0);
 const groupSP=sum(['短','速','走']),groupST=sum(['長','中']),bottom=freq['底']||0;
 const fourthFifth=rows.filter(r=>r.path.length===4||r.path.length===5);
 const eligibleSP=fourthFifth.filter(r=>BONUS_SPEED.has(canonicalLine(r.line)));
 const eligibleST=fourthFifth.filter(r=>BONUS_STAMINA.has(canonicalLine(r.line)));
 const kindsSP=[...new Set(eligibleSP.map(r=>canonicalLine(r.line)))].sort();
 const kindsST=[...new Set(eligibleST.map(r=>canonicalLine(r.line)))].sort();
 const spByDepth=[4,5].map(d=>eligibleSP.filter(r=>r.path.length===d).length);
 const stByDepth=[4,5].map(d=>eligibleST.filter(r=>r.path.length===d).length);
 const targets=anchorPositions66(p);const byPath=new Map(rows.map(r=>[r.path,r]));
 const anchors=targets.map(([path,slot])=>{
  const wantedId=p.routeDraft.slots[slot],wanted=routeSnapshotMember(wantedId,p),seen=byPath.get(path);
  const verified=anchorIdentity92(seen,wanted,wantedId);
  return {path,wantedId,seen:seen?.name||'',ok:verified.ok,reason:verified.reason};
 });
 const missingFactorPositions=rows.filter(r=>r.name&&!(r.factors||[]).length).length;
 return {ready:true,linked,ped,rows,depths,freq,groupSP,groupST,bottom,eligibleSP,eligibleST,kindsSP,kindsST,spByDepth,stByDepth,
  anchors,anchorCount:anchors.filter(a=>a.ok).length,missingFactorPositions,
  repeats:ped.repeats,crossCheck:ped.crossCheck,effective16:effectiveCrossFactors16(rows,p),foalId:out.horse.id,planId:p.id,title:p.title};
}
function reviewFactorChips12(m){return R12_SUMMARY_FACTORS.map(f=>chip(`${f} ×${m.freq[f]||0}`)).join('')+
 Object.entries(m.freq).filter(([f])=>!R12_SUMMARY_FACTORS.includes(f)).map(([f,n])=>chip(`${f} ×${n}`)).join('');}
function crossPairs12(m){
 // Repeated ancestor is NOT synonymous with a beneficial cross, and positions may be all from one side.
 return m.repeats.map(x=>({name:x.name,paths:x.paths.slice(),patterns:[...new Set(x.paths.flatMap((a,i)=>x.paths.slice(i+1).map(b=>[a.length,b.length].sort((m,n)=>m-n).join('×'))))]}));
}
function renderReview12(p){
 const target=$('review12');if(!target)return;const m=reviewMetrics12(p);
 if(!p.routeDraft?.slots||!p.steps||p.steps.length<9){target.innerHTML='';return;}
 if(!m.ready){target.innerHTML=`<section class="r12-card"><h3>v1.2｜完成血統の検証レポート</h3><p class="r12-foot">${esc(m.reason)} 既存の保存プランや仮馬は変更しません。</p></section>`;return;}
 const crosses=crossPairs12(m);
 const stat=(v,caption)=>`<div class="r12-metric"><strong>${esc(v)}</strong><span>${esc(caption)}</span></div>`;
 target.innerHTML=`<section class="r12-card" aria-label="v1.2完成血統レポート"><h3>v1.2｜完成血統の検証レポート</h3>
 <p class="r12-foot">保存済み9工程の<b>現在有効な最終仮馬</b>から再計算しています。比較対象は祖先31枠（同じ名前の祖先も位置ごとに集計）。ゲーム内のニトロ・至高成立・SP/ST能力値ではありません。</p>
 <div class="r12-cols">${stat(`${m.ped.known}/31`,'種牡馬の祖先位置')}${stat(`${m.anchorCount}/3`,'指定3頭の位置・因子一致')}${stat(`${m.groupSP} / ${m.groupST}`,'短・速・走 ／ 長・中 の因子位置数')}${stat(`${m.eligibleSP.length} / ${m.eligibleST.length}`,'4〜5代の研究対象 SP/ST子系統位置数')}</div>
 ${renderCrossFactor16(m)}
 ${renderGamePedigree20(chain09Parents(p,9).sire,chain09Parents(p,9).mare,m.ped,p)}
 <h4>血統31枠の因子内訳（クロス有効数ではない）</h4><div class="r12-pills">${reviewFactorChips12(m)}</div>
 <div class="r12-table-wrap"><table class="r12-table"><thead><tr><th>対象</th><th>4代目</th><th>5代目</th><th>系統の種類数</th></tr></thead><tbody>
 <tr><td>SP研究対象系統</td><td>${m.spByDepth[0]}枠</td><td>${m.spByDepth[1]}枠</td><td>${m.kindsSP.length}種類</td></tr>
 <tr><td>ST研究対象系統</td><td>${m.stByDepth[0]}枠</td><td>${m.stByDepth[1]}枠</td><td>${m.kindsST.length}種類</td></tr></tbody></table></div>
 <details class="r12-details"><summary>研究対象の子系統名と位置を見る</summary><p class="r12-foot"><b>SP系統：</b>${esc(m.eligibleSP.map(r=>`${r.line}（${r.path}）`).join('、')||'該当なし')}</p><p class="r12-foot"><b>ST系統：</b>${esc(m.eligibleST.map(r=>`${r.line}（${r.path}）`).join('、')||'該当なし')}</p></details>
 <div class="r12-warn"><b>クロスの重複整理（研究上）</b>：独立した父母間クロス候補 ${m.crossCheck.candidates.length}種類〔${esc(m.crossCheck.candidates.map(x=>x.name).join('・')||'なし')}〕。同じ先行クロスに由来する祖先重複 ${m.crossCheck.inherited.length}種類〔${esc(m.crossCheck.inherited.map(x=>x.name+' ← '+x.via.join('・')).join('、')||'なし')}〕は追加クロスとして評価しません。ゲーム内の有効因子は未検証です。</div>
 <details class="r12-details"><summary>同名祖先の重複位置を見る（${crosses.length}種類・確定クロス数ではありません）</summary>${crosses.length?crosses.map(c=>`<div class="slot"><strong>${esc(c.name)}</strong><span>${esc(c.paths.join(' / '))} ／ 世代組合せ ${esc(c.patterns.join('、'))}</span></div>`).join(''):'<p class="r12-foot">判明した31枠に同名祖先の重複はありません。</p>'}</details>
 <details class="r12-details"><summary>3・4・5代の指定祖先を確認する</summary>${m.anchors.map(a=>`<div class="slot"><strong>${a.ok?'一致':'要確認'} ${esc(a.path)}</strong><span>実際：${esc(a.seen)} ／ 指定：${esc(a.wantedId)}</span></div>`).join('')}</details>
 <details class="r12-details"><summary>31枠の詳細データを確認する</summary><div class="r12-table-wrap"><table class="r12-table"><thead><tr><th>位置</th><th>祖先名</th><th>因子</th><th>子系統</th></tr></thead><tbody>${m.rows.map(r=>`<tr><td>${esc(r.path)}</td><td>${esc(r.name)}</td><td>${esc((r.factors||[]).join('・')||'—')}</td><td>${esc(r.line||'—')}</td></tr>`).join('')}</tbody></table></div></details>
 <div class="r12-warn"><b>判定できないこと：</b>本人因子の未記載${m.missingFactorPositions}枠（因子なし／未収録の区別が必要）。子系統は仮馬の父系を仮継承した項目を含む可能性があります。至高・奇跡の特別条件、ニトロ確定値、能力補正、産駒のSP/ST上限や最低合格値は算出していません。</div>
 </section>`;

}
function reviewCompareTable12(a,b){
 const fmt=(x)=>esc(x);
 const row=(name,av,bv,desc='')=>`<tr><td>${esc(name)}${desc?`<div class="r12-foot">${esc(desc)}</div>`:''}</td><td>${fmt(av)}</td><td>${fmt(bv)}</td></tr>`;
 return `<div class="r12-table-wrap"><table class="r12-table"><thead><tr><th>比較項目</th><th>研究案A</th><th>研究案B</th></tr></thead><tbody>
 ${row('5代種牡馬の判明位置',a.ped.known+'/31',b.ped.known+'/31')}
 ${row('指定3頭の位置＋因子一致',a.anchorCount+'/3',b.anchorCount+'/3')}
 ${row('有効クロス因子（判明分）',a.effective16.total+(a.effective16.complete?'':'+'),b.effective16.total+(b.effective16.complete?'':'+'),'同じ因名は一回、異因名は加算。+は未判定あり')}
 ${row('因名未確認の交差位置',a.effective16.uncertain.length,b.effective16.uncertain.length,'未確認分は加点せず')}
 ${row('有効クロスの短因子',a.effective16.frequency['短']||0,b.effective16.frequency['短']||0)}
 ${row('有効クロスの速因子',a.effective16.frequency['速']||0,b.effective16.frequency['速']||0)}
 ${row('有効クロスの走因子',a.effective16.frequency['走']||0,b.effective16.frequency['走']||0)}
 ${row('有効クロスの長因子',a.effective16.frequency['長']||0,b.effective16.frequency['長']||0)}
 ${row('有効クロスの中因子',a.effective16.frequency['中']||0,b.effective16.frequency['中']||0)}
 ${row('有効クロスの底因子',a.effective16.frequency['底']||0,b.effective16.frequency['底']||0)}
 ${row('短・速・走（位置数）',a.groupSP,b.groupSP,'SP寄り研究指標')}
 ${row('長・中（位置数）',a.groupST,b.groupST,'ST寄り研究指標')}
 ${row('底因子（位置数）',a.bottom,b.bottom,'別枠で表示')}
 ${row('4代目 SP対象系統',a.spByDepth[0],b.spByDepth[0])}
 ${row('5代目 SP対象系統',a.spByDepth[1],b.spByDepth[1])}
 ${row('4代目 ST対象系統',a.stByDepth[0],b.stByDepth[0])}
 ${row('5代目 ST対象系統',a.stByDepth[1],b.stByDepth[1])}
 ${row('SP対象系統の種類',a.kindsSP.length,b.kindsSP.length)}
 ${row('ST対象系統の種類',a.kindsST.length,b.kindsST.length)}
 ${row('独立した父母間クロス候補',a.crossCheck.candidates.length,b.crossCheck.candidates.length,'研究上の推定。ゲーム内表示は未確認')}
 ${row('派生した祖先重複',a.crossCheck.inherited.length,b.crossCheck.inherited.length,'独立クロスとしては数えない')}
 ${row('同名祖先の重複種類',a.repeats.length,b.repeats.length,'血統上の生データ')}
 ${row('因子未記載の位置',a.missingFactorPositions,b.missingFactorPositions)}
 </tbody></table></div>`;
}
function renderCompare12(){
 const panel=$('compare12Panel');if(!panel)return;
 // Reading selected values before rerender keeps user choices during unrelated edits.
 const beforeA=panel.querySelector('#r12SelectA')?.value||'',beforeB=panel.querySelector('#r12SelectB')?.value||'';
 const plans=(state.plans||[]).filter(p=>p.routeDraft?.slots&&p.steps?.length>=9).sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
 if(!plans.length){panel.innerHTML='<section class="r12-card"><h3>v1.2｜保存した研究案を比較</h3><p class="r12-foot">9工程の仮ルートを保存すると、研究案の血統をここで比較できます。</p></section>';return;}
 const completes=plans.filter(p=>reviewMetrics12(p).ready);
 const pickA=plans.some(p=>p.id===beforeA)?beforeA:(completes[0]||plans[0]).id;
 const pickB=plans.some(p=>p.id===beforeB)?beforeB:(completes.find(p=>p.id!==pickA)||plans.find(p=>p.id!==pickA))?.id||'';
 const opts=(val)=>`<option value="">未選択</option>`+plans.map(p=>{
  const m=reviewMetrics12(p);return `<option value="${esc(p.id)}" ${val===p.id?'selected':''}>${esc(p.title)}（${m.linked}/9）</option>`;
 }).join('');
 panel.innerHTML=`<section class="r12-card"><h3>v1.2｜保存した研究案を横並び比較</h3><p class="r12-foot">実際に一括連結した最終仮馬の血統から再計算します。${completes.length}件の9工程が連結済みです。</p>
 <div class="r12-pick"><label>研究案A<select id="r12SelectA">${opts(pickA)}</select></label><label>研究案B<select id="r12SelectB">${opts(pickB)}</select></label></div>
 <div id="r12CompareResult" aria-live="polite"></div></section>`;
 const build=()=>{
  const out=panel.querySelector('#r12CompareResult'),a=plans.find(p=>p.id===panel.querySelector('#r12SelectA').value),b=plans.find(p=>p.id===panel.querySelector('#r12SelectB').value);
  if(!a||!b){out.innerHTML='<p class="r12-foot">比較する研究案を2件選んでください。</p>';return;}
  if(a.id===b.id){out.innerHTML='<p class="r12-warn">異なる配合プランを2件選んでください。</p>';return;}
  const ma=reviewMetrics12(a),mb=reviewMetrics12(b);
  if(!ma.ready||!mb.ready){out.innerHTML=`<div class="r12-warn">比較には両方の9工程連結が必要です。<br>案A：${esc(ma.reason||'9/9工程')}<br>案B：${esc(mb.reason||'9/9工程')}</div>`;return;}
  const line=(p)=>`<div class="r12-foot">${esc(p.title)} <b>（9/9工程）</b></div>`;
  out.innerHTML=`<div class="r12-cols">${line(a)}${line(b)}</div>${reviewCompareTable12(ma,mb)}
  <details class="r12-details"><summary>因子の全種類を比較する</summary><div class="r12-table-wrap"><table class="r12-table"><thead><tr><th>因子</th><th>案A</th><th>案B</th></tr></thead><tbody>${[...new Set([...Object.keys(ma.freq),...Object.keys(mb.freq)])].sort().map(f=>`<tr><td>${esc(f)}</td><td>${ma.freq[f]||0}</td><td>${mb.freq[f]||0}</td></tr>`).join('')}</tbody></table></div></details>
  <details class="r12-details"><summary>各案のクロス分類を確認</summary><p class="r12-foot">A・独立候補：${esc(ma.crossCheck.candidates.map(x=>x.name+'（'+x.paths.join('/')+'）').join('、')||'なし')} ／ 派生重複：${esc(ma.crossCheck.inherited.map(x=>x.name+' ← '+x.via.join('・')).join('、')||'なし')}</p><p class="r12-foot">B・独立候補：${esc(mb.crossCheck.candidates.map(x=>x.name+'（'+x.paths.join('/')+'）').join('、')||'なし')} ／ 派生重複：${esc(mb.crossCheck.inherited.map(x=>x.name+' ← '+x.via.join('・')).join('、')||'なし')}</p><p class="r12-foot">ゲーム側の有効クロス・因子は未確認です。</p></details>
  <div class="r12-warn">因子・子系統の「数」は参考集計です。両案の強さを順位付けするものではありません。本人因子や子系統の扱いには未確認部分があります。至高・奇跡の成立、ニトロ、SP/ST、公式BCの優劣はこの表からは確定できません。</div>
  <button class="btn small ghost" id="r12ExportCompare">比較結果をJSONで保存</button>`;
  out.querySelector('#r12ExportCompare').onclick=()=>dl('dabimas_pedigree_compare_v12.json',{
   version:16,kind:'pedigree-position-and-cross-factor-comparison',savedAt:nowISO(),warning:'比較は判明祖先31枠の参考計算。至高成立・ニトロ・産駒能力を保証しない。',
   plans:[{id:a.id,title:a.title,summary:reviewExport12(ma)},{id:b.id,title:b.title,summary:reviewExport12(mb)}]});
 };
 panel.querySelector('#r12SelectA').addEventListener('change',build);
 panel.querySelector('#r12SelectB').addEventListener('change',build);
 build();
}
function reviewExport12(m){return {known:m.ped.known,match:m.anchorCount,spFactors:m.groupSP,stFactors:m.groupST,bottom:m.bottom,factors:m.freq,
 sp4:m.spByDepth[0],sp5:m.spByDepth[1],st4:m.stByDepth[0],st5:m.stByDepth[1],spLineKinds:m.kindsSP,stLineKinds:m.kindsST,
 repeats:m.repeats,crossCheck:m.crossCheck,effectiveCross16:m.effective16,missingFactorPositions:m.missingFactorPositions,foalId:m.foalId};}



// v1.3: breeding production navigator. Only user-entered game results are used for SP/ST.
// "至高" is NEVER auto-confirmed; pedigree is a checkable prerequisite only.
const PROD13_ROLES=[
 '父系の中継牡馬','最終種牡馬A2の候補','母父系の中継牡馬','母父系の牡馬B2','母母系の中継牡馬',
 '母母系の繁殖牝馬C2','母母系の繁殖牝馬C3','最終繁殖牝馬M','公式BC用の最終産駒'];
const MAT67_PROD_ROLES=['至高3代目直仔・牝','締め肌M・牝','父系A1・牡','父系A2・牡','父母系C1・牡','父母系C2・牡','父母C3・牝','最終種牡馬A3・牡','公式BC用の最終産駒'];
const MAT66_PROD_ROLES=['母父B1・牡','締め肌M・牝','父系A1・牡','父系A2・牡','父母系C1・牡','父母系C2・牡','父母C3・牝','最終種牡馬A3・牡','公式BC用の最終産駒'];
const PROD13_CHOICES=['未確認','ゲームで至高成立を確認','ゲームで不成立を確認'];
function productionData13(p,create=false){
 const recorded=p.production13&&typeof p.production13==='object';
 const data=recorded?p.production13:{genomes:{},theory:'未確認'};
 if(create&&!recorded)p.production13=data;
 if(create){if(!data.genomes||typeof data.genomes!=='object')data.genomes={};if(!PROD13_CHOICES.includes(data.theory))data.theory='未確認';}
 return !create?{...data,genomes:data.genomes&&typeof data.genomes==='object'?data.genomes:{},theory:PROD13_CHOICES.includes(data.theory)?data.theory:'未確認'}:data;
}
function product13Theory(p,m){
 const refs=p.routeDraft?.slots||{},ids=['g3','g4','g5'].map(k=>refs[k]||'');
 let byPath=m?.ready?new Map(m.rows.map(r=>[r.path,r])):new Map();
 const anchors=anchorPositions66(p).map(([path,slot],i)=>({path,id:ids[i],row:byPath.get(path)}));
 const names=anchors.map(x=>key(x.row?.name||''));
 const sameBase=names.every(x=>!!x&&x===names[0]);
 const factors=[...new Set(anchors.flatMap(x=>x.row?.factors||[]))];
 const distinct=ids.filter(Boolean).length===3&&new Set(ids.map(key)).size===3;
 const premise=!!m?.ready&&m.anchorCount===3&&sameBase&&factors.length>=6&&distinct;
 return {premise,anchors,distinct,sameBase,factors,known:m?.ready?m.ped.known:0};
}
// A previously saved genome/theory check must not silently follow a revised pedigree.
function product13Fingerprint(p,n){
 const pair=chain09Parents(p,n);
 if(!pair.ready||!pair.ped)return '';
 const seq=[key(pair.sireId),key(pair.mareId),...pair.ped.rows.map(r=>[r.path,key(r.name),(r.factors||[]).slice().sort().join(','),canonicalLine(r.line)].join(':'))].join('|');
 let h=2166136261;for(let i=0;i<seq.length;i++)h=Math.imul(h^seq.charCodeAt(i),16777619)>>>0;
 return String(h>>>0);
}
function product13Usable(p,n,g){return !!g&&product13Metric(g)&&!!g.parentsKey&&g.parentsKey===product13Fingerprint(p,n);}
function product13Metric(s){
 const all=['sp0','sp1','sp2','st0','st1','st2'].map(k=>s?.[k]);
 return s&&all.every(x=>typeof x==='number'&&Number.isFinite(x))&&s.sp0<=s.sp1&&s.sp1<=s.sp2&&s.st0<=s.st1&&s.st1<=s.st2;
}
function product13Decision(p,n,g){
 const step=p.steps?.[n-1]||{},sp=String(step.minSP??'').trim(),st=String(step.minST??'').trim();
 if(!g)return 'ゲノム解析未登録。数値の予測は表示しません。';
 if(!sp&&!st)return 'ゲノム範囲を記録済み。最低合格基準は未設定です。';
 const criteria=[['SP',sp,g.sp0,g.sp1,g.sp2],['ST',st,g.st0,g.st1,g.st2]];
 return criteria.map(([label,target,low,mid,high])=>{
  if(!target)return `${label}：基準未設定`;
  // Ranks such as B/C cannot be safely compared to numerical genome observations.
  if(!/^\d+(?:\.\d+)?$/.test(target))return `${label}：基準「${target}」は数値ゲノムと直接比較不可`;
  const x=Number(target);
  if(high<x)return `${label}：登録した最大値${high}が合格基準${x}未満`;
  if(low>=x)return `${label}：登録した最小値${low}も基準${x}以上`;
  if(mid>=x)return `${label}：中央値${mid}は基準${x}以上（実際の産駒は未確定）`;
  return `${label}：最大値${high}は基準${x}以上、中央値${mid}は未達`;
 }).join(' ／ ');
}
function renderProductionGuide13(p){
 const target=$('productionGuide13');if(!target)return;
 if(!p.routeDraft?.slots||!(p.steps?.length>=9)){target.innerHTML='';return;}
 const m=reviewMetrics12(p),th=product13Theory(p,m),data=productionData13(p);
 const recorded=Object.keys(data.genomes).filter(k=>product13Usable(p,Number(k),data.genomes[k])).length;
 const oldCount=Object.keys(data.genomes).filter(k=>product13Metric(data.genomes[k])&&!product13Usable(p,Number(k),data.genomes[k])).length;
 const theoryCurrent=!!data.theoryParentsKey&&data.theoryParentsKey===product13Fingerprint(p,9);
 const minCount=p.steps.slice(0,9).filter(s=>s.minSP||s.minST).length;
 const lead=!m.ready?'まず「9工程を一括仮連結」して最終血統を完成させてください。':
  !th.premise?'指定位置・因子条件を再確認してください。血統構成の一次条件が未達です。':
  (data.theory==='未確認'||!theoryCurrent)?'次はゲームの配合補助機能で「至高」の表示を確認し、結果を登録してください。':
  data.theory==='ゲームで不成立を確認'?'ゲーム側で不成立です。祖先や兄弟クロス・配合条件を見直してください。':
  !product13Usable(p,9,data.genomes[9])?'次はゲーム内ゲノム解析のSP/ST最小・中央値・最大を工程9へ登録してください。':
  '現在の数値と合格基準を照らし、実際の生産結果を記録してください。';
 const mark=(ok)=>ok?'✓':'未';
 const pill=(txt)=>`<span class="p13-pill">${esc(txt)}</span>`;
 const stepHtml=Array.from({length:9},(_,i)=>{
  const n=i+1,d=chain09Definitions(p)[i],out=chain09Output(p,n),pair=chain09Parents(p,n),g=data.genomes[n];
  const role=(isMaternalDDS67(p)?MAT67_PROD_ROLES:isMaternal66(p)?MAT66_PROD_ROLES:PROD13_ROLES)[i],step=p.steps[i]||{},ready=!!out.horse,gOk=product13Usable(p,n,g);
  const inputs=['sp0','sp1','sp2','st0','st1','st2'].map((k,j)=>`<label>${['SP 最小','SP 中央','SP 最大','ST 最小','ST 中央','ST 最大'][j]}<input inputmode="decimal" type="number" min="0" step="any" data-p13-g="${k}" value="${g&&product13Metric(g)?esc(g[k]):''}" placeholder="未記録"></label>`).join('');
  return `<details class="p13-step" data-p13-step="${n}"><summary><b>工程${n}・${esc(role)}</b><span class="p13-flag">${ready?'仮連結済み':'未連結'} ／ ${g?(gOk?'ゲノム記録あり':'過去記録・要再確認'):'解析未記録'}</span></summary>
  <p class="r12-foot">父：${esc(pair.sireId||'前工程待ち')} ／ 母：${esc(pair.mareId||'前工程待ち')}<br>${esc(ready?'仮馬の血統連結済み。実際の競走馬ではありません。':pair.problems.join('・')||'前工程待ち')}</p>
  <p class="p13-role">${n===2||n===8?'重要工程：次世代に引き継ぐ親馬の能力と血統を確認':n===9?'最終産駒：公式BCに出す馬の候補を選別':'中継工程：必要な性別と血統の維持を優先（能力基準は手動設定）'}</p>
  <div class="p13-mini"><label>最低許容SP（任意）<input data-p13-floor="sp" value="${esc(step.minSP||'')}" placeholder="例：B、120"></label><label>最低許容ST（任意）<input data-p13-floor="st" value="${esc(step.minST||'')}" placeholder="例：C、110"></label></div>
  <h5>実際のゲーム内ゲノム解析を記録</h5><div class="p13-inputs">${inputs}</div>
  <div class="btnrow topgap"><button type="button" class="btn small" data-p13-save="${n}">この工程の記録を保存</button><button type="button" class="btn small ghost" data-p13-clear="${n}" ${g?'':'disabled'}>この工程のゲノム記録を解除</button></div>
  <p class="p13-result">${esc(g&&!gOk?'このゲノム記録は過去の父母・血統のものです。現在の組み合わせで再確認してください。':product13Decision(p,n,gOk?g:null))}</p></details>`;
 }).join('');
 target.innerHTML=`<section class="r12-card p13-guide" aria-label="生産ナビ"><div class="line between"><h3>v1.3｜最短生産ナビ・判定チェック</h3><span class="p13-badge">研究用</span></div>
 <p class="r12-foot">名牝限定の配合案→9工程→至高の条件確認→ゲノム解析→能力採用を1つのプランで管理します。<b>未確認の効果を数値化しません。</b></p>
 <div class="p13-stats">${pill(`仮連結 ${m.linked||0}/9`)}${pill(`指定祖先 ${m.anchorCount||0}/3`)}${pill(`指定3頭の因子 ${th.factors.length}種類`)}${pill(`ゲノム記録 ${recorded}/9`)}${oldCount?pill(`再確認 ${oldCount}工程`):''}</div>
 <div class="p13-next"><b>次にやること</b><p>${esc(lead)}</p></div>
 <div class="p13-checks"><div><b>${mark(m.ready)} 血統31枠</b><small>${m.ready?'現在の最終血統を照合済み':'9工程が未完了または血統不足'}</small></div>
 <div><b>${mark(th.premise)} 至高の祖先構成条件（研究上）</b><small>3×4×5の同名祖先・異なる因名3頭・因子6種類以上を確認。全兄弟姉妹や特殊な重複条件は未判定</small></div>
 <div><b>${data.theory==='未確認'||!theoryCurrent?'未':data.theory==='ゲームで至高成立を確認'?'✓':'×'} ゲーム内の成立表示</b><small>${esc(!theoryCurrent&&data.theory!=='未確認'?'過去の血統での確認。現在の血統は要再確認':data.theory)}（ユーザーが選択した記録）</small></div>
 <div><b>${mark(product13Usable(p,9,data.genomes[9]))} 最終工程ゲノム記録</b><small>${data.genomes[9]?(product13Usable(p,9,data.genomes[9])?'現在の配合での解析範囲あり':'過去の配合の記録。要再確認'):'未記録。予想能力値を捏造しない'}</small></div></div>
 <div class="p13-game"><label>ゲームの配合補助で確認した結果<select id="p13Theory">${PROD13_CHOICES.map(v=>`<option value="${esc(v)}" ${data.theory===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>
 <label>確認メモ（任意）<input id="p13TheoryNote" value="${esc(data.theoryNote||'')}" placeholder="ゲーム表示・特殊条件など"></label>
 <button type="button" class="btn small" id="p13SaveTheory">成立確認の結果を保存</button></div>
 <div class="r12-warn">「至高の成立」は血統の3×4×5だけで自動確定しません。全兄弟姉妹クロスなど未収録の条件はゲーム画面で確認してください。名牝ランク・因子数・子系統数からSP/STの確定値は計算できません。</div>
 <details class="p13-overview"><summary><b>9工程のゲノム解析と採用ラインを記録する（${recorded}/9工程記録済）</b></summary><p class="r12-foot">各工程でゲーム内解析が得られた場合だけ入力します。最低許容SP/STは任意の手動基準で、アプリが勝手に設定しません。数値基準を設定すると実測の解析範囲と比較します。</p>${stepHtml}</details>
 <div class="btnrow topgap"><button type="button" class="btn small ghost" id="p13Export">このプランの判断レポートをJSON保存</button><button type="button" class="btn small ghost" id="p13ToChain">9工程に移動</button></div><p id="p13Status" class="p13-status" role="status" aria-live="polite"></p></section>`;
}
function setupProductionGuide13(el,p){
 const root=el.querySelector('#productionGuide13');if(!root)return;
 renderProductionGuide13(p);
 root.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.id==='p13ToChain'){el.querySelector('#chainPlanner09')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
  if(btn.id==='p13Export'){
   const metrics=reviewMetrics12(p),d=productionData13(p);
   dl('dabimas_production_plan_'+new Date().toISOString().slice(0,10)+'.json',{
    version:13,kind:'production-check',savedAt:nowISO(),planTitle:p.title,planId:p.id,target:p.target||'',
    chainSummary:chain09Summary(p),theory:product13Theory(p,metrics),userGameTheory:d.theory,userGameNote:d.theoryNote||'',
    genomeStages:d.genomes,currentTheoryCheck:!!d.theoryParentsKey&&d.theoryParentsKey===product13Fingerprint(p,9),acceptance:p.steps.slice(0,9).map((s,i)=>({step:i+1,sp:s.minSP||'',st:s.minST||'',result:s.result||''})),
    warning:'ゲーム内成立記録はユーザー入力。ゲノム値もユーザー入力。血統の位置別集計は公式能力予測ではない。'});return;
  }
  if(btn.id==='p13SaveTheory'){
   const d=productionData13(p,true),v=root.querySelector('#p13Theory').value;
   d.theory=PROD13_CHOICES.includes(v)?v:'未確認';d.theoryNote=root.querySelector('#p13TheoryNote').value.trim().slice(0,500);
   d.theoryUpdatedAt=nowISO();d.theoryParentsKey=product13Fingerprint(p,9);touchPlan(p);renderProductionGuide13(p);root.querySelector('#p13Status').textContent='ゲーム内の確認結果を保存しました。';return;
  }
  if(btn.dataset.p13Save||btn.dataset.p13Clear){
   const n=Number(btn.dataset.p13Save||btn.dataset.p13Clear),panel=root.querySelector(`[data-p13-step="${n}"]`);
   if(!panel)return;
   const d=productionData13(p,true),isClear=!!btn.dataset.p13Clear;
   if(isClear){delete d.genomes[n];touchPlan(p);renderProductionGuide13(p);root.querySelector('#p13Status').textContent=`工程${n}のゲノム記録だけを解除しました。`;return;}
   const raw=Object.fromEntries(['sp0','sp1','sp2','st0','st1','st2'].map(k=>[k,panel.querySelector(`[data-p13-g="${k}"]`).value.trim()]));
   const any=Object.values(raw).some(Boolean),every=Object.values(raw).every(Boolean);
   if(any&&!every){root.querySelector('#p13Status').textContent='SP/STの6項目はすべて入力するか、すべて空欄にしてください。';return;}
   if(any){
    const vals=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,Number(v)]));
    if(Object.values(vals).some(x=>!Number.isFinite(x)||x<0)||!product13Metric(vals)){
     root.querySelector('#p13Status').textContent='数値は0以上、各SP/STの最小≦中央値≦最大の順序で入力してください。';return;
    }
    d.genomes[n]={...vals,source:'ゲーム内ゲノム解析（手入力）',recordedAt:nowISO(),parentsKey:product13Fingerprint(p,n)};
   }else delete d.genomes[n];
   if(!p.steps?.[n-1])return;
   p.steps[n-1].minSP=panel.querySelector('[data-p13-floor="sp"]').value.trim().slice(0,30);
   p.steps[n-1].minST=panel.querySelector('[data-p13-floor="st"]').value.trim().slice(0,30);
   touchPlan(p);renderProductionGuide13(p);
   // Preserve open stage after redraw so the user can continue comfortably.
   root.querySelector('.p13-overview').open=true;
   const stage=root.querySelector(`[data-p13-step="${n}"]`);if(stage)stage.open=true;
   root.querySelector('#p13Status').textContent=`工程${n}を保存しました。${product13Decision(p,n,d.genomes[n]||null)}`;
  }
 });
}


// v1.4: distinction between potential pedigree patterns and game-confirmed theories.
// Official/specialist rules:
// 至高: same named stallion at 3x4x5 and >=6 distinct factor types. Full siblings can invalidate it.
// 奇跡: perfect mating + the stallion's paternal 4th-depth sire matching mare's maternal-grandsire DDS.
// Perfect: interesting family >=7 types across eight codes, same four parent-system codes in sire's
// migo set and mare's omoshiro set. CSV provides child lines, NOT these verified parent-system codes.
let bc14SupCandidates=[];
const bc14BaseName=r=>key(r?.name||splitName(r?.id||'').name);
function bc14Interest(r,goal){
 const factors=(r.factors||[]),count=fs=>fs.reduce((v,f)=>v+factors.filter(x=>x===f).length,0);
 return goal==='speed'?count(['短','速','走'])*3+count(['中','長'])
       :goal==='stamina'?count(['長','中'])*3+count(['速','短'])
       :count(['短','速','走','長','中'])*2+count(['底']);
}
function bc14SupremeSets(goal){
 const groups=new Map();for(const r of maleRows()){
  if(!isOwned(r)||!(r.factors||[]).length)continue;
  const k=bc14BaseName(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);
 }
 const res=[];
 for(const arr of groups.values()){
  if(arr.length<3)continue;
  for(const set of combinations(arr,3)){
   const ff=set.flatMap(r=>r.factors||[]),types=[...new Set(ff)];if(types.length<6)continue;
   const score=set.reduce((a,r)=>a+bc14Interest(r,goal),0);
   res.push({set,types,score,base:set[0].name,factors:ff});
  }
 }
 return res.sort((a,b)=>b.score-a.score||b.types.length-a.types.length||a.base.localeCompare(b.base,'ja')).slice(0,30);
}
// A 4x3 cross alone is NOT a miracle mating: verify perfection/interesting lineages separately.
function bc14PlanReady(p){
 if(!p.routeDraft?.slots||p.steps?.length<9)return null;
 const m=reviewMetrics12(p);if(!m.ready)return {ok:false,reason:`現在の連結 ${m.linked||0}/9`};
 const th=product13Theory(p,m);
 const meta=p.production13||{};
 const verified=meta.theory==='ゲームで至高成立を確認'&&meta.theoryParentsKey===product13Fingerprint(p,9);
 const freq=m.freq||{};
 const sum=fs=>fs.reduce((n,f)=>n+(freq[f]||0),0);
 return {ok:true,m,th,verified,sp:sum(['短','速','走']),st:sum(['長','中']),bottom:sum(['底']),
  omitted:m.missingFactorPositions,early:m.repeats.filter(x=>x.paths.some(q=>q.length<=2)).length};
}
function bc14PlanIndex(d,goal){
 if(!d?.ok)return -1;
 // Transparent research sorting only. This IS NOT a statistical prediction of horse ability.
 const base=goal==='speed'?d.sp*2+d.st+d.m.kindsSP.length*2
 :goal==='stamina'?d.st*2+d.sp+d.m.kindsST.length*2
 :d.sp+d.st+d.m.kindsSP.length+d.m.kindsST.length;
 return base-(d.early*2);
}
function bc14SummaryBox(){
 const result=$('bc14Result');if(!result)return;
 const goal=$('bc14Goal')?.value||'balance';
 bc14SupCandidates=bc14SupremeSets(goal);
 const intro=`<p class="bc14-note">所持馬から、同名の異なる登録ID3頭で因子6種類以上となる一次候補を${bc14SupCandidates.length}組抽出しました。1因子馬・年号付き馬・権利数0も含みます。年号違いをゲーム内の独立因名として扱えるかは未検証です。上限30件。</p>`;
 const cards=bc14SupCandidates.map((v,i)=>`<div class="bc14-item"><h4>${i+1}. ${esc(v.base)}｜至高の因子候補</h4><div class="bc14-row"><span class="bc14-tag">因子${v.types.length}種類</span><span class="bc14-tag warn">至高の成立未確認</span></div><div class="bc14-factor">${v.types.map(f=>chip(f)).join('')}</div><p class="bc14-note">${v.set.map(r=>esc(r.id)+'（'+esc(r.factors.join('・'))+'）').join(' ／ ')}</p><div class="bc14-actions"><button type="button" class="btn small" data-bc14-sup="${i}">9工程の新プランを作成</button></div></div>`).join('')||'<p class="bc14-note">現在の所持馬で条件に合う候補は確認できませんでした。所持チェック・CSVの取り込み状況を確認してください。</p>';
 result.innerHTML=intro+cards+'<p class="bc14-method">判定できているのは、同名・異因名の3頭を集めた因子の一次条件までです。3×4×5の血統配置は作成する9工程で確認します。正式な至高成立・SP/ST補正・公式BC勝率はこの順位からは分かりません。</p>';
}
function bc14RenderPlans(){
 const target=$('bc14Plans');if(!target)return;
 const goal=$('bc14Goal')?.value||'balance';
 const items=(state.plans||[]).filter(p=>p.routeDraft?.slots&&p.steps?.length>=9).map(p=>({p,d:bc14PlanReady(p)}));
 items.sort((a,b)=>Number(!!b.d?.verified)-Number(!!a.d?.verified)||Number(!!b.d?.th?.premise)-Number(!!a.d?.th?.premise)||bc14PlanIndex(b.d,goal)-bc14PlanIndex(a.d,goal));
 target.innerHTML=items.length?items.map(({p,d},i)=>{
  const status=!d?.ok?'未連結':d.verified?'ゲームで成立確認済み（当該血統）':d.th?.premise?'至高の一次条件を満たす':'祖先条件を再確認';
  return `<div class="bc14-rank"><div><b>${esc(p.title)}</b> <span class="bc14-tag ${d?.verified?'':'warn'}">${esc(status)}</span><div class="bc14-note">${d?.ok?`最終血統${d.m.ped.known}/31・指定祖先${d.m.anchorCount}/3／短速走 ${d.sp}・長中 ${d.st}・底 ${d.bottom}／SP系統${d.m.kindsSP.length}種・ST系統${d.m.kindsST.length}種 ／ 指数${bc14PlanIndex(d,goal)}`:esc(d?.reason||'計画未完成')}</div></div><button class="btn small ghost" data-bc14-plan="${esc(p.id)}">開く</button></div>`;
 }).join('')+'<p class="bc14-method">参考指数は位置ごとの因子と研究対象系統を使った比較専用値です。至高の正式成立、ニトロ加点、公式BCの成績予想とは無関係です。</p>':'<p class="bc14-note">保存済みの9工程プランはありません。上の至高候補から計画を作成して、名牝限定の探索を実行してください。</p>';
}
function renderBCExplorer14(){bc14RenderPlans();}
function bc14OpenPlan(id){switchTab('library');showPlanEditor(id);}
function bc14SaveSup(index){
 const entry=bc14SupCandidates[index];if(!entry)return;
 const cand={set:entry.set,kinds:entry.types,score:entry.score};const p=newPlan(cand);p.title=`${entry.base} 至高・公式BC研究（成立未確認）`;p.goal=$('bc14Goal')?.value||'balance';
 const members=p.source.members;const slots=defaultRouteSlots(members);
 p.routeDraft={slots,paths:{g3:'SSS',g4:'DSSS',g5:'DDDSS'},validated:false};
 p.steps=buildDraftSteps(slots);p.source.basis='所持種牡馬の3因名・因子6種以上から作った至高一次候補。ゲーム成立未確認。';
 p.note='v1.4 所持馬から生成。名牝限定の候補探索後、9工程の仮連結とゲーム内成立確認が必要。';
 state.plans.unshift(p);persist();renderSavedPlans();bc14OpenPlan(p.id);
}
// Avoid global re-render while users edit other panels, but always refresh after search.
$('bc14Search')?.addEventListener('click',()=>{bc14SummaryBox();bc14RenderPlans();});
$('bc14Goal')?.addEventListener('change',()=>{bc14RenderPlans();});
$('bc14Result')?.addEventListener('click',e=>{
 const sup=e.target.closest('[data-bc14-sup]');
 if(sup)bc14SaveSup(Number(sup.dataset.bc14Sup));
});
$('bc14Plans')?.addEventListener('click',e=>{
 const btn=e.target.closest('[data-bc14-plan]');if(btn)bc14OpenPlan(btn.dataset.bc14Plan);
});


// v2.2: One-screen Shiko plan generator: owned sire triple -> known Meihin -> optional prep cross pair -> draft plan.
// All outputs are hypothetical, not game-verified. Old plan records remain untouched.
const AUTO21_RACES=[
 ['芝1200m','芝1200m'],['芝1400m','芝1400m'],['芝1600m','芝1600m'],['芝1800m','芝1800m'],
 ['芝2000m','芝2000m'],['芝2200m','芝2200m'],['芝2400m','芝2400m'],['芝2500m','芝2500m'],
 ['芝3000m','芝3000m'],['ダート1200m','ダート1200m'],['ダート1600m','ダート1600m'],
 ['ダート1800m','ダート1800m'],['ダート2000m','ダート2000m']];
// v95 | Why a owned name/variant group is not a six-type Shiko anchor.
// This is a 3-variant factor-union diagnostic, not a pedigree/theory verdict.
function auto21ExcludedFamilies95(){
 const groups=new Map();
 for(const r of maleRows())if(isOwned(r)){
  const base=normalize(r.name||splitName(r.id).name).toLowerCase();
  if(!groups.has(base))groups.set(base,[]);groups.get(base).push(r);
 }
 const excluded=[];
 for(const [base,members] of groups){
  if(members.length<3)continue;
  let best=0;
  for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++)for(let k=j+1;k<members.length;k++){
   const factorSet=new Set([...(members[i].factors||[]),...(members[j].factors||[]),...(members[k].factors||[])]);
   best=Math.max(best,factorSet.size);
  }
  if(best>=6)continue;
  const unverified=members.some(m=>!m.factors?.length||(master.length&&m.isSeed));
  excluded.push({base,count:members.length,maximumKinds:best,unverified});
 }
 return excluded.sort((a,b)=>b.maximumKinds-a.maximumKinds||a.base.localeCompare(b.base,'ja'));
}
function auto21ExclusionHtml95(){
 const excluded=auto21ExcludedFamilies95();
 if(!excluded.length)return '<p class="muted">因子種類不足で除外した、同名3頭以上の所持グループはありません（探索上限・祖先条件は別途検証）。</p>';
 return `<p class="muted">3頭の登録因子を合計しても6種類に届かないため、至高3×4×5の一次候補から外れる同名グループです。4頭構成や未登録因子は別途検証します。</p><div class="metrics">`+
  excluded.slice(0,20).map(x=>chip(`${x.base}：所持${x.count}登録・最大${x.maximumKinds}種類${x.unverified?'（因子未確認を含む）':''}`,'warn')).join('')+
  `</div>${excluded.length>20?`<p class="muted">ほか${excluded.length-20}グループ</p>`:''}`;
}
let auto21Candidates=[],auto21LastPlanId='';
function normal167HorseOptions(){
 const sel=$('auto21Horse');if(!sel?.querySelectorAll)return;
 const normal=document.body?.classList?.contains('normal167');
 if(normal&&/^\d+$/.test(sel.value)){
  const row=auto21Candidates[Number(sel.value)];
  if(row)sel.value='family:'+encodeURIComponent(row.base);
 }
 for(const group of sel.querySelectorAll('optgroup')){group.hidden=!!normal;group.disabled=!!normal;}
}
function auto21RefreshCandidates(){
 const sel=$('auto21Horse');if(!sel)return;
 const previousValue=sel.value;
 const previous=auto21Candidates[Number(previousValue)];
 const oldSignature=previous?window.DabimasCandidateSelector43?.signature(previous):'';
 const goal=$('auto21Goal')?.value||'balance';
 const source=getCandidates(0).filter(c=>c.set.length===3);
 const api=window.DabimasCandidateSelector43, familiesApi=window.DabimasFamilySearch46;
 // Keep every eligible same-name variant trio up to an explicit global cap.
 // Family selection then compares ALL retained trios in that family (up to 24),
 // rather than forcing the user to pick a trio before the other ancestors exist.
 auto21Candidates=api?api.choose(source,goal,40,240):[];
 const families=familiesApi?familiesApi.families(auto21Candidates):[];
 sel.innerHTML=auto21Candidates.length?
   families.map(f=>`<option value="family:${encodeURIComponent(f.name)}">${esc(f.name)}（至高一次候補 ${f.count}組を内部比較）</option>`).join('')+
   '<option value="auto">中心馬の馬名も自動選択（別馬名優先・最大6組）</option>'+
   '<optgroup label="詳細指定：異因名3頭の組合せ">'+
   auto21Candidates.map((c,i)=>`<option value="${i}">${esc(c.base)}：${esc(c.set.map(r=>r.variant||r.id).join('・'))}（${c.kinds.length}種類／研究指数${c.researchScore}）</option>`).join('')+'</optgroup>':
   '<option value="">候補なし（取得済み3因名を確認）</option>';
 const index=auto21Candidates.findIndex(c=>c.signature===oldSignature);
 if(previousValue==='auto')sel.value='auto';
 else if(previousValue.startsWith('family:')&&[...sel.options].some(o=>o.value===previousValue))sel.value=previousValue;
 else if(index>=0)sel.value=String(index);
 else if(families.length)sel.value=`family:${encodeURIComponent(families.find(f=>f.name==='ディープインパクト')?.name||families[0].name)}`;
 $('auto21CandidateNote').textContent=auto21Candidates.length?
   `取得済みの至高一次候補${auto21Candidates.length}組／${families.length}馬名。馬名を選ぶと因名セットを内部比較します（1馬名最大24組・全体240組）。権利数0も対象。外部・ゲーム内成立は未確認です。`:
   (Object.values(state.owned).filter(v=>v?.owned).length===0?'この端末は所持0頭からの新規開始です。データ管理で公開CSVを読み込み、種牡馬図鑑から所持馬を登録してください。PCの所持情報は自動同期されません。':'取得済みの同名3頭・因子6種類以上の候補がありません。公開マスター・所持チェックを確認してください。');
 normal167HorseOptions();
 const exclusions=$('auto21Exclusions95');if(exclusions)exclusions.innerHTML=auto21ExclusionHtml95();
}

function auto21SetResearch(p,base){
 const ch=chain09Data(p);ch.mares={...base.choices};ch.outputs={};ch.xId=base.xId;ch.finalSex='male';
 p.routeDraft.xSire=isMaternalDDS67(p)?base.xId:isMaternal66(p)?'':base.xId;
 const x=findParentHorse(base.xId);
 if(x&&(!isMaternal66(p)||isMaternalDDS67(p)))p.routeDraft.xSireSnapshot={id:x.id,name:x.name,variant:x.variant,lineage:x.lineage,factors:[...(x.factors||[])],ancestry:x.ancestry||[]};
 const slots=p.routeDraft.slots,ms=ch.mares;
 const texts=isMaternal66(p)?maternalApi67(p).steps(slots,ms,isMaternalDDS67(p)?base.xPrep?'自家製締め肌父A（1代仕込み）':base.xId:undefined).map(x=>x.cross):[`${slots.g3} × ${ms[1]} → A1牡`,`A1牡 × ${ms[2]} → A2牡`,`${slots.g4} × ${ms[3]} → B1牡`,`B1牡 × ${ms[4]} → B2牡`,`${slots.g5} × ${ms[5]} → C1牡`,`C1牡 × ${ms[6]} → C2牝`,`${base.xId} × C2牝 → C3牝`,'B2牡 × C3牝 → 最終繁殖牝馬M','A2牡 × M牝 → 公式BC候補'];
 p.steps.slice(0,9).forEach((s,i)=>{s.cross=texts[i];s.done=false;s.minSP='';s.minST='';s.result='';if(v27MaleCore(i+1,p))s.wantedFactors=v27FactorGoal(p);});
 p.research10={createdAt:nowISO(),sortIndex:base.idx,summary:{sp:base.sp,st:base.st,spL:base.spL,stL:base.stL,otherCrosses:base.extra.length},sourcePlanId:'',mareScope:'meihin',
  xSelection31:{candidateCount:base.xSearchCount||0,selected:base.xId,lineage:base.xLineage,
    tiedCount:base.xTieCount||1, tiedIds:base.xTieIds||[base.xId],
    extraIndependentCrosses:(base.extraEffective||[]).map(c=>c.name),crossFactorCounts:base.extraFactorCounts||{},
    method:isMaternalDDS67(p)?'見事4＋面白8枠から締め肌父を先行逆算（超完璧・工程数優先）':isMaternal66(p)?'名牝7枠の上限付き探索・補助X不要（成立未確認）':'取得済みXを全件比較・6牝馬は候補数制限付き・研究用順位',verified:false}};
}
// v2.3 — Dependency-aware, variable-length preparation graph.
// Only visible sire positions in the final five-generation pedigree can justify a
// bloodline-related preparation.  This is a BOUNDED beam search, NOT a proven
// global optimum, a game-rule validator, or a numerical SP/ST/nitro prediction.
// The six base mares and X sire are taken from the already selected 9-step plan.
const HARD23_BRANCHES={1:{label:'P1',prefix:'SSD',max:2},2:{label:'P2',prefix:'SD',max:3},3:{label:'Q1',prefix:'DSSD',max:1},4:{label:'Q2',prefix:'DSD',max:2},6:{label:'R2',prefix:'DDDD',max:1}};
const HARD23_LEFT=[1,2],HARD23_RIGHT=[3,4,6];
function hard23Signature(grafts){return Object.keys(HARD23_BRANCHES).map(n=>n+':'+(grafts[n]||[]).join(',')).join('|');}
function hard23Clone(grafts){const out={};for(const n of Object.keys(HARD23_BRANCHES))out[n]=[...(grafts[n]||[])];return out;}
function hard23Trial(p,grafts={},goal=p.goal||'balance',xPlan=null){
 const ch=chain09Data(p),slots=p.routeDraft?.slots||{},prepared={},parents={},outputs={},matings173=[];
 for(const n of [1,2,3,4,5,6]){
  let mare=findParentHorse(ch.mares[n]);
  if(!mare||horseSex(mare)!=='female')return {error:`工程${n}の基礎繁殖牝馬が見つかりません`};
  const stack=grafts[n]||[],def=HARD23_BRANCHES[n];
  if(stack.length&&(!def||stack.length>def.max))return {error:`工程${n}に5代外の無効な仕込みがあります`};
  prepared[n]=[];
  for(let j=0;j<stack.length;j++){
   const sire=findParentHorse(stack[j]);
   if(!sire||!isOwned(sire)||horseSex(sire)!=='male'||!(sire.ancestry||[]).length)return {error:`仕込み工程${n}-${j+1}の取得済み種牡馬が未登録`};
   const ped=getFoalPedigree(sire,mare);
   if(ped.known!==31||ped.conflicts.length||ped.transmission?.conflicts.length)return {error:`仕込み工程${n}-${j+1}の血統が未完成です`};
   const child={id:`__h23_${n}_${j}`,name:`仕込み${n}-${j+1}`,sex:'female',isHomebred:true,factors:[],lineage:sire.lineage||'',fatherId:sire.id,motherId:mare.id,
    ancestry:ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
   matings173.push({id:`P:${n}:${j+1}`,sire,mare,ped});
   prepared[n].push({sire,mother:mare,child,path:def.prefix+'D'.repeat(stack.length-1-j)+'S',baseStep:n});
   mare=child;
  }
  parents[n]=mare;
 }
 // Extra male-side preparation: sire X is a produced homebred stallion
 // rather than an assumed unowned extra source. Only 1-2 generations can
 // contribute a named sire to DDS/4-5 in the final foal window.
 const preparedX=[];let xOutput=null;
 if(xPlan?.mareIds?.length){
  if(xPlan.mareIds.length>2)return {error:'補助Xの仕込みが5代外になります'};
  let sire=findParentHorse(xPlan.sireId);
  if(!sire||!isOwned(sire)||horseSex(sire)!=='male'||!(sire.ancestry||[]).length)return {error:'取得済みの補助X仕込み種牡馬が見つかりません'};
  for(let j=0;j<xPlan.mareIds.length;j++){
   const mare=findParentHorse(xPlan.mareIds[j]);
   if(!mare||horseSex(mare)!=='female'||!(mare.ancestry||[]).length)return {error:'補助X用の公開牝馬が不明です'};
   const ped=getFoalPedigree(sire,mare);
   if(ped.known!==31||ped.conflicts.length||ped.transmission?.conflicts.length)return {error:'補助X用の血統が不完全です'};
   const child={id:`__h24_x${j}`,name:`補助種牡馬X${j+1}`,sex:'male',isHomebred:true,factors:[],lineage:sire.lineage||'',fatherId:sire.id,motherId:mare.id,
    ancestry:ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
   matings173.push({id:`X:${j+1}`,sire,mare,ped});
   preparedX.push({sire,mother:mare,child,path:'DDS'+'S'.repeat(xPlan.mareIds.length-j)});
   sire=child;xOutput=child;
  }
 }
 let final=null,finalSire=null,finalMare=null;
 for(let n=1;n<=9;n++){
  const d=CHAIN09_DEF[n-1];
  const sire=n===7&&xOutput?xOutput:(d.sireSlot?routeSnapshotMember(slots[d.sireSlot],p):d.sireStep?outputs[d.sireStep]:findParentHorse(ch.xId||p.routeDraft?.xSire||''));
  const mare=d.mareStep?outputs[d.mareStep]:parents[n];
  if(!sire||!mare||horseSex(sire)!=='male'||horseSex(mare)!=='female')return {error:`通常工程${n}の親馬が不明です`};
  const ped=getFoalPedigree(sire,mare);
  if(ped.known!==31||ped.conflicts.length||ped.transmission?.conflicts.length)return {error:`通常工程${n}の血統が不完全（${ped.known}/31）です`};
  outputs[n]={id:`__h23_foal_${n}`,name:`通常工程${n}の仮馬`,sex:d.sex,isHomebred:true,factors:[],lineage:sire.lineage||'',fatherId:sire.id,motherId:mare.id,
   ancestry:ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
  matings173.push({id:`C:${n}`,sire,mare,ped});
  if(n===9){final=ped;finalSire=sire;finalMare=mare;}
 }
 const at=new Map(final.rows.map(x=>[x.path,x]));
 const anchors=[['SSS','g3'],['DSSS','g4'],['DDDSS','g5']].every(([path,slot])=>{
  const wanted=routeSnapshotMember(slots[slot],p),actual=at.get(path);
  return anchorIdentity92(actual,wanted,slots[slot]).ok;
 });
 if(!anchors)return {error:'至高3×4×5の固定祖先が変化しました'};
 const cross=effectiveCrossFactors16(final.rows,p),t={final,finalSire,finalMare,cross,prepared,preparedX,outputs,matings173,grafts:hard23Clone(grafts),xPlan:xPlan?{sireId:xPlan.sireId,mareIds:[...(xPlan.mareIds||[])]}:null};
 t.metrics=prep19Score(t,goal);
 t.stages=9+Object.values(grafts).reduce((s,v)=>s+(v||[]).length,0)+preparedX.length;
 return t;
}

// v174: a separate route-aware trial path. The legacy v2.3/2.4 trial remains
// untouched for mild regression and older saved plans.
function hard174Trial(p,grafts={},goal=p.goal||'balance',xPlan=null){
 const api=window.DabimasHardSearch174,defs=chain09Definitions(p),info=api?.graph(defs);
 if(!info?.valid)return {error:'v174親子グラフの検査に失敗：'+(info?.errors||[]).join('／')};
 const byStep=new Map(info.branches.map(b=>[b.step,b]));
 const ch=chain09Data(p),slots=p.routeDraft?.slots||{},prepared={},parents={},outputs={},matings173=[];
 for(const d of defs){
  if(!d.mareInput)continue;
  const n=d.n,baseId=ch.mares[n],base=findParentHorse(baseId);
  if(!base||horseSex(base)!=='female'||!base.ancestry?.length)return {error:`工程${n}の基礎繁殖牝馬が未登録`};
  let mare=base;prepared[n]=[];
  const stack=grafts[n]||[],b=byStep.get(n);
  if(!Array.isArray(stack)||stack.length>(b?.max||0))return {error:`工程${n}の追加仕込みが最終5代に残りません`};
  for(let j=0;j<stack.length;j++){
   const sire=findParentHorse(stack[j]);
   if(!sire||!isOwned(sire)||horseSex(sire)!=='male'||!sire.ancestry?.length)return {error:`工程${n}の取得済み種牡馬が不明`};
   const ped=getFoalPedigree(sire,mare);
   if(!api||!window.DabimasHardQuality173.safePed(ped))return {error:`工程${n}仕込みの31枠・近親・継承が不整合`};
   const child={id:`__h174_${n}_${j}`,name:`v174仕込み${n}-${j+1}`,sex:'female',isHomebred:true,factors:[],lineage:sire.lineage||'',fatherId:sire.id,motherId:mare.id,
    ancestry:ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
   prepared[n].push({sire,mother:mare,child,path:b.visible[stack.length-j-1],baseStep:n});
   matings173.push({id:`P:${n}:${j+1}`,sire,mare,ped});mare=child;
  }
  parents[n]=mare;
 }
 let xOutput=null;const preparedX=[];
 const xStep=defs.find(d=>d.sireInput);
 if(xPlan?.mareIds?.length){
  if(!xStep||xPlan.mareIds.length>2)return {error:'補助Xの工程が不適切'};
  let sire=findParentHorse(xPlan.sireId);
  if(!sire||!isOwned(sire)||horseSex(sire)!=='male'||!sire.ancestry?.length)return {error:'補助Xの取得済み種牡馬が不明'};
  for(let j=0;j<xPlan.mareIds.length;j++){
   const mare=findParentHorse(xPlan.mareIds[j]);
   if(!mare||horseSex(mare)!=='female'||!mare.ancestry?.length)return {error:'補助Xの基礎名牝が不明'};
   const ped=getFoalPedigree(sire,mare);
   if(!window.DabimasHardQuality173.safePed(ped))return {error:'補助Xの祖先31枠・近親・継承が不整合'};
   const child={id:`__h174_x_${j}`,name:`v174補助X${j+1}`,sex:'male',isHomebred:true,factors:[],lineage:sire.lineage||'',fatherId:sire.id,motherId:mare.id,
    ancestry:ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
   matings173.push({id:`X:${j+1}`,sire,mare,ped});
   preparedX.push({sire,mother:mare,child,path:'X'+j,targetStep:xStep.n});sire=child;xOutput=child;
  }
 }
 let final=null,finalSire=null,finalMare=null;
 for(const d of defs){
  const n=d.n;
  const sire=d.sireSlot?routeSnapshotMember(slots[d.sireSlot],p):d.sireStep?outputs[d.sireStep]:(xOutput||findParentHorse(ch.xId||p.routeDraft?.xSire||''));
  const mare=d.mareStep?outputs[d.mareStep]:parents[n];
  if(!sire||!mare||horseSex(sire)!=='male'||horseSex(mare)!=='female')return {error:`基本工程${n}の親馬・性別が不正`};
  const ped=getFoalPedigree(sire,mare);
  if(!window.DabimasHardQuality173.safePed(ped))return {error:`基本工程${n}の31枠・近親・継承に不整合`};
  outputs[n]={id:`__h174_core_${n}`,name:`v174基本工程${n}仮馬`,sex:d.sex,isHomebred:true,factors:[],lineage:sire.lineage||'',fatherId:sire.id,motherId:mare.id,
   ancestry:ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}))};
  matings173.push({id:`C:${n}`,sire,mare,ped});
  if(n===9){final=ped;finalSire=sire;finalMare=mare;}
 }
 const at=new Map((final?.rows||[]).map(a=>[a.path,a]));
 if(!anchorPositions66(p).every(([path,slot])=>anchorIdentity92(at.get(path),routeSnapshotMember(slots[slot],p),slots[slot]).ok))return {error:'最終至高祖先の配置が変化しました'};
 const t={final,finalSire,finalMare,cross:effectiveCrossFactors16(final.rows,p),prepared,preparedX,outputs,matings173,
  grafts:api.cloneGrafts(grafts,info.branches),xPlan:xPlan?{sireId:xPlan.sireId,mareIds:[...xPlan.mareIds]}:null,
  route174:p.routeDraft?.layout||'legacy',branchInfo174:info};
 t.stages=9+Object.values(t.grafts).reduce((n,v)=>n+v.length,0)+preparedX.length;
 t.metrics=prep19Score(t,goal);
 return t;
}
// v2.4: all owned 2-/3-factor named variants are eligible for additional
// independent crosses. The older v1.7 UI still retains its original 3-factor
// options, avoiding silent changes to existing saved plans.
function hard24PairChoices(p,goal='balance'){
 const anchors=new Set(Object.values(p.routeDraft?.slots||{}).map(v=>key(splitName(v).name)));
 const byName=new Map();
 for(const r of maleRows()){
  if(!isOwned(r)||!r.variant||!(r.factors||[]).length||r.factors.length<2||!(r.ancestry||[]).length||anchors.has(key(r.name)))continue;
  const k=key(r.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(r);
 }
 const pairs=[];
 for(const group of byName.values())for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
  const a=group[i],b=group[j];if(key(a.id)===key(b.id)||key(a.variant)===key(b.variant))continue;
  const factors=[...a.factors,...b.factors],kinds=new Set(factors),sp=factors.filter(x=>['短','速','走'].includes(x)).length,st=factors.filter(x=>['長','中','底'].includes(x)).length;
  const type=a.factors.length===3&&b.factors.length===3?'3+3':a.factors.length===2&&b.factors.length===2?'2+2':'3+2';
  const pref=goal==='speed'?sp*2+st:goal==='stamina'?st*2+sp:sp+st;
  const strength=pref+kinds.size*1.5+lineageInterest(a.lineage,goal)+lineageInterest(b.lineage,goal);
  pairs.push({id:a.id+'|'+b.id,name:a.name,a,b,sp,st,factors,type,strength});
 }
 return pairs.sort((a,b)=>b.strength-a.strength||a.name.localeCompare(b.name,'ja'));
}
function hard23Pool(p,goal){
 const ranked=hard24PairChoices(p,goal),selected=[],used=new Set();
 const add=(item)=>{if(!item||used.has(item.id)||selected.length>=24)return;selected.push(item);used.add(item.id);};
 // Reserve room for 2-factor bloodlines and diverse base names. The 24-entry
 // bound is a performance ceiling, NOT proof that all owned studs were searched.
 for(const [kind,limit] of [['3+3',8],['3+2',8],['2+2',5]]){
  let seenNames=new Set(),n=0;
  for(const pair of ranked.filter(x=>x.type===kind)){
   if(seenNames.has(key(pair.name)))continue;
   add(pair);seenNames.add(key(pair.name));if(++n>=limit)break;
  }
 }
 const names=new Set(selected.map(x=>key(x.name)));
 for(const pair of ranked){if(!names.has(key(pair.name))){add(pair);names.add(key(pair.name));}}
 for(const pair of ranked)add(pair);
 const types=Object.fromEntries(['3+3','3+2','2+2'].map(type=>[type,ranked.filter(x=>x.type===type).length]));
 return {all:ranked.length,shortlist:selected,types};
}
// STEP1: use existing checked pedigree/cross engines, without modifying mild-mode ranking.
function hardQuality173Html(report){
 const q=report?.selected;if(!q?.valid)return '';
 const f=q.factor,c=q.cross,l=q.lines,th=k=>{const x=q.closing[k];return x?.superPerfect==='成立'?'超完璧・一次判定':x?.perfect==='成立'?'完璧・一次判定':x?.perfect==='不成立'&&x?.superPerfect==='不成立'?'条件外':'未確認';};
 const fac=counts=>['短','速','長','走','中','底'].map(x=>x+' '+(counts?.[x]??'未確認')).join(' ／ ');
 return `<details class="prod-optional" open><summary>v173 STEP1｜本気型・配合品質の研究評価</summary>
 <p class="muted">指定3頭：${q.anchor.kinds.length}種類（一次条件）／余剰因子内訳 ${esc(fac(q.anchor.surplus))}。全兄弟姉妹・至高成立はゲーム内未確認。</p>
 <p class="muted">最終31枠の本人因子記録 ${f.known}/31（実測0 ${f.verifiedZero}・未知 ${f.missing.length}・不正 ${f.invalid.length}）。${esc(fac(f.counts))}。短/速/長の研究ニトロ段階 ${f.stages['短']}/${f.stages['速']}/${f.stages['長']}。実能力・公式加算値ではありません。</p>
 <p class="muted">4代目の独立ライン（指定祖先経路を除く）SP ${l.fourth.sp}・ST ${l.fourth.st}／5代目だけのライン SP ${l.fifthOnly.sp}・ST ${l.fifthOnly.st}／4代の延長線 ${l.fifthContinuation.slots}枠は重複加点しません。5代外の父母血統は参考のみ。</p>
 <p class="muted">追加独立クロス記録 ${c.documented}組・未確認 ${c.unresolved}組。${esc(fac(c.counts))}。指定馬・派生重複は追加加点なし。</p>
 <p class="muted">締め種 ${esc(th('sire'))}／締め肌 ${esc(th('mare'))}／近親注意 ${q.risk.short.length}組／目標距離 ${esc(q.distance?.note||'未確認')}。</p>
 <p class="muted">基準案との共通記録 ${report.comparison?.commonSlots??'未確認'}/31。観測改善：${esc(report.comparison?.gains?.join('・')||'なし')} ／ 観測減少：${esc(report.comparison?.losses?.join('・')||'なし')}。${report.comparison?.comparable?'同一記録条件で比較':'記録条件が異なるため総合優劣は未判定'}。</p>
 <p class="muted">評価 ${report.checked}案・一次除外 ${report.rejected}案。工程数は同一研究優先順でのみ使用。探索上限あり・能力優位や生産成功を保証しません。</p></details>`;
}
function hardQuality173(t,p,goal){
 const api=window.DabimasHardQuality173;if(!api||!t||t.error)return null;
 if(t.quality173?.goal===goal)return t.quality173;
 const by=new Map(t.final.rows.map(r=>[r.path,r]));
 const anchors=anchorPositions66(p).map(([path,slot])=>{
  const id=p.routeDraft?.slots?.[slot],wanted=routeSnapshotMember(id,p),current=map.get(key(id));
  return {path,id,name:wanted?.name||'',verified:!!current&&isOwned(current)&&horseSex(current)==='male'&&anchorIdentity92(by.get(path),wanted,id).ok};
 });
 const extras=window.DabimasMildCrossPairs138?.restrict({rows:t.final.rows,anchors,candidates:t.cross.crosses,aggregate:sumNamedVariants16});
 const theory=currentParentTheory68();const stage=id=>t.matings173?.find(x=>x.id===id);
 const matings=(t.matings173||[]).map(m=>{
  const owned=m.sire?.isHomebred||!!map.get(key(m.sire?.id))&&isOwned(m.sire);
  const publicMare=m.mare?.isHomebred||!!map.get(key(m.mare?.id));
  return {id:m.id,blocked:!api.safePed(m.ped)||!owned||!publicMare,unknown:!!(m.ped.directAncestor?.unknown||m.ped.closeCross65?.unknown)};
 });
 const sib=window.DabimasMildSiblings95?.inspect({plan:{source:{members:anchors.map(a=>({name:a.name,id:a.id}))}},pedigree:t.final});
 if(!sib||sib.blocked)matings.push({id:'至高兄弟姉妹の既知衝突・検証不能',blocked:true});
 const center=map.get(key(p.routeDraft?.slots?.g3));
 const distance=window.DabimasDistance54?.assess(p.target||'',center)||null;
 const q=api.inspect(t,{goal,anchors,classify:line=>{const k=canonicalLine(line);return {sp:BONUS_SPEED.has(k),st:BONUS_STAMINA.has(k),major:BONUS_MAJOR.has(k)};},
  extraCrosses:extras?.filtered||[],theory:{sire:theory?.inspect(stage('C:2')?.ped),mare:theory?.inspect(stage('C:8')?.ped)},distance,matings});
 if(q.valid){q.siblings=sib;q.parentHorizon={sire:(t.finalSire?.ancestry||[]).filter(r=>kanaPath(r.path).length===5).map(r=>({path:'S'+kanaPath(r.path),line:r.line||'',name:r.horse||r.name||''})),mare:(t.finalMare?.ancestry||[]).filter(r=>kanaPath(r.path).length===5).map(r=>({path:'D'+kanaPath(r.path),line:r.line||'',name:r.horse||r.name||''})),caveat:'父母5代・産駒6代相当の参考資料。最終31枠のニトロ・クロスに加算しない。'};}
 t.quality173=q;return q;
}
function hard40Decision(base,candidate,goal){return window.DabimasHardQuality173?.decision(base?.quality173,candidate?.quality173)||{adopt:false,reason:'評価モジュール未読込'};}
function hard40Compare(a,b,goal){return window.DabimasHardQuality173?.compare(a?.quality173,b?.quality173)??0;}
function hard23Search(p,goal=p.goal||'balance',budget=1000){
 const empty=hard23Clone({}),initial=hard23Trial(p,empty,goal);
 if(initial.error)return {error:initial.error};
 if(!hardQuality173(initial,p,goal)?.valid)return {error:"本気型の指定祖先・取得済み・途中工程の一次検査に失敗しました"};
 const pool=hard23Pool(p,goal),bestBySignature=new Map(),dedup=new Set([hard23Signature(empty)]);
 let beam=[initial],best=initial,tested=0,valid=0,pruned=false,depth=0;
 const auditTrials=[initial];
 let qualitySampled=1,qualityChecked=1,qualityRejected=0;
 const evaluate173=t=>{const q=hardQuality173(t,p,goal);qualityChecked++;if(!q?.valid){qualityRejected++;return false;}qualitySampled++;return true;}; // v172: read-only Pareto evidence; never controls legacy selection
 let acceptedAudit172=0;
 const keepAudit172=t=>{acceptedAudit172++;if(auditTrials.length<96)auditTrials.push(t);};
 // A pair of owned variants is grafted into opposite sides in one search move.
 // All intermediate births stay ordered, and all 31 sire paths are recalculated.
 outer:for(depth=0;depth<4;depth++){
  const next=[];
  moveLoop:for(const current of beam){
   for(const pair of pool.shortlist){
    for(const swap of [false,true]){
     for(const left of HARD23_LEFT)for(const right of HARD23_RIGHT){
      if((current.grafts[left]||[]).length>=HARD23_BRANCHES[left].max||(current.grafts[right]||[]).length>=HARD23_BRANCHES[right].max)continue;
      const grafts=hard23Clone(current.grafts);
      grafts[left].push(swap?pair.b.id:pair.a.id);grafts[right].push(swap?pair.a.id:pair.b.id);
      const signature=hard23Signature(grafts);if(dedup.has(signature))continue;dedup.add(signature);
      if(tested>=budget){pruned=true;break moveLoop;}
      tested++;
      const trial=hard23Trial(p,grafts,goal);if(trial.error||!evaluate173(trial))continue;
      valid++;
      const name=key(pair.name);
      const added=trial.quality173.cross.extra.some(x=>key(x.name)===name&&x.complete&&!current.quality173.cross.extra.some(y=>key(y.name)===name&&y.complete));
      if(!added||!hard40Decision(current,trial,goal).adopt)continue;
      keepAudit172(trial);next.push(trial);
     }
    }
   }
  }
  if(!next.length)break;
  next.sort((a,b)=>hard40Compare(a,b,goal));
  const unique=[];for(const t of next){if(unique.some(x=>hard23Signature(x.grafts)===hard23Signature(t.grafts)))continue;unique.push(t);if(unique.length>=3)break;}
  for(const t of unique)bestBySignature.set(hard23Signature(t.grafts),t);
  beam=unique;
  for(const t of beam){if(hard40Decision(best,t,goal).adopt)best=t;}
  if(pruned)break;
 }
 // Single extra preparation only when it improves a visible 4/5-gen lineage or
 // adds effective independently resolved cross factors; no decorative generations.
 const anchorNames=new Set(Object.values(p.routeDraft?.slots||{}).map(id=>key(splitName(id).name)));
 const solo=maleRows().filter(r=>isOwned(r)&&r.ancestry?.length&&r.factors.length>=2&&!anchorNames.has(key(r.name)));
 const soloScore=r=>lineageInterest(r.lineage,goal)*3+(r.factors||[]).reduce((v,f)=>v+((goal==='speed'&&['走','速','短'].includes(f))||(goal==='stamina'&&['長','中','底'].includes(f))?2:1),0);
 solo.sort((a,b)=>soloScore(b)-soloScore(a)||a.id.localeCompare(b.id,'ja'));
 const soloList=[...solo.filter(r=>r.factors.length===3).slice(0,24),...solo.filter(r=>r.factors.length===2).slice(0,24)];
 for(const n of Object.keys(HARD23_BRANCHES)){
  if((best.grafts[n]||[]).length>=HARD23_BRANCHES[n].max)continue;
  for(const sire of soloList){
   if(tested>=budget){pruned=true;break;}
   tested++;
   const grafts=hard23Clone(best.grafts);grafts[n].push(sire.id);
   const trial=hard23Trial(p,grafts,goal);if(trial.error||!evaluate173(trial))continue;valid++;
   if(!hard40Decision(best,trial,goal).adopt)continue;
   keepAudit172(trial);best=trial;
  }
 }
 // v2.4 also searches the formerly fixed DDS stud branch. Producing the
 // extra sire takes one/two real matings, not a fictitious pedigree edit.
 const xSires=solo.slice(0,24);
 const baseMares=Object.values(chain09Data(p).mares||{}).map(findParentHorse).filter(r=>r&&horseSex(r)==='female');
 const candidates=mareRows().filter(r=>r.ancestry?.length&&mareRank12(r).value==='名牝');
 candidates.sort((a,b)=>lineageInterest(b.lineage,goal)-lineageInterest(a.lineage,goal)||a.id.localeCompare(b.id,'ja'));
 const mares=[...new Map([...baseMares,...candidates].map(r=>[key(r.id),r])).values()].slice(0,9);
 let bestX=null;
 for(const sire of xSires){
  for(const mare of mares){
   if(tested>=budget){pruned=true;break;}
   tested++;
   const trial=hard23Trial(p,best.grafts,goal,{sireId:sire.id,mareIds:[mare.id]});
   if(trial.error||!evaluate173(trial))continue;valid++;
   if(!hard40Decision(best,trial,goal).adopt)continue;
   keepAudit172(trial);if(!bestX||hard40Decision(bestX,trial,goal).adopt)bestX=trial;
  }
  if(tested>=budget)break;
 }
 if(bestX){
  const first=bestX.xPlan.mareIds[0],sireId=bestX.xPlan.sireId;
  // In the second layer, the first new sire is the father of the next one.
  for(const mare of mares){
   if(tested>=budget){pruned=true;break;}tested++;
   const trial=hard23Trial(p,bestX.grafts,goal,{sireId,mareIds:[first,mare.id]});
   if(trial.error||!evaluate173(trial))continue;valid++;
   if(hard40Decision(bestX,trial,goal).adopt){keepAudit172(trial);bestX=trial;}
  }
  if(hard40Decision(best,bestX,goal).adopt)best=bestX;
 }
 const audit172=window.DabimasHardAudit172?.frontier([...auditTrials,best],goal,6)||null;
 if(audit172){audit172.sampled=auditTrials.length+1;audit172.acceptedCount=acceptedAudit172;
  audit172.evidenceLimited=acceptedAudit172>=96;}
 const quality173={version:173,checked:qualityChecked,rejected:qualityRejected,baseline:initial.quality173,selected:best.quality173,comparison:window.DabimasHardQuality173.compareEvidence(best.quality173,initial.quality173),sampled:qualitySampled,searchComplete:false,gameVerified:false};
 return {best,baseline:initial,tested,valid,pruned,audit172,quality173,pairTypes:pool.types,eligiblePairs:pool.all,shortlist:pool.shortlist.length,
  evaluatedFoundations:1,guarantee:'部分探索・至高成立未確認'};
}
// v174 STEP2: each foundation, visible maternal branch and X sire has its own
// finite budget. Candidate combinations are evaluated only as actual foal
// pedigrees. No synthetic cross factors or assumed SP/ST are introduced.
function hard174Search(p,goal=p.goal||'balance',budget=1800){
 const api=window.DabimasHardSearch174,qa=window.DabimasHardQuality173,info=api?.graph(chain09Definitions(p));
 if(!info?.valid)return {error:'3ルートの基本工程が不正：'+(info?.errors||[]).join('／')};
 const allocation=api.budgets(info.branches,budget,{withX:!!chain09Definitions(p).find(d=>d.sireInput)}),baseGrafts=api.cloneGrafts({},info.branches);
 const baselineDraft=JSON.parse(JSON.stringify(p)),initial=hard174Trial(baselineDraft,baseGrafts,goal);
 if(initial.error)return {error:initial.error};
 if(!hardQuality173(initial,baselineDraft,goal)?.valid)return {error:'至高指定祖先・最終31枠・親子関係の一次条件を確認できません'};
 let draft=baselineDraft,best=initial,tested=0,valid=0,rejected=0,pruned=false,foundationChecked=0,xChecked=0;
 const audited=[initial],tried=new Set(),byBranch={},shortlist=[],selected=[];
 const check=(d,g,x=null)=>{
  const k=api.signature(g,x,[d.chain09?.mares,d.routeDraft?.layout,d.routeDraft?.xSire]);
  if(tried.has(k)||tested>=budget)return null;
  tried.add(k);tested++;
  const t=hard174Trial(d,g,goal,x);
  if(t.error){rejected++;return null;}
  const q=hardQuality173(t,d,goal);
  if(!q?.valid){rejected++;return null;}
  valid++;if(audited.length<96)audited.push(t);
  t.foundation=JSON.stringify(d.chain09?.mares||{});return t;
 };
 const better=(a,b)=>hard40Compare(a,b,goal)<0;
 const choose=(d,t)=>{if(!t||!better(t,best))return false;best=t;draft=d;return true;};
 const goalFactors=goal==='stamina'?['長','中','底']:goal==='speed'?['短','速','走','中']:['短','速','長','走','中'];
 const anchorNames=new Set(Object.values(p.routeDraft?.slots||{}).map(id=>key(splitName(id).name)));
 const sires=maleRows().filter(r=>isOwned(r)&&r.factors?.length>=1&&r.ancestry?.length&&r.variant&&!anchorNames.has(key(r.name)));
 const relevance=r=>(r.factors||[]).reduce((v,f)=>v+(goalFactors.includes(f)?2:1),0)+lineageInterest(r.lineage,goal);
 sires.sort((a,b)=>relevance(b)-relevance(a)||a.id.localeCompare(b.id,'ja'));
 const bucket=n=>sires.filter(r=>r.factors.length===n);
 const pool=[];const seen=new Set(),add=r=>{if(!r||seen.has(key(r.id)))return;seen.add(key(r.id));pool.push(r);};
 // Diverse factor count buckets preserve one-factor owned studs, including rights=0.
 // Interleave known factor-count groups so small branch budgets can reach
 // one-factor candidates instead of exhausting the 3-factor pool first.
 const tiers=[bucket(3),bucket(2),bucket(1)];
 for(let i=0;i<16;i++)for(const tier of tiers)add(tier[i]);
 for(let k of [3,2,1])for(const r of bucket(k).slice(0,32))add(r);
 for(const r of sires.slice(0,140))add(r);
 const publicMares=mareRows().filter(r=>r.ancestry?.length&&mareRank12(r).value==='名牝');
 publicMares.sort((a,b)=>lineageInterest(b.lineage,goal)-lineageInterest(a.lineage,goal)||a.id.localeCompare(b.id,'ja'));
 const originally=chain09Data(p).mares;
 const foundationPool=[...new Map([...Object.values(originally).map(findParentHorse).filter(Boolean),...publicMares].map(m=>[key(m.id),m])).values()];
 // Foundation choice is made before the paired branch search. A new foundation
 // survives only if all 31 ancestor records and both closing matings still pass.
 const foundationSteps=chain09Definitions(p).filter(d=>d.mareInput).map(d=>d.n);
 const eachFoundation=Math.min(9,Math.ceil(allocation.foundations/Math.max(1,foundationSteps.length)));
 for(const n of foundationSteps){let attempts=0;
  for(const mare of foundationPool){if(attempts>=eachFoundation||foundationChecked>=allocation.foundations||tested>=budget)break;
   if(key(mare.id)===key(originally[n]))continue;
   attempts++;foundationChecked++;
   const variant=JSON.parse(JSON.stringify(baselineDraft));chain09Data(variant).mares[n]=mare.id;
   const t=check(variant,baseGrafts);choose(variant,t);
  }
 }
 // Branch candidate portfolios are computed relative to the chosen full
 // foundation. An improvement only to one branch may be insufficient, but
 // independently retained candidates can yield a better 31-slot combination.
 const branchDraft=draft;
 for(const b of info.branches){
  const branchQuota=Math.floor((allocation.branch[b.step]||0)*0.7);
  const start=tested,singles=[],seedLimit=Math.max(1,Math.floor(branchQuota*.65));let oneFactorAttempted=0;
  for(const sire of pool){if(tested-start>=seedLimit||tested>=budget)break;
   const g=api.cloneGrafts({},info.branches);g[b.step].push(sire.id);
   if(sire.factors.length===1)oneFactorAttempted++;
   const t=check(branchDraft,g);if(t)singles.push(t);
  }
  const first=api.portfolio(singles,(a,b)=>hard40Compare(a,b,goal),5);
  const ladder=[...first];
  if(b.max>1){
   for(const parent of first.slice(0,3))for(const sire of pool){
    if(tested-start>=branchQuota||tested>=budget)break;
    if(parent.grafts[b.step].includes(sire.id))continue;
    const g=api.cloneGrafts(parent.grafts,info.branches);g[b.step].push(sire.id);
    const t=check(branchDraft,g);if(t)ladder.push(t);
   }
  }
  const winner=api.portfolio(ladder,(a,b)=>hard40Compare(a,b,goal),5);
  byBranch[b.step]={path:b.marePath,visible:b.visible,budget:allocation.branch[b.step],tested:tested-start,valid:ladder.length,
   kept:winner.length,oneFactorAttempted,oneFactorValid:singles.filter(t=>pool.find(x=>x.id===t.grafts[b.step][0])?.factors.length===1).length};
  shortlist.push({step:b.step,items:winner});
  for(const t of winner)choose(branchDraft,t);
 }
 // Combine alternatives from different branches and re-evaluate the entire
 // produced pedigree. Candidate unions are not a simulated direct ancestor edit.
 const combinations=Math.max(0,allocation.total-allocation.x-allocation.foundations-
   Object.values(byBranch).reduce((s,b)=>s+b.tested,0));
 const combosStart=tested;
 for(let i=0;i<shortlist.length;i++)for(let j=i+1;j<shortlist.length;j++){
  for(const a of shortlist[i].items.slice(0,3))for(const b of shortlist[j].items.slice(0,3)){
   if(tested-combosStart>=combinations||tested>=budget)break;
   const g=api.cloneGrafts({},info.branches);
   Object.assign(g,api.cloneGrafts(a.grafts,info.branches));
   for(const [step,list] of Object.entries(b.grafts))if(list.length)g[step]=[...list];
   choose(branchDraft,check(branchDraft,g));
  }
 }
 // A further round may combine the best two branches with a third one.
 for(const pack of shortlist)for(const t of pack.items.slice(0,3)){
  if(tested-combosStart>=combinations||tested>=budget)break;
  const g=api.cloneGrafts(best.grafts,info.branches);
  for(const [step,list] of Object.entries(t.grafts))if(list.length)g[step]=[...list];
  choose(branchDraft,check(branchDraft,g,best.xPlan));
 }
 // X is produced by actual owned stud × public mares (up to two generations),
 // not by borrowing an unowned master sire. One-factor studs are included.
 const xStart=tested,xMares=foundationPool.slice(0,12);
 if(chain09Definitions(p).some(d=>d.sireInput)){
  const xBase=best;
  const xs=[];
  for(const sire of pool.slice(0,Math.max(12,Math.ceil(allocation.x/4))))for(const mare of xMares){
   if(tested-xStart>=allocation.x||tested>=budget)break;
   xChecked++;const t=check(draft,xBase.grafts,{sireId:sire.id,mareIds:[mare.id]});if(t)xs.push(t);
  }
  for(const t of api.portfolio(xs,(a,b)=>hard40Compare(a,b,goal),4))choose(draft,t);
  const xFirst=api.portfolio(xs,(a,b)=>hard40Compare(a,b,goal),2);
  for(const t of xFirst)for(const mare of xMares){
   if(tested-xStart>=allocation.x||tested>=budget)break;
   xChecked++;choose(draft,check(draft,t.grafts,{sireId:t.xPlan.sireId,mareIds:[...t.xPlan.mareIds,mare.id]}));
  }
 }
 // Compare each removable mating against the best selected full candidate;
 // missing evidence stays unknown rather than counted as a benefit.
 const deletion174=api.examineDeletion(best,info.branches,(g,x)=>{
  const t=hard174Trial(draft,g,goal,x);if(!t.error)hardQuality173(t,draft,goal);return t;
 },qa.compareEvidence);
 const audit172=window.DabimasHardAudit172?.frontier([...audited,best],goal,6)||null;
 if(audit172){audit172.sampled=audited.length;audit172.tested=tested;audit172.searchLimited=tested>=budget;}
 const quality173={version:173,checked:tested+1,rejected,baseline:initial.quality173,selected:best.quality173,
  comparison:qa.compareEvidence(best.quality173,initial.quality173),sampled:valid+1,searchComplete:false,gameVerified:false};
 const search174={version:174,route:api.ROUTES[best.route174]||'旧配置',layout:best.route174,positions:info.positions,
  tested,valid,rejected,byBranch,foundations:foundationChecked,xChecked,portfolio:shortlist.reduce((n,b)=>n+b.items.length,0),
  siresEligible:sires.length,oneFactorEligible:sires.filter(x=>x.factors.length===1).length,rightsZeroEligible:sires.filter(x=>(state.owned[key(x.id)]?.rights||0)===0).length,
  pruned:tested>=budget,searchComplete:false,gameVerified:false,productionApproved:false};
 return {best,draft,baseline:initial,tested,valid,rejected,pruned:search174.pruned,audit172,quality173,deletion174,search174,
  eligiblePairs:sires.length,shortlist:search174.portfolio,evaluatedFoundations:foundationChecked+1,
  guarantee:'有限探索・至高成立未確認・実能力未知'};
}
function hard174SafeSave(p,t,goal,summary){
 const plans=state.plans.slice(),homebreds=state.homebreds.slice();
 try{
  const res=hard23Save(p,t,goal,summary,{mode:'hard174'});
  if(res?.error){state.plans=plans;state.homebreds=homebreds;return res;}
  const saved=getPlan(res.id),records=state.homebreds.filter(x=>x.planId===res.id);
  const guard=window.DabimasProductionGuard42?.verify(saved,records,homebreds);
  if(!saved||!guard?.ok||records.length!==t.stages||chain09Parents(saved,9).ped?.known!==31)throw Error('保存後の工程・親子・31枠が再検証できません');
  return res;
 }catch(e){state.plans=plans;state.homebreds=homebreds;
  // A previous persist may already have succeeded; re-save the prior snapshot.
  if(!stagingAuto21)persist();
  return {error:'v174保存の検査失敗・元の状態へ復旧：'+(e?.message||String(e))};}
}

function hard23Save(p,t,goal,summary={},options={}){
 if(!t||t.error)return {error:'保存可能な血統試算がありません'};
 if(options.mode==='mild'&&!(t.stages===10&&Array.isArray(t.grafts?.[6])&&t.grafts[6].length===1&&
  Object.entries(t.grafts).every(([n,list])=>n==='6'||!list?.length)&&!t.xPlan&&p?.mild58?.chosenSireId===t.grafts[6][0]))
  return {error:'マイルド型では母系1工程のみ追加できます。試算済みの選定種牡馬と工程数を確認してください'};
 const now=nowISO(),copy=JSON.parse(JSON.stringify(p));copy.id=uid();copy.createdAt=now;copy.updatedAt=now;copy.status='構想';copy.goal=goal;
 const extras=t.stages-9,recordIds={},records=[],ch=chain09Data(copy);ch.outputs={};
 const is174=options.mode==='hard174',branchInfo174=is174?window.DabimasHardSearch174.graph(chain09Definitions(copy)):null;
 const branchLabels174=new Map((branchInfo174?.branches||[]).map(b=>[b.step,b.label]));
 // Full plan ID suffix prevents collisions when crypto.randomUUID is unavailable.
 const planTag172=String(copy.id).slice(-24);
 copy.title=(p.title||'至高の配合').slice(0,110)+`（${options.mode==='mild'?'母系1代仕込み':'可変'}${t.stages}工程）`;
 copy.hard23={version:is174?174:24,sourcePlanId:p.id,createdAt:now,mode:is174?'hard-v174-route-aware':options.mode==='mild'?'mild-one-maternal-generation':'bounded-beam+dds',baseMares:{...ch.mares},
  grafts:is174?window.DabimasHardSearch174.cloneGrafts(t.grafts,branchInfo174.branches):hard23Clone(t.grafts),xPlan:t.xPlan?{...t.xPlan,mareIds:[...t.xPlan.mareIds]}:null,preparations:[],metrics:{...t.metrics},crossFactors:t.cross.total,
  independentCount:t.cross.independentCount,stages:t.stages,trials:summary.tested||0,shortlist:summary.shortlist||0,
  searchLimited:!!summary.pruned,confirmedTheory:false,
  audit172:summary.audit172?{...summary.audit172,searchLimited:!!summary.pruned,tested:summary.tested||0}:null};
 if(options.mode!=='mild'&&summary.quality173){copy.hard23.quality173=summary.quality173;copy.hard23.mode=is174?'hard-v174-multigeneration':'hard-quality173-bounded';}
 if(is174){copy.hard23.search174=summary.search174||null;copy.hard23.route=copy.routeDraft?.layout||'legacy';copy.hard23.deletion174=summary.deletion174||null;copy.hard23.routePositions174=branchInfo174.positions;}
 // All birth dependencies are recorded explicitly; existing user data and plans stay intact.
 for(const n of (is174?Object.keys(t.prepared||{}).map(Number).sort((a,b)=>a-b):[1,2,3,4,5,6])){
  for(const [j,r] of (t.prepared[n]||[]).entries()){
   const name=`v24仕込み${is174?(branchLabels174.get(n)||'M'+n):HARD23_BRANCHES[n].label}-${j+1}_${planTag172}`,id=homeId(name);
   const motherId=recordIds[r.mother.id]||r.mother.id;
   const rec={id,name,sex:'female',mode:'draft',sp:'',st:'',factors:[],lineage:r.sire.lineage||'',lineageAssumed:!!r.sire.lineage,
    fatherId:r.sire.id,motherId,ancestry:r.child.ancestry.map(a=>({...a,factors:[...a.factors]})),
    planId:copy.id,stepNo:null,hard23BaseStep:n,createdAt:now,updatedAt:now,
    note:'v2.4研究用の未生産仮馬。本人因子・SP/ST・ゲーム内成立は未確認。'};
   records.push(rec);recordIds[r.child.id]=id;
   copy.hard23.preparations.push({order:records.length,label:is174?(branchLabels174.get(n)||'M'+n):HARD23_BRANCHES[n].label,father:rec.fatherId,mother:rec.motherId,foal:id,
    targetStep:n,path:r.path,sex:'牝',minSP:'',minST:'',done:false});
   ch.mares[n]=id;
  }
 }
 for(const [j,r] of (t.preparedX||[]).entries()){
  const name=`v24補助X-${j+1}_${planTag172}`,id=homeId(name);
  const rec={id,name,sex:'male',mode:'draft',sp:'',st:'',factors:[],lineage:r.child.lineage||'',lineageAssumed:!!r.child.lineage,
   fatherId:recordIds[r.sire.id]||r.sire.id,motherId:r.mother.id,
   ancestry:r.child.ancestry.map(a=>({...a,factors:[...a.factors]})),planId:copy.id,stepNo:null,createdAt:now,updatedAt:now,
   note:'v2.4補助X父系の仕込み。牡馬として残す。本人因子、SP/ST、ゲーム内成立は未確認。'};
  records.push(rec);recordIds[r.child.id]=id;
  copy.hard23.preparations.push({order:copy.hard23.preparations.length+1,
   label:'補助X',father:rec.fatherId,mother:rec.motherId,foal:id,targetStep:is174?(chain09Definitions(copy).find(d=>d.sireInput)?.n||7):7,path:r.path,sex:'牡',wantedFactors:v27FactorGoal(copy),minSP:'',minST:'',done:false});
  ch.xId=id;copy.routeDraft.xSire=id;copy.routeDraft.xSireSnapshot={id,name,variant:'',factors:[],lineage:rec.lineage,ancestry:rec.ancestry,sex:'male',isHomebred:true};
 }
 for(let n=1;n<=9;n++){
  const r=t.outputs[n],name=`v24${planTag172}-工程${n}仮`,id=homeId(name);
  const rec={id,name,sex:(is174?chain09Definitions(copy):CHAIN09_DEF)[n-1].sex,mode:'draft',sp:'',st:'',factors:[],lineage:r.lineage||'',lineageAssumed:!!r.lineage,
   fatherId:recordIds[r.fatherId]||r.fatherId,motherId:recordIds[r.motherId]||r.motherId,
   ancestry:r.ancestry.map(a=>({...a,factors:[...a.factors]})),planId:copy.id,stepNo:n,createdAt:now,updatedAt:now,
   note:'v2.4可変工程の仮馬。実際に生産した記録ではない。'};
  records.push(rec);recordIds[r.id]=id;ch.outputs[n]=id;
 }
 const slots=copy.routeDraft.slots,ms=ch.mares,x=ch.xId;
 const texts=[`${slots.g3} × ${ms[1]} → A1牡`,`A1牡 × ${ms[2]} → A2牡`,`${slots.g4} × ${ms[3]} → B1牡`,`B1牡 × ${ms[4]} → B2牡`,`${slots.g5} × ${ms[5]} → C1牡`,`C1牡 × ${ms[6]} → C2牝`,`${x} × C2牝 → C3牝`,'B2牡 × C3牝 → M牝','A2牡 × M牝 → 公式BC候補'];
 if(is174){texts.splice(0,texts.length,...chain09Definitions(copy).map(d=>`${d.sireSlot?slots[d.sireSlot]:d.sireStep?'工程'+d.sireStep+'産駒':x} × ${d.mareStep?'工程'+d.mareStep+'産駒':ms[d.n]} → ${d.output||'工程'+d.n+'産駒'}`));}
 copy.steps=Array.from({length:9},(_,i)=>({...((copy.steps||[])[i]||makeStep('工程'+(i+1),texts[i],'不問','仮設計。ゲーム内成立・能力は未確認')),cross:texts[i],done:false,result:'',minSP:'',minST:'',...(i<5?{wantedFactors:v27FactorGoal(copy)}:{})}));
 copy.note=(copy.note?copy.note+'\n':'')+`【v172】実際の保存IDで親子・31枠・指定3頭・生産依存を再検査。\n【v4.0】工程効率で再評価。5代に残る仕込み${extras}工程＋基本9工程。2因子種牡馬と補助Xの仕込みにも対応。研究用評価${t.metrics.score}。ニトロ・実SP/ST・至高成立未確認。候補枝数を制限した部分探索。追加工程は研究評価の実質改善を要する。`;
 if(options.mode!=='mild'&&summary.quality173)copy.note=(p.note?p.note+'\n':'')+`【${is174?'v174 STEP2':'v173 STEP1'}】本気型の独立研究評価で選定。${t.stages}工程・最終31枠再検査。${is174?'父母双方の多世代枝・DDS/DSS/旧配置・補助X・工程削除対照を有限探索。':''}因子・ニトロ・子系統・独立追加クロス・締め理論・近親の記録を分離。ゲーム内成立・能力は未確認。`;
 copy.autoDesign21={...(copy.autoDesign21||{}),mode:options.mode==='mild'?'mild':'hard',searchStage:options.mode==='mild'?`v5.8 母系1代仕込み・${t.stages}工程（限定探索）`:is174?`v174 STEP2 ${t.stages}工程（3ルート有限探索）`:`v2.4 5代逆算・可変${t.stages}工程（候補数制限あり）`,confirmedTheory:false};
 state.plans.unshift(copy);state.homebreds.push(...records);
 // v172: Rebuild BOTH hard and mild offspring from the actual saved parent IDs.
 // Trial placeholders (__h23_foal_*) must never survive as saved lineage.
 // Stage before persist, and roll back the entire new plan on failed evidence.
 const rollback172=message=>{state.plans.shift();state.homebreds.splice(-records.length,records.length);return {error:message};};
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(copy,n),r=records.find(x=>x.planId===copy.id&&x.stepNo===n);
  if(!r||!pair.ready||pair.ped?.known!==31||pair.ped?.conflicts?.length||pair.ped?.transmission?.conflicts?.length){
   return rollback172(`工程${n}の保存血統を親IDから再生成できません：${(pair.problems||[]).slice(0,2).join('／')}`);
  }
  r.fatherId=pair.sireId;r.motherId=pair.mareId;
  r.ancestry=pair.ped.rows.map(a=>({path:a.path,horse:a.name,factors:[...(a.factors||[])],line:a.line||'',factorVariant:a.factorVariant||'',parentSystem:a.parentSystem||''}));
  const link172=chain09Output(copy,n);if(!link172.horse)return rollback172(`工程${n}の保存産駒の親子リンク検証に失敗：${link172.reason||'原因未確認'}`);
 }
 const checked172=window.DabimasProductionGuard42?.verify(copy,records,state.homebreds.slice(0,-records.length));
 if(!checked172?.ok)return rollback172(`生産依存関係の検証に失敗：${(checked172?.errors||['検証モジュール未読込']).slice(0,3).join('／')}`);
 const last172=chain09Parents(copy,9).ped;
 const at172=new Map((last172?.rows||[]).map(x=>[x.path,x]));
 if(!last172||last172.known!==31||!
    anchorPositions66(copy).every(([path,slot])=>anchorIdentity92(at172.get(path),routeSnapshotMember(copy.routeDraft?.slots?.[slot],copy),copy.routeDraft?.slots?.[slot]).ok))
    return rollback172('保存後の最終血統31枠・至高指定3頭を再確認できません');
 if(!persist()){state.plans.shift();state.homebreds.splice(-records.length,records.length);return {error:'端末保存に失敗したため、新規プランと仮馬を取り消しました'};}
 return {id:copy.id};
}

// v3.0: A read-only PRE-BREEDING audit for the nine-step mild plan.
// A complete sire pedigree is not proof of the in-game theory. In particular,
// full siblings on either side may be invisible in a sire-only CSV pedigree.
function mild30Check(plan){
 if(plan?.autoDesign21?.mode!=='mild')return null;
 // Take a plan snapshot: the legacy chain09Data helper may fill missing keys.
 const p={...plan,chain09:JSON.parse(JSON.stringify(plan.chain09||{}))};
 const observations=[],blocks=[];
 if(!p.routeDraft?.slots||!Array.isArray(p.steps)||p.steps.length<9){
  blocks.push('至高用の指定祖先または9工程の記録が不足');
  return {ok:false,observations,blocks,gamePending:true};
 }
 const review=reviewMetrics12(p),theory=product13Theory(p,review);
 const anchors=review.ready?review.anchorCount:0;
 observations.push({label:'最終産駒の5代血統',value:review.ready?`${review.ped.known}/31枠`:'未連結'});
 observations.push({label:'指定3×4×5の位置・因子',value:`${anchors}/3箇所`});
 observations.push({label:'同名3頭の因子種類',value:`${theory.factors.length}種類`});
 if(!review.ready)blocks.push('9工程の親子連結・最終血統が未完成');
 if(anchors!==3)blocks.push('3×4×5の指定位置または因子が不一致');
 if(!theory.sameBase||!theory.distinct||theory.factors.length<6)blocks.push('同名の異なる登録3頭・因子6種類の一次条件が不足');
 let verifiedPairs=0;
 for(let n=1;n<=9;n++){
  const parents=chain09Parents(p,n),output=chain09Output(p,n);
  if(parents.ready&&output.horse)verifiedPairs++;
  // Rights 0 is still an owned sire; a cleared ownership check is different.
  if(parents.sire&&!parents.sire.isHomebred&&!isOwned(parents.sire))blocks.push(`工程${n}：${parents.sire.id}は現在の所持チェックがありません`);
  else if(parents.problems?.length)blocks.push(`工程${n}：${parents.problems.join('・')}`);
  else if(!output.horse)blocks.push(`工程${n}：${output.reason||'仮馬が未連結'}`);
 }
 observations.push({label:'親馬・性別・工程の紐付け',value:`${verifiedPairs}/9工程`});
 const statuses=new Set((p.source?.members||[]).map(x=>x.id));
 if(statuses.size!==3)blocks.push('中心種牡馬3頭の保存IDに重複・欠落があります');
 return {ok:blocks.length===0,blocks,observations,gamePending:true,
  needsYearCheck:(p.source?.members||[]).some(x=>/^(.*?)(19\d{2}|20\d{2})$/.test(x.id||''))};
}
function mild30Html(plan){
 const result=mild30Check(plan);if(!result)return '';
 const summary=result.ok?'血統上の一次点検は通過（ゲーム内成立は未確認）':'血統上の確認が必要です';
 const rows=result.observations.map(x=>`<span class="m30-item">${esc(x.label)}：<b>${esc(x.value)}</b></span>`).join('');
 const errors=result.blocks.length?`<p class="m30-block"><b>要確認：</b>${esc(result.blocks.slice(0,5).join('／'))}${result.blocks.length>5?` ほか${result.blocks.length-5}件`:''}</p>`:'';
 return `<section class="m30-preflight" aria-label="マイルド型の生産前点検"><h4>マイルド型｜生産前の自動点検</h4><p><b>${esc(summary)}</b></p><div class="m30-grid">${rows}</div>${errors}
 <p class="m30-notice">全兄弟姉妹による成立阻害や、血統表に現れない牝馬側の血縁関係は現在の公開マスターだけでは判定できません。${result.needsYearCheck?'年号付き種牡馬の同名扱いもゲーム内では未確認です。':''} 産駒本人因子・SP/ST・ニトロ・最終的な至高成立は推定しません。</p>
 <p class="m30-notice"><b>研究上の推奨案です。ゲーム内の配合理論と種付け権利を確認してから生産してください。</b> 初めて試すときは本気型ではなくマイルド型を選び、配合の成立確認を段階的に行います。</p></section>`;
}

// v4.4: no steps are discarded unless the exact 31 positions and factor
// variants are verified. These are audit suggestions, not automatic rewiring.
function reuse44Html(plan){
 if(plan?.autoDesign21?.mode!=='mild'&&!plan?.routeDraft?.slots)return '';
 const api=window.DabimasReuse44;
 if(!api)return '<p class="notice warn">v4.4再利用監査が読み込まれていません。工程短縮は未確認です。</p>';
 const r=api.inspect(plan,state.homebreds);
 const matches=r.steps.filter(x=>x.candidates.length);
 return `<details class="a21-flow"><summary>v4.4｜既存実馬の再利用監査（厳密照合 ${r.comparable}/${r.checked}工程、候補 ${matches.length}工程）</summary>
 <p class="muted">本人因子・異因名・祖先31枠・子系統の記録がすべて揃う実馬のみ照合します。情報不足は一致とみなしません。${matches.length?'一致候補があっても、親馬を実馬IDへつなぎ直し、生産順と最終血統を再検証するまで工程を省略しません。':'現在、安全な代替実馬を確認できません。9工程の省略は行いません。'}</p>
 ${matches.map(x=>`<p>工程${x.step}：${x.candidates.map(h=>esc(h.name)+'（'+esc(h.id)+'）').join('／')}</p>`).join('')}
 <p class="muted">ゲーム内の至高成立・能力は別途検証が必要です。既存の保存プラン・自家製馬は書き換えません。</p></details>`;
}
// v165: one shared, read-only production sequence for all three display styles.
function production165Rows(plan){
 if(!plan?.chain09||!plan?.routeDraft?.slots||!Array.isArray(plan.steps)||plan.steps.length<9)return [];
 const p=JSON.parse(JSON.stringify(plan)),rows=[];
 // Legacy expansion routes retain their existing detailed editor; don't silently omit prerequisites.
 if(p.hard23?.preparations?.length||p.prep17?.steps?.length)return [];
 for(const [i,x] of mild69PrepStages(p).entries())rows.push({label:'準備'+(i+1),sire:x.info.fatherId,mare:x.info.motherId,output:x.foal?.id||x.info.foalId,valid:!!x.foal&&key(x.foal.fatherId)===key(x.info.fatherId)&&key(x.foal.motherId)===key(x.info.motherId)&&x.foal.sex===(x.sex==='牡'?'male':'female'),sex:x.sex,done:!!x.progress.done,reused:false,mode:x.foal?.mode||'',wanted:''});
 const offset=rows.length;
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(p,n),out=chain09Output(p,n),def=chain09Definitions(p)[n-1],step=p.steps[n-1];
  rows.push({label:'基幹工程'+n,sire:pair.sireId,mare:pair.mareId,output:out.horse?.id||'',valid:!!out.horse&&pair.ready,sex:n===9?'不問':def.sex==='female'?'牝':'牡',done:!!step.done,reused:!!out.reused,mode:out.horse?.mode||'',wanted:step.wantedFactors||'',sireRef:def.sireStep?offset+def.sireStep:0,mareRef:def.mareStep?offset+def.mareStep:0});
 }
 return rows.map((r,i)=>({...r,no:i+1}));
}
function production165Model(rows){
 const outputs=new Map(),model=[];
 for(const r of rows){
  const ref=(id,fallback)=>{const matches=id?outputs.get(key(id))||[]:[];return matches.length===1?matches[0]:fallback||0;};
  const s=ref(r.sire,r.sireRef),m=ref(r.mare,r.mareRef);
  const deps=[s,m].filter(n=>n>0&&n<r.no),level=deps.length?Math.max(...deps.map(n=>model[n-1].level))+1:0;
  model.push({...r,s,m,level});
  if(r.output&&r.valid){const k=key(r.output);outputs.set(k,[...(outputs.get(k)||[]),r.no]);}
 }
 return model;
}
// v168: reverse dependency scheduling. One stage is a relative readiness
// window, not a calendar year or a prediction of selection time.
function production168Schedule(model){
 const n=model.length, by=new Map(model.map(r=>[r.no,r]));
 if(!n||by.size!==n||model.some((r,i)=>r.no!==i+1||!r.valid||[r.s,r.m].some(d=>d&&(!by.has(d)||d>=r.no))))return null;
 const depth=new Map([[n,0]]);
 for(const r of [...model].reverse())if(depth.has(r.no))for(const d of [r.s,r.m])if(d)depth.set(d,Math.max(depth.get(d)??0,depth.get(r.no)+1));
 if(depth.size!==n)return null;
 const branch=new Map();
 const mark=(id,b)=>{if(!id)return;const old=branch.get(id);if(old===b||old==='共通')return;branch.set(id,old&&old!==b?'共通':b);const r=by.get(id);mark(r.s,b);mark(r.m,b);};
 mark(by.get(n).s,'締め種側');mark(by.get(n).m,'締め肌側');branch.set(n,'最終交配');
 // Delay the entire maternal branch behind paternal selection, but never
 // reorder a dependency after its consumer. Shared ancestors stay early.
 const priority=r=>branch.get(r.no)==='締め肌側'?1:0;
 const pending=[...model],ordered=[],used=new Set();
 while(pending.length){const ready=pending.filter(r=>[r.s,r.m].every(d=>!d||used.has(d)));
  if(!ready.length)return null;
  ready.sort((a,b)=>priority(a)-priority(b)||depth.get(b.no)-depth.get(a.no)||Number(a.sex==='牝')-Number(b.sex==='牝')||a.no-b.no);
  const r=ready[0];ordered.push(r);used.add(r.no);pending.splice(pending.indexOf(r),1);
 }
 const ids=new Map(ordered.map((r,i)=>[r.no,i+1]));
 return ordered.map(r=>({...r,originalNo:r.no,no:ids.get(r.no),s:ids.get(r.s)||0,m:ids.get(r.m)||0,level:Math.max(...depth.values())-depth.get(r.no),branch:branch.get(r.no)}));
}
function production165Html(plan,view='saved'){
 const original=production165Model(production165Rows(plan));if(!original.length)return '';
 const scheduled=production168Schedule(original),rows=scheduled||original;
 const unfinishedSire=rows.some(r=>['締め種側','共通'].includes(r.branch)&&!r.done&&!r.reused);
 const next=scheduled?rows.find(r=>!r.done&&!r.reused&&(!unfinishedSire||r.branch!=='締め肌側')&&[r.s,r.m].every(d=>!d||rows[d-1].done||rows[d-1].reused)):null;
 const num=n=>n<=20?String.fromCodePoint(0x245f+n):'('+n+')';
 const parent=(r,side)=>{const ref=side==='s'?r.s:r.m,id=side==='s'?r.sire:r.mare;return ref?`${num(ref)}の産駒${id?'':'（未連結）'}`:id||'未指定';};
 const result=r=>r.no===rows.length?'最終産駒':r.reused?`${num(r.no)}の産駒（再利用：${r.output}）`:`${num(r.no)}の産駒（${r.sex}）`;
 const status=r=>!r.valid?'要確認・未連結':r.reused?'実馬再利用・新規生産不要':r.done?'完了（手動記録）':r.mode==='real'?'実馬登録済み':'未生産・仮設計';
 const sexClass=r=>r.sex==='牡'?'p165-male':r.sex==='牝'?'p165-female':'p165-any';
 const list=`<ol class="p165-list">${rows.map(r=>`<li class="${sexClass(r)}"><b>${num(r.no)} <span class="p165-sire">${esc(parent(r,'s'))}</span> × <span class="p165-mare">${esc(parent(r,'m'))}</span> → ${esc(result(r))}</b><small>${esc(r.branch?r.branch+'｜':'')}${esc(r.label)}｜${esc(status(r))}${r.wanted?'｜希望因子：'+esc(r.wanted):''}</small>${r.reused?'':(!r.valid?'<small>親馬・産駒の登録を確認してください。</small>':'')}</li>`).join('')}</ol>`;
 // Reverse-depth columns keep ordinary tree edges between adjacent columns.
 // Allocate a separate row to each branch, with explicit shared rows.
 const groups=scheduled?['締め種側','共通','締め肌側','最終交配']:[''];
 const counts=new Map(),base=new Map();let total=0;
 for(const g of groups){const subset=rows.filter(r=>(r.branch||'')===g);if(!subset.length)continue;const c=new Map();for(const r of subset)c.set(r.level,(c.get(r.level)||0)+1);base.set(g,total);total+=Math.max(...c.values());}
 const nodes=rows.map(r=>{const g=r.branch||'',k=g+':'+r.level,i=counts.get(k)||0;counts.set(k,i+1);return {...r,x:16+r.level*320,y:36+(base.get(g)+i)*164};});
 const width=32+Math.max(...nodes.map(n=>n.level))*320+258,height=48+total*164;
 let track=0;
 const links=nodes.flatMap(n=>[['s',n.s],['m',n.m]].filter(x=>x[1]>0&&x[1]<n.no).map(([side,ref])=>{const a=nodes[ref-1],x=a.x+258,y=a.y+113,tx=n.x,ty=n.y+(side==='s'?47:76),mid=x+12+(side==='s'?0:12);let d=`M${x} ${y} H${mid} V${ty} H${tx}`;if(n.level-a.level>1){const lane=height+12+track++*12;d=`M${x} ${y} H${mid} V${lane} H${tx-12} V${ty} H${tx}`;}return `<path d="${d}" fill="none" stroke="${side==='s'?'#2764a5':'#b04470'}" stroke-width="2" marker-end="url(#${side==='s'?'p165a':'p165b'}${esc(view)}${esc(plan.id)})"/>`; })).join('');
 const chartHeight=height+track*12+16;
 // IDs are scoped to a chart; two views never need to share a marker.
 const chart=`<div class="p165-scroll" tabindex="0" aria-label="横にスクロールできる配合チャート"><div class="p165-chart" style="width:${width}px;height:${chartHeight}px"><svg aria-hidden="true" width="${width}" height="${chartHeight}"><defs>${[['a','#2764a5'],['b','#b04470']].map(([a,c])=>`<marker id="p165${a}${esc(view)}${esc(plan.id)}" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="${c}"/></marker>`).join('')}</defs>${links}</svg>${nodes.map(r=>`<article class="p165-node ${sexClass(r)}" style="left:${r.x}px;top:${r.y}px"><strong>${num(r.no)} ${esc(r.branch?r.branch+'・':'')}${esc(r.label)}</strong><div class="p165-sire">父：${esc(parent(r,'s'))}</div><div class="p165-mare">母：${esc(parent(r,'m'))}</div><div class="p165-output">→ ${esc(result(r))}</div><small>${esc(status(r))}</small></article>`).join('')}</div></div>`;
 const detail=`<div class="p165-scroll"><table class="detailtbl"><thead><tr><th>順番</th><th>父</th><th>母</th><th>産駒</th><th>状態・希望因子</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${num(r.no)} ${esc(r.label)}</td><td>${esc(parent(r,'s'))}${r.s&&r.sire?'<small> '+esc(r.sire)+'</small>':''}</td><td>${esc(parent(r,'m'))}${r.m&&r.mare?'<small> '+esc(r.mare)+'</small>':''}</td><td>${esc(result(r))}${r.output?'<small> '+esc(r.output)+'</small>':''}</td><td>${esc(status(r))}${r.wanted?'／'+esc(r.wanted):''}</td></tr>`).join('')}</tbody></table></div>`;
 return `<section class="p165-flow"><h3>生産ガイド｜番号付き配合チャート</h3><p>全${rows.length}枠（再利用${rows.filter(r=>r.reused).length}枠）。番号は準備を含む推奨生産順です。父馬名＝青、母馬名＝桃。工程の枠線は産駒の性別（牡＝青、牝＝赤、不問＝灰）。番号が付いた産駒を後の工程で使います。</p>${scheduled?`<div class="notice"><b>締め種側を先行し、締め肌側は後から準備</b><br>牡馬は必要因子を確認してから次工程へ。牝馬は能力厳選と繁殖可能期間を確認。締め種の厳選が長引く場合は締め肌の生産を遅らせてください。独立工程は並行可能です。実年数・馬齢は未管理です。${next?'<br>次の推奨工程（完了記録基準）：'+num(next.no)+' '+esc(next.label):''}</div>`:'<p class="notice warn">推奨順を計算できないため登録順を表示します。</p>'}${rows.some(r=>!r.valid)?'<p class="notice warn">未連結の工程があります。詳細工程で確認してから生産してください。</p>':''}<details open><summary>表示A：番号順の生産リスト</summary>${list}</details><details open><summary>表示B：つながりが分かるチャート（横スクロール）</summary>${chart}</details><details><summary>表示C：父母・登録名・希望因子の詳細表</summary>${detail}</details><p class="muted">ゲーム内の至高成立・産駒能力は未確認。希望因子は研究上の目標です。既存の工程番号や保存データは変更しません。</p></section>`;
}

// v169: records belong to a stable plan stage, not its display number.
function production169Rows(p){const a=production165Model(production165Rows(p));return production168Schedule(a)||a;}
function production169Key(r){return JSON.stringify([r.label,r.output,r.sire,r.mare]);}
function production169Html(p){
 const rows=production169Rows(p);if(!rows.length)return '';
 return `<section class="p165-flow" id="production169"><h3>生産馬・能力厳選（試用版）</h3><p class="muted">工程ごとに複数頭を登録。推定は研究上の参考範囲。採用は手動で複数選択できます。</p><label>生産工程<select class="plan-input" id="p169Stage">${rows.map(r=>`<option value="${r.no}">${r.no}｜${esc(r.branch||'')} ${esc(r.label)}（${esc(r.sex)}）</option>`).join('')}</select></label><div id="p169Body"></div><button class="btn grey small" id="p169Export">生産研究JSONを出力</button> <a href="https://takana666.github.io/DBMS_SPST_checker/" target="_blank" rel="noopener noreferrer">外部SP/STチェッカー</a></section>`;
}
function setupProduction169(el,p){
 const root=el.querySelector('#production169');if(!root)return;
 const rows=production169Rows(p),api=window.DabimasProduction169,stage=root.querySelector('#p169Stage'),body=root.querySelector('#p169Body');if(!api)return;
 const all=()=>Array.isArray(p.production169?.horses)?p.production169.horses:[];
 const list=r=>all().filter(h=>h.stageKey===production169Key(r));
 const opts=(values,value)=>['',...values].map(v=>`<option value="${esc(v)}" ${String(value??'')===String(v)?'selected':''}>${esc(({speed:'スピードタイプ',stamina:'スタミナタイプ',balance:'バランス型',other:'その他'})[v]||v||'未確認')}</option>`).join('');
 const select=(label,k,values,h)=>`<label>${label}<select class="plan-input" name="${k}">${opts(values,h[k])}</select></label>`;
 const input=(label,k,h,type='text')=>`<label>${label}<input class="plan-input" name="${k}" type="${type}" ${type==='number'?'min="0" step="1"':''} value="${esc(h[k]??'')}"></label>`;
 const range=r=>!r?'未判定':r[0]+'～'+(r[1]??'上限不明');
 const parents=(r,side,h)=>{const ref=side==='s'?r.s:r.m,k=side==='s'?'actualSire':'actualMare',sex=side==='s'?'牡':'牝',id=side==='s'?r.sire:r.mare;if(!ref)return `<label>${sex==='牡'?'実父':'実母'}：${esc(id)}</label>`;const candidates=list(rows[ref-1]).filter(x=>x.sex===sex&&(x.status==='採用'||x.id===h[k]));return `<label>${sex==='牡'?'実父':'実母'}（${ref}工程）<select class="plan-input" name="${k}"><option value="">未確認</option>${candidates.map(x=>`<option value="${esc(x.id)}" ${h[k]===x.id?'selected':''}>${esc(x.name)}${x.status!=='採用'?'（採用外）':''}</option>`).join('')}</select></label>`;};
 let editing=null;
 function draw(){const r=rows[Number(stage.value)-1]||rows[0],records=list(r),rank=api.rank(records,p.goal,r.sex),best=rank[0];
 body.innerHTML=`<p><b>${esc(r.sire)} × ${esc(r.mare)}</b> → ${esc(r.sex)}<br>登録${records.length}頭・採用${records.filter(h=>h.status==='採用').length}頭${r.wanted?'｜希望因子：'+esc(r.wanted):''}</p>${best?`<p class="notice">参考推奨（推定下限・能力のみ）：${esc(best.h.name)}。希望因子や繁殖寿命は別途確認してください。</p>`:''}<div class="p165-scroll"><table class="detailtbl"><thead><tr><th>馬名</th><th>SP推定</th><th>ST推定</th><th>採用状況</th><th></th></tr></thead><tbody>${records.map(h=>{const e=api.estimate(h);return `<tr><td>${esc(h.name)} ${esc(h.sex)}</td><td>${esc(e.issues.length?'条件矛盾':range(e.sp))}</td><td>${esc(e.issues.length?'条件矛盾':range(e.st))}</td><td>${esc(h.status)}</td><td><button class="btn grey small" data-p169-edit="${esc(h.id)}">編集</button></td></tr>`}).join('')}</tbody></table></div><button class="btn small" id="p169Add">＋ 生産馬を登録</button><div id="p169Form"></div>`;
 body.querySelector('#p169Add').onclick=()=>form({id:uid(),stageKey:production169Key(r),sex:r.sex==='不問'?'':r.sex,status:'保留'},r);
 body.querySelectorAll('[data-p169-edit]').forEach(b=>b.onclick=()=>form(records.find(h=>h.id===b.dataset.p169Edit),r));}
 function form(h,r){if(!h)return;editing=h.id;const target=body.querySelector('#p169Form'),e=api.estimate(h),ranks=['A','B','C','D','E'];
 target.innerHTML=`<form class="card" id="p169EditForm"><h4>${esc(h.name||'新規生産馬')}</h4><div class="plan-fields">${input('馬名','name',h)}${select('性別','sex',['牡','牝'],h)}${parents(r,'s',h)}${parents(r,'m',h)}${input('生産年（任意）','birthYear',h,'number')}${select('採用状況','status',['保留','採用','見送り'],h)}${input('実因子（任意）','factors',h)}${select('上段A','upperA',['計り知れない素質を感じます','スピードタイプの素晴らしい馬ですね','スタミナタイプの素晴らしい馬ですね','これは凄い素質の馬ですね','その他'],h)}${select('上段B','upperB',['この御方は馬神様の化身かもしれません','常識では測れないような馬ですね','数多くの馬をみてきましたが時代を築くこと間違いないです','海外でも活躍して時代を代表する馬になるかもしれません','将来は海外も視野に入れたほうが良いでしょう','その他'],h)}${select('中段タイプ','type',['speed','stamina','balance','other'],h)}${select('解析SP','spRank',ranks,h)}${select('解析ST','stRank',ranks,h)}${select('メモリ','memory',['1','2','3','4','5','6'],h)}${select('入厩SPランク','spInitialRank',ranks,h)}${select('入厩STランク','stInitialRank',ranks,h)}${select('下段コメント','lower',['スピードでこの馬が','既にG1で勝ち負け','G1現実的','G1にも手が届く（G1距離次第）','G1相手次第','距離次第','スタミナいまひとつ','スピードスタミナいまひとつ','スピードいまひとつ','今の馬のスピード','まあG1','スタ要求','スピ欠け','その他'],h)}${input('SP初期値（実測）','spInitialMeasured',h,'number')}${input('ST初期値（実測）','stInitialMeasured',h,'number')}${input('外部チェッカーSP範囲','externalSP',h)}${input('外部チェッカーST範囲','externalST',h)}<label class="wide">調教本数・コメント変化・その他メモ<textarea class="plan-textarea" name="notes">${esc(h.notes||'')}</textarea></label></div><p class="muted">初期値は入厩直後の値を入力。下段コメント・調教メモは記録のみ。外部結果は独立記録です。上段コメント条件は確認済みの比較例のみ反映します。</p><p id="p169Estimate"></p><div class="btnrow"><button class="btn" type="submit">個体記録を保存</button><button class="btn grey" type="button" id="p169Cancel">閉じる</button></div></form>`;
 const f=target.querySelector('form'),data=()=>({...h,...Object.fromEntries(new FormData(f))});const refresh=()=>{const v=api.estimate(data());target.querySelector('#p169Estimate').textContent=v.issues.length?'要確認：'+v.issues.join('／'):'推定SP '+range(v.sp)+' ／ ST '+range(v.st)+(v.total?' ／ 合計 '+range(v.total):'')+'｜'+v.rules.join('／');};f.oninput=refresh;refresh();target.querySelector('#p169Cancel').onclick=()=>{editing=null;target.innerHTML='';};
 f.onsubmit=ev=>{ev.preventDefault();const v=data();v.name=v.name.trim();if(!v.name||!['牡','牝'].includes(v.sex)){alert('馬名と性別を入力してください。');return;}if(v.status==='採用'&&r.sex!=='不問'&&r.sex!==v.sex){alert('工程に必要な性別と異なります。');return;}v.updatedAt=nowISO();v.estimate=api.estimate(v);const old=p.production169,oldAt=p.updatedAt;const next=all().filter(x=>x.id!==v.id);next.push(v);p.production169={version:169,horses:next};p.updatedAt=nowISO();if(!persist()){if(old===undefined)delete p.production169;else p.production169=old;p.updatedAt=oldAt;alert('保存失敗。変更を取り消しました。');return;}editing=null;draw();};
 }
 stage.onchange=()=>{editing=null;draw();};root.querySelector('#p169Export').onclick=()=>dl('dabimas_生産研究_'+p.id+'.json',{version:169,plan:p,stages:rows,observations:all().map(h=>({...h,estimate:api.estimate(h)}))});draw();
}

function auto21Flow(plan){
 let lines=[];
 for(const step of plan.hard23?.preparations||[]){
  lines.push(`<li class="a21-step"><b>準備${step.order}｜${esc(step.father)} × ${esc(step.mother)} → ${esc(step.foal)}</b><small>${esc(step.label)}${step.sex==='牡'?'牡':'牝'}・${esc(step.sex)}を選別 → 通常工程${step.targetStep}で使用。最終産駒の配置：${esc(step.path)}。最低SP/STは未設定</small>${step.sex==='牡'?`<small>${v27FactorHint(plan,v27Wanted(plan,step),step.foal)}</small>`:''}</li>`);
 }
 for(const step of plan.prep17?.steps||[]){
  lines.push(`<li class="a21-step"><b>準備${esc(step.label)}牝：${esc(step.father)} × ${esc(step.mother)}</b><small>牝馬を生産 → ${step.targetStep===0?'準備P1牝の母として使用':'通常工程'+step.targetStep+'へ'}。最低SP/STはゲノム確認後に設定</small></li>`);
 }
 const mildPreps=mild69PrepStages(plan);
 for(const [i,x] of mildPreps.entries()){
  lines.push(`<li class="a21-step"><b>準備${i+1}｜${esc(x.info.fatherId)} × ${esc(x.info.motherId)} → ${esc(x.foal?.name||x.info.foalId||'未登録')}</b><small>${esc(x.label)}。必要な性別：${x.sex}／用途：${x.target}。進捗：${x.progress.done?'完了（手動記録）':'未完了'}。${x.foal?.mode==='real'?'自家製馬は実馬登録済み':'未生産の仮馬'}。</small></li>`);
 }
 for(let n=1;n<=9;n++){
  const step=plan.steps[n-1],sex=chain09Definitions(plan)[n-1].sex==='female'?'牝':n===9?'性別不問':'牡';
  const chosen=n===9?'公式BC向けの本番産駒':sex==='牝'?'繁殖牝馬に採用':'次工程用の牡馬';
  const xReason=!isMaternal66(plan)&&n===7&&!plan.hard23&&plan.research10?.xSelection31?`<small>補助Xは所持${plan.research10.xSelection31.candidateCount}頭を比較した暫定採用です。子系統と独立クロス候補で評価し、ゲーム内の有効因子は未確認です。</small>`:'';
  const reused=plan.chain09?.reused50?.[n];
  if(reused){lines.push(`<li class="a21-step"><b>工程${n}｜実馬 ${esc(reused.id)} を再利用（新規生産不要）</b><small>父母・性別・登録31枠の一致を検査済み。元の実馬記録には変更を加えません。本人因子や元データの変更時は再検証してください。</small></li>`);continue;}
  lines.push(`<li class="a21-step"><b>工程${n}｜${esc(step.cross)}</b><small>必要：${esc(chosen)}／${sex}。${sex==='牝'?'SP/ST最低ライン：未設定（ゲーム内解析を記録して設定）':'SP/ST：実測データなし・数値を捏造しません'}</small>${v27MaleCore(n,plan)?`<small>${v27FactorHint(plan,v27Wanted(plan,step),plan.chain09?.outputs?.[n])}</small>`:''}${xReason}</li>`);
 }
 return `<details class="a21-flow" open><summary>生産順の配合フロー（${plan.mild50?`合計${plan.mild50.productionStages}工程／基幹9枠`:lines.length+'工程'}）</summary><p class="muted v27-note">本人因子のゲーム内確認：${v27ConfirmedCount(plan).actual}/${v27ConfirmedCount(plan).total}頭（連結済みの自家製牡馬）。<br>自家製牡馬の「希望因子」は能力方針から示した<b>仮目標</b>です。因子付与を保証しません。生産後は「自家製馬」タブで実際の本人因子を記録してください。実測因子の影響は、保存プラン内の実測因子プレビューで再計算します。至高成立は未確認です。</p><ol>${lines.join('')}</ol></details>`;
}
// v3.4: transparent read-only preflight; no ability prediction, no theory confirmation.
function audit34Html(plan,ped){
 const api=window.DabimasResearchAudit34;
 if(!api)return '<p class="notice warn">血統監査モジュールを読み込めませんでした。配合理論は未確認です。</p>';
 const ids=['g3','g4','g5'].map(k=>plan.routeDraft?.slots?.[k]||'');
 const a=api.audit(ped,{anchorIds:ids,anchorPaths:Object.values(anchorPaths66(plan))});
 const escList=items=>items.length?items.map(x=>esc(x)).join('、'):'なし';
 return `<details class="a21-flow" open><summary>v3.4｜自動生成血統のデータ品質監査：${esc(a.status)}</summary>
 <p class="muted">祖先名 ${a.known}/31枠 ／ 3×4×5同名 ${a.anchors.sameName?'一致':'未達'} ／ 因子 ${a.anchors.factorKinds}種類 ／ 異なる登録ID ${a.anchors.distinctRegisteredIds?'3頭':'要確認'}。<b>至高のゲーム内成立を保証する判定ではありません。</b></p>
 ${a.errors.length?`<div class="notice warn"><b>要修正：</b>${escList(a.errors)}</div>`:'<p class="muted">血統の一次構造に明らかな不備は見つかりませんでした。</p>'}
 <p class="muted">${escList(a.warnings)}</p>
 <details><summary>不足している祖先位置と確認事項</summary><p class="muted">祖先名：${escList(a.missing.names)}<br>子系統：${escList(a.missing.lines)}<br>因子情報：${escList(a.missing.factorEvidence)}</p></details>
 </details>`;
}
// v3.6: read-only cross evidence summary. Independent-cross scoring stays separate.
function cross36Html(ped){
 const api=window.DabimasResearchCrossCheck36;
 if(!api)return '<p class="notice warn">クロス照合モジュール未読込。クロスの成立は未確認です。</p>';
 const a=api.inspect(ped);
 const out=x=>x.length?x.map(esc).join('、'):'なし';
 return `<details class="a21-flow"><summary>v3.6｜クロス根拠の照合：${esc(a.status)}</summary>
 <p class="muted">父母をまたぐ同名祖先 ${a.crossSide.length}種類／同じ側だけの重複 ${a.sameSide.length}種類／因名・因子の要確認 ${a.unresolved.length}種類。</p>
 ${a.crossSide.map(x=>`<p class="muted"><b>${esc(x.name)}</b>：父側 ${out(x.sire)} ／ 母側 ${out(x.dam)} ／ 因名判明 ${x.knownVariants}種類${x.withoutVariant.length?' ／ 因名未登録 '+out(x.withoutVariant):''}${x.withoutFactors.length?' ／ 因子空欄 '+out(x.withoutFactors):''}</p>`).join('')||'<p class="muted">父母をまたぐ同名祖先は検出されませんでした。</p>'}
 ${a.sameSide.length?`<p class="muted">同一側だけの重複（有効クロスとして数えない）：${out(a.sameSide.map(x=>x.name))}</p>`:''}
 <p class="muted">${out(a.warnings)}。独立クロス・派生重複の計算結果とは別の根拠表示です。</p></details>`;
}

// v4.8: Store an immutable-at-generation reference snapshot; do not mutate
// older plans or the live pedigree when exporting. Saved plans retain this
// optional reference until a new plan is generated.
function external48Snapshot(plan,ped,sire,mare){
 const api=window.DabimasExternalReview48;if(!api||!ped?.rows||!sire||!mare)return null;
 const s=parentPedigree20(sire),d=parentPedigree20(mare);
 return api.make({sire,mare,foalRows:ped.rows,sireRows:s.rows,mareRows:d.rows,planTitle:plan.title,anchorSlots:plan.routeDraft?.slots||{}});
}
function external103Html(plan){
 const api=window.DabimasExternalReview48;
 if(!api?.auditEvidence||!plan?.externalReview48)return '';
 const r=api.auditEvidence(plan.externalReview48);
 return `<details class="a21-flow"><summary>v110｜外部照合用31枠・異因名・因子の根拠監査</summary>
 <p class="muted">登録祖先 ${r.registeredSlots}/31枠／最終産駒の因子未収録 ${r.unknownFactors.length}枠／異因名未収録 ${r.unknownVariants.length}枠。<b>31/31はゲーム内検証済みを意味しません。</b></p>
 ${r.anchors.map(a=>`<p class="muted">${esc(a.key)}（${esc(a.target)}）：${esc(a.status)} ／ ${esc(a.rowName||'未収録')} ${esc(a.rowVariant||'未確認')}</p>`).join('')}
 <p class="muted">父母双方に記録された同名祖先：${r.sharedNames.length}種類（有効な独立クロスとは限りません）。${esc(r.sharedNames.map(a=>a.name).join('、')||'記録上なし')}。</p>
 ${r.anchors.some(a=>a.notationOnly)?'<p class="muted">年号付きIDは表示形式のみ一致。種牡馬マスターの個別IDとゲーム内成立は未照合です。</p>':''} ${r.issues.length?`<p class="notice warn">要確認：${esc(r.issues.join('／'))}</p>`:''}
 <p class="muted">因子未収録位置：${esc(r.unknownFactors.join('、')||'なし')}。異因名未収録位置：${esc(r.unknownVariants.join('、')||'なし')}。異因名未収録は通常祖先にもあり、すべてが配合不成立を意味するものではありません。外部照合・ゲーム内成立は未確認です。</p></details>`;
}
function mild104Html(plan){
 if(plan?.autoDesign21?.mode!=='mild'||!plan?.externalReview48)return '';
 const api=window.DabimasMildDistanceAudit104;if(!api?.review)return '';
 const d=api.review(plan.externalReview48,{race:plan.autoDesign21.race,goal:plan.goal});
 const label={speed:'短距離寄り',stamina:'中長距離寄り',balance:'中間距離',unknown:'未判定'};
 const scored=Object.entries(d.indicators).map(([g,n])=>`${esc(GOAL_LABELS[g]||g)}：${esc(n)}`).join(' ／ ');
 return `<details class="a21-flow"><summary>v104｜距離別の既知因子比較（研究参考・能力予測ではありません）</summary>
 <p>目標：${esc(plan.autoDesign21.race||'未確認')} ／ 選択方針：${esc(GOAL_LABELS[d.goal]||d.goal)} ／ 距離から見た比較軸：${esc(label[d.emphasis])}。</p>
 ${d.goalDiffersFromDistanceLens?'<p class="notice warn">目標距離と選択した能力方針は異なる比較軸です。距離を変更しても同じ能力方針なら同じ血統が選ばれることがあります。方針は自動変更しません。</p>':''}
 <p>最終産駒の登録祖先 ${esc(d.registeredSlots)}/31枠・因子未収録 ${esc(d.unknownFactorSlots)}枠。既知因子の仮重み比較：${scored}。</p>
 <p class="muted">${esc(d.caveat)} 対象距離は至高成立や最終産駒の得意距離の確定条件ではありません。</p></details>`;
}
function external48Download(plan){
 const api=window.DabimasExternalReview48,report=plan?.externalReview48;
 if(!api||!report){alert('このプランには外部照合用の血統情報がありません。v4.8以降に自動生成したプランで利用してください。');return;}
 const data=api.format(report),blob=new Blob(['\uFEFF',data],{type:'text/plain;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
 a.download='dabimas_pedigree_crosscheck_'+String(plan.id||'plan').replace(/[^a-z0-9_-]/gi,'_')+'.txt';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

// v8.0: count all planned external stud uses, including preparatory crosses.
// A saved real reused stage is excluded only when its parentage/record still verifies.
function mild80ProductionDemand(plan){
 const api=window.DabimasProductionDemand80;
 if(!api||plan?.autoDesign21?.mode!=='mild'||!plan?.chain09)return '';
 const stages=[];
 for(const [i,item] of mild69PrepStages(plan).entries()){
  stages.push({phase:`準備${i+1}`,sireId:item.info?.fatherId||'',reused:false});
 }
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(plan,n),reuse=chain09Output(plan,n);
  stages.push({phase:`工程${n}`,sireId:pair.sireId||'',reused:!!reuse.reused});
 }
 const result=api.audit({stages,inventory:state.owned,resolve:id=>findParentHorse(id)});
 const issue=result.insufficient+result.notOwned+result.unknown;
 const rows=result.rows.map(x=>`<tr><td>${esc(x.id)}</td><td>${x.count}回</td><td>${esc(x.rights===null?'未確認':x.rights+'回')}</td><td>${esc(x.status)}${x.recordedShortage>0?`（登録上の差${x.recordedShortage}回・交換前提）`:''}</td></tr>`).join('');
 const pending=result.unresolved.length?`<p class="muted">自家製・未指定の父馬 ${result.unresolved.length}工程：${esc(result.unresolved.map(x=>`${x.phase} ${x.sireId||''}：${x.reason}`).join('／'))}</p>`:'';
 return `<details class="a21-flow"><summary>v122｜取得済み種牡馬の利用予定：公開種牡馬${result.rows.length}頭・延べ${result.required}回／未所持${result.notOwned}頭</summary>
 <p class="muted">同じ種牡馬を別工程や準備工程でも使用する場合は必要回数を合計します。実馬を安全に再利用できた工程は除外します。取得済み種牡馬はゲーム内ポイント交換可能として扱います。登録権利は参考表示で、順位や実行前の判定には使用しません。ゲーム内の交換自体は自動実行しません。</p>
 <div style="overflow-x:auto"><table class="detailtbl"><thead><tr><th>起点種牡馬</th><th>予定</th><th>登録権利（記録）</th><th>探索上の扱い</th></tr></thead><tbody>${rows||'<tr><td colspan="4">公開種牡馬の利用予定なし</td></tr>'}</tbody></table></div>
 ${pending}<p class="muted">記録のない権利数はゼロ扱いせず、取得済みなら交換可能として扱います。所持0頭の新規端末では、種牡馬図鑑でご自身の所持チェックを登録してください。ゲーム内の至高・超完璧成立は別途確認が必要です。</p></details>`;
}
// v8.1: read-only start-order audit, not an automatic game-side mating action.
// A 9-step draft is NEVER a produced horse. Strict 31-row signatures prevent
// a manually toggled "real" flag on stale parentage being treated as done.
function mild81ExecutionReport(plan){
 const api=window.DabimasMildExecution81,signature=window.DabimasReuse50?.signature;
 if(!api||!signature||plan?.autoDesign21?.mode!=='mild'||!plan?.chain09)return '';
 const preps=mild69PrepStages(plan),defs=chain09Definitions(plan),stages=[];
 const home=id=>state.homebreds.find(h=>key(h.id)===key(id));
 const isReal=id=>home(id)?.mode==='real';
 const sourceType=h=>h?.isHomebred||String(h?.id||'').startsWith('自家製:')?'homebred':'public';
 const sameRows=(record,ped)=>!!(record&&ped?.known===31&&signature(record.ancestry)&&signature(record.ancestry)===signature(ped.rows));
 for(const [i,item] of preps.entries()){
  const sire=findParentHorse(item.info.fatherId),mare=findParentHorse(item.info.motherId);
  const ped=sire&&mare?getFoalPedigree(sire,mare):null;
  const foal=item.foal,sex=item.sex==='牡'?'male':'female';
  stages.push({id:'P:'+item.kind,label:`準備${i+1}（${item.label}）`,deps:[],
   sireId:item.info.fatherId,mareId:item.info.motherId,sireType:sourceType(sire),mareType:sourceType(mare),
   sireReal:isReal(item.info.fatherId),mareReal:isReal(item.info.motherId),
   outputReal:foal?.mode==='real',outputVerified:!!(foal&&foal.mode==='real'&&foal.sex===sex&&
    key(foal.fatherId)===key(item.info.fatherId)&&key(foal.motherId)===key(item.info.motherId)&&sameRows(foal,ped)),
   manualDone:item.progress.done===true,pedigreeKnown:ped?.known,
   parentIssues:[!sire?'準備父馬が未登録':'',!mare?'準備繁殖牝馬が未登録':''].filter(Boolean)});
 }
 for(const def of defs){
  const n=def.n,pair=chain09Parents(plan,n),valid=chain09Output(plan,n),marked=plan.chain09?.reused50?.[n];
  const rawId=plan.chain09?.outputs?.[n];
  const raw=home(rawId)||state.homebreds.filter(h=>h.planId===plan.id&&Number(h.stepNo)===n).slice(-1)[0];
  const deps=[];
  if(def.sireStep)deps.push('C:'+def.sireStep);
  if(def.mareStep)deps.push('C:'+def.mareStep);
  if(n===1&&preps.some(x=>x.kind==='mare'))deps.push('P:mare');
  if(n===2&&preps.some(x=>x.kind==='sire'))deps.push('P:sire');
  stages.push({id:'C:'+n,label:n===9?'工程9（最終配合）':`工程${n}`,deps,
   sireId:pair.sireId||'',mareId:pair.mareId||'',
   sireType:sourceType(pair.sire),mareType:sourceType(pair.mare),
   sireReal:isReal(pair.sireId),mareReal:isReal(pair.mareId),
   outputReal:raw?.mode==='real',outputVerified:!!(raw&&valid.horse&&key(raw.id)===key(valid.horse.id)&&raw.mode==='real'&&raw.sex===chain09ExpectedSex(plan,n)&&key(raw.fatherId)===key(pair.sireId)&&key(raw.motherId)===key(pair.mareId)&&sameRows(raw,pair.ped)),
   outputReused:!!marked,manualDone:plan.steps?.[n-1]?.done===true,
   pedigreeKnown:pair.ped?.known,parentIssues:pair.problems||[]});
 }
 const r=api.assess({stages,inventory:state.owned});
 return r;
}
function mild81ExecutionHtml(plan){
 const r=mild81ExecutionReport(plan);
 if(!r)return '';
 if(!r.applicable)return `<div class="notice warn">v8.1｜生産順の確認に失敗：${esc(r.errors.join('／')||'工程記録がありません')}</div>`;
 const pending=r.first.map(x=>`<li><b>${esc(x.label)}</b>：${esc(x.state)}<br><small>${esc(x.sireId||'父未指定')} × ${esc(x.mareId||'母未指定')}</small>${x.blocks.length?`<br><small>要確認：${esc(x.blocks.slice(0,3).join('／'))}</small>`:''}${x.warnings.length?`<br><small>注意：${esc(x.warnings.slice(0,2).join('／'))}</small>`:''}</li>`).join('');
 const rightShort=[]; // v122: acquired sire rights are exchangeable, not blockers
 const missing=r.missingOwned.map(x=>x.sireId);
 return `<details class="a21-flow" open><summary>v8.1｜生産開始の準備リスト：実馬記録${r.completed}/${r.total}工程・残り${r.remaining}工程</summary>
 <p class="muted">ゲームで新たに生産するときの依存関係を確認します。<b>仮馬や手動の完了チェックは実際の生産済みとみなしません。</b> 現在、前工程が未完成で待機している工程は${r.waiting}件です。</p>
 <p><b>先に準備できる工程（${r.first.length}件）</b></p><ol>${pending||'<li>未完了の起点工程がありません。実馬記録と依存関係を再確認してください。</li>'}</ol>
 ${rightShort.length?`<p class="notice warn"><b>残り工程の種付け権利不足：</b>${esc(rightShort.join('／'))}</p>`:''}
 ${missing.length?`<p class="notice warn"><b>所持登録がない公開種牡馬：</b>${esc(missing.join('／'))}</p>`:''}
 <p class="muted">取得済み種牡馬は権利0でもゲーム内ポイントで交換可能として扱い、開始順を妨げません。元の権利数は変更しません。公開繁殖牝馬の確保、権利の実残数、自家製種牡馬の供用、至高・超完璧のゲーム内成立は別途確認してください。自動で権利を消費したり、所持・実馬・保存プランを書き換えることはありません。</p></details>`;
}
// v8.2: optional user-entered log. This does not auto-complete a step or edit
// the inventory. Only verified real horses in v8.1 may unblock descendants.
function mild82GameLogHtml(plan){
 const api=window.DabimasMildGameLog82,report=mild81ExecutionReport(plan);
 if(!api||!report?.applicable)return '';
 const summary=api.assess(report.stages,plan.mild82);
 const options=(values,current)=>Object.entries(values).map(([id,label])=>`<option value="${esc(id)}" ${current===id?'selected':''}>${esc(label)}</option>`).join('');
 const rows=summary.rows.map(r=>{
  const log=r.log,recorded=r.hasRecord?'記録あり':'未記録';
  const signal=r.selectedOnly?'<span class="m82-alert">候補選別だけでは実馬未確認</span>':r.theoryMismatch?'<span class="m82-alert">配合理論の表示を再確認</span>':'';
  return `<details class="prod-step m82-entry" data-m82-stage="${esc(r.id)}"><summary><span><b>${esc(r.label)}｜${esc(api.STATUSES[log.status])}</b><small>${esc(r.state)}／${recorded}／${r.realConfirmed?'実馬の血統照合済み':'実馬未確認'}</small></span><span class="prod-step-meta">${signal}<span class="prod-step-chevron">結果を記録</span></span></summary>
  <div class="prod-step-body"><div class="plan-fields">
  <label>生産・厳選の状態<select class="plan-input" data-m82-field="status">${options(api.STATUSES,log.status)}</select></label>
  <label>試行回数（自身で記録）<input type="number" inputmode="numeric" min="0" max="99999" step="1" class="plan-input" data-m82-field="attempts" value="${log.attempts}"></label>
  <label>SP（実測のみ）<input class="plan-input" maxlength="50" data-m82-field="sp" value="${esc(log.sp)}" placeholder="未確認"></label>
  <label>ST（実測のみ）<input class="plan-input" maxlength="50" data-m82-field="st" value="${esc(log.st)}" placeholder="未確認"></label>
  <label>ゲーム内の配合理論<select class="plan-input" data-m82-field="theory">${options(api.THEORIES,log.theory)}</select></label>
  <label>実際のゲーム内表示名<input class="plan-input" maxlength="100" data-m82-field="theoryLabel" value="${esc(log.theoryLabel)}" placeholder="例：超完璧の配合（確認した場合のみ）"></label>
  <label class="wide">生産結果・厳選メモ<textarea class="plan-textarea" maxlength="600" data-m82-field="memo" placeholder="生産した候補の特徴、次の確認事項など">${esc(log.memo)}</textarea></label>
  </div><div class="btnrow"><button type="button" class="btn small" data-m82-save="1">この工程の記録を保存</button><button type="button" class="btn small ghost" data-m82-home="1">自家製馬の登録へ</button></div>
  <p class="muted m82-save-status" role="status">${log.updatedAt?'前回記録：'+esc(log.updatedAt):'まだ記録していません。'} ${r.realConfirmed?'実馬の親子・31枠の照合済み。':'厳選記録は生産済み扱いにはなりません。'}</p></div></details>`;
 }).join('');
 return `<details class="a21-flow m82-journal" open><summary>v8.2｜生産・厳選の記録：入力済み${summary.recorded}/${summary.total}工程／照合済み実馬${summary.realConfirmed}工程</summary>
 <p class="muted">工程ごとに試行回数・実測SP/ST・ゲーム内配合理論の表示・厳選メモを保存します。<b>採用と記録しただけでは実馬になりません。</b> 実際に生産した馬は「自家製馬」画面で実馬登録し、親子関係と血統を照合してください。</p>
 ${summary.selectedOnly?`<p class="notice warn">候補選別済みでも実馬未確認の工程：${summary.selectedOnly}件。次工程へ進む前に自家製馬記録を確認してください。</p>`:''}
 ${summary.theoryMismatch?`<p class="notice warn">想定と異なる、または成立表示がない工程：${summary.theoryMismatch}件。別案を検討する前にゲーム内表示を確認してください。</p>`:''}
 ${rows}<p class="muted">この記録はブラウザの保存プラン（JSONバックアップ対象）に追加します。既存の所持種牡馬・種付け権利・実馬・ゲノム記録には触れません。SP/STや配合理論を自動判定したものではありません。</p></details>`;
}
function setupMild82GameLog(el,p){
 const api=window.DabimasMildGameLog82;if(!api)return;
 el.querySelectorAll('[data-m82-save]').forEach(btn=>btn.onclick=()=>{
  const card=btn.closest('[data-m82-stage]'),id=card?.dataset.m82Stage;
  const input={};card.querySelectorAll('[data-m82-field]').forEach(control=>{input[control.dataset.m82Field]=control.value;});
  const result=api.save(p.mild82,id,input,nowISO());
  const status=card.querySelector('.m82-save-status');
  if(!result.ok){if(status)status.textContent='保存できません：'+result.error;return;}
  const previous=p.mild82,prevUpdated=p.updatedAt;
  p.mild82=result.data;p.updatedAt=nowISO();
  if(!persist()){
   p.mild82=previous;p.updatedAt=prevUpdated;if(status)status.textContent='保存できませんでした。端末の空き容量・保存設定を確認してください。';return;
  }
  renderSavedPlans();if(status)status.textContent='保存しました。実馬の照合状態や種付け権利は変更していません。';
  const stage=mild81ExecutionReport(p),after=stage?.applicable?api.assess(stage.stages,p.mild82):null;
  const head=el.querySelector('.m82-journal>summary');
  if(head&&after)head.textContent=`v8.2｜生産・厳選の記録：入力済み${after.recorded}/${after.total}工程／照合済み実馬${after.realConfirmed}工程`;
  const label=card.querySelector('summary b'),small=card.querySelector('summary small');
  const current=after?.rows.find(r=>r.id===id);
  if(label&&current)label.textContent=`${current.label}｜${api.STATUSES[current.log.status]}`;
  if(small&&current)small.textContent=`${current.state}／記録あり／${current.realConfirmed?'実馬の血統照合済み':'実馬未確認'}`;
 });
 el.querySelectorAll('[data-m82-home]').forEach(btn=>btn.onclick=()=>{
  const id=btn.closest('[data-m82-stage]')?.dataset.m82Stage;
  switchTab('homebreds');$('homePlan').value=p.id;
  const n=/^C:([1-9])$/.exec(id||'');refreshHomeSteps(n?Number(n[1]):null);
  $('homeStatus').textContent=n?`工程${n[1]}の実馬を登録・確認してください。父母と血統をゲーム内結果に合わせて照合します。`:'準備馬の登録・確認です。準備工程には通常工程の番号を付けず、該当する仮馬の実馬記録を確認してください。';
 });
}
function production63Html(plan){
 const api=window.DabimasProductionReady63;if(!api||plan?.autoDesign21?.mode!=='mild')return '';
 const closing=chain09Parents(plan,chain09ClosureStep(plan));
 const theory=closing?.ready&&closing?.ped?currentParentTheory68()?.inspect(closing.ped):null;
 const data=api.analyze({plan,inventory:state.owned,resolve:id=>findParentHorse(id),theory});
 const entry=data.first,firstPrep=mild69PrepStages(plan)[0];
 const prepStart=firstPrep?`最初の準備交配：<b>${esc(firstPrep.info.fatherId)} × ${esc(firstPrep.info.motherId)}</b> → ${firstPrep.sex}を生産（${firstPrep.target}に使用）。`:'',
  prepLists=mild69PrepStages(plan).map((x,i)=>`<li>準備${i+1}：${esc(x.info.fatherId)} × ${esc(x.info.motherId)} → ${esc(x.foal?.name||x.info.foalId||'未登録')}（${x.sex}）</li>`).join('');
 const list=data.steps.map(x=>`<li>工程${x.step}の起点種牡馬：${esc(x.sire)} ／ ${esc(x.status)}${x.rights!==null?`（現在${x.rights}回）`:''}</li>`).join('');
 return `<details class="a21-flow" open><summary>v122｜生産開始前の所持・親馬チェック（権利数不問）</summary>
 <p class="muted">${prepStart|| (entry?`最初の交配候補：<b>${esc(entry.sire)} × ${esc(plan.chain09?.mares?.[1]||'母馬未指定')}</b>。`:'最初の交配は未確定です。')}
 
 ${data.missing?`所持未確認${data.missing}件。`:''}
 締め肌の工程${chain09ClosureStep(plan)}：${esc(data.closingTheory)}。${data.breedingReady?'基幹工程の所持馬を照合しました（権利数は不問）。':'基幹工程の起点種牡馬・実馬化に要確認項目があります。'}
 取得済みの権利数はポイント交換前提のため制約に用いません。母馬の入手・ゲーム内の配合理論は別途確認が必要です。</p>
 <ul>${prepLists}${list}</ul><p class="muted">締め肌の超完璧・完璧、最終至高はゲーム内で必ず確認してください。表示値は現在のブラウザの登録情報に基づきます。未確認の能力値を予想しません。</p></details>`;
}
// v94 | Build an explicit, read-only mating list from the FINAL saved plan.
// Unlike an exploration trial, this includes any retained one-generation
// preparation and the actual parents after verified real-horse reuse.
function mild94MatingStages(plan){
 const stages=[];
 const add=(phase,id,reused=false)=>{
  const sire=findParentHorse(id);
  stages.push({phase,sireId:id||'',sireType:sire?.isHomebred||String(id||'').startsWith('自家製:')?'homebred':sire?'public':'unknown',reused});
 };
 for(const [i,x] of mild69PrepStages(plan).entries())add(`追加準備${i+1}`,x.info?.fatherId);
 for(const [i,x] of (plan?.hard23?.preparations||[]).entries())add(`追加仕込み${i+1}`,x.father);
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(plan,n),already=chain09Output(plan,n);
  add(`工程${n}`,pair.sireId,already.reused===true);
 }
 return stages;
}
// v97 | Rebuild every mating from the CURRENT registered parents. This is not
// a cached saved-plan verdict: editing the plan, importing a different master
// or replacing a real-horse link must make the review fail closed.
function mild97LiveReport(plan,compareSaved=true){
 const api=window.DabimasMildReadiness97;
 if(!api||plan?.autoDesign21?.mode!=='mild')return null;
 const type=horse=>horse?.isHomebred||String(horse?.id||'').startsWith('自家製:')?'homebred':horse?'public':'unknown';
 const matings=[];
 for(const prep of mild69PrepStages(plan)){
  const sire=findParentHorse(prep.info?.fatherId),mare=findParentHorse(prep.info?.motherId);
  const ped=sire&&mare?getFoalPedigree(sire,mare):null;
  const problems=[];
  if(!sire||!mare)problems.push('準備交配の父母が見つかりません');
  if(sire&&horseSex(sire)!=='male')problems.push('準備交配の父の性別が不一致');
  if(mare&&horseSex(mare)!=='female')problems.push('準備交配の母の性別が不一致');
  if(ped?.known!==31||ped?.conflicts?.length||ped?.transmission?.invalid?.length||ped?.directAncestor?.blocked||ped?.closeCross65?.blocked)
   problems.push('準備交配の祖先31枠・親子情報が不完全または近親交配の懸念');
  matings.push({kind:'prep',id:'P:'+prep.kind,label:prep.label,sireId:prep.info?.fatherId||'',mareId:prep.info?.motherId||'',
   sireType:type(sire),mareType:type(mare),sireSex:sire?horseSex(sire):'unknown',mareSex:mare?horseSex(mare):'unknown',pedigree:ped,pedigreeKnown:ped?.known??0,ready:problems.length===0,problems});
 }
 // The optional v5.8 maternal graft is serialized in hard23, not mild67.
 // Counting only mild67 would wrongly certify a ten-birth plan as nine births.
 for(const [i,prep] of (plan?.hard23?.preparations||[]).entries()){
  const sire=findParentHorse(prep.father),mare=findParentHorse(prep.mother);
  const ped=sire&&mare?getFoalPedigree(sire,mare):null,problems=[];
  if(!sire||!mare)problems.push('追加仕込みの父母が見つかりません');
  if(sire&&horseSex(sire)!=='male')problems.push('追加仕込みの父の性別が不一致');
  if(mare&&horseSex(mare)!=='female')problems.push('追加仕込みの母の性別が不一致');
  if(ped?.known!==31||ped?.conflicts?.length||ped?.transmission?.invalid?.length||ped?.directAncestor?.blocked||ped?.closeCross65?.blocked)
   problems.push('追加仕込みの祖先31枠・親子情報が不完全または近親交配の懸念');
  matings.push({kind:'prep',id:'P:hard:'+i,label:prep.label||'追加仕込み'+(i+1),sireId:prep.father||'',mareId:prep.mother||'',
   sireType:type(sire),mareType:type(mare),sireSex:sire?horseSex(sire):'unknown',mareSex:mare?horseSex(mare):'unknown',pedigree:ped,pedigreeKnown:ped?.known??0,ready:problems.length===0,problems});
 }
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(plan,n),out=chain09Output(plan,n);
  matings.push({kind:'core',id:'C:'+n,number:n,label:'工程'+n,sireId:pair?.sireId||'',mareId:pair?.mareId||'',
   sireType:type(pair?.sire),mareType:type(pair?.mare),sireSex:pair?.sire?horseSex(pair.sire):'unknown',mareSex:pair?.mare?horseSex(pair.mare):'unknown',pedigree:pair?.ped,pedigreeKnown:pair?.ped?.known??0,
   ready:pair?.ready===true,problems:[...(pair?.problems||[])],reused:out?.reused===true});
 }
 const final=chain09Parents(plan,9)?.ped,closing=chain09Parents(plan,chain09ClosureStep(plan))?.ped;
 const sibling=window.DabimasMildSiblings95?.inspect?.({plan,pedigree:final})||null;
 // Never silently fall back to the saved result: check the LIVE final pedigree.
 // A different verdict at v94 and v97 must be diagnosed, not overridden.
 const siblingVerdictChanged=plan?.mild95?.version===95&&sibling?.version===95&&
   plan.mild95.blocked!==sibling.blocked;
 const report=api.assess({plan,matings,finalPed:final,closingPed:closing,
  release:plan?.mild94,siblings:sibling,owned:state.owned,
  stored:compareSaved?plan?.mild97:null,requireSaved:compareSaved,goal:plan?.goal,race:plan?.target});
 if(siblingVerdictChanged){
  report.ok=false;
  report.errors.unshift('v94保存前とv97再計算で全兄弟姉妹の判定が変化しました。親馬または血統の再連結を確認してください');
 }
 return report;
}
// v98: all mating pedigrees (including grafts) must remain unchanged after saving.
function mild98LiveReport(plan,compareSaved=true){
 const api=window.DabimasMildStageAudit98;
 if(!api||plan?.autoDesign21?.mode!=='mild')return null;
 const rows=[];
 for(const prep of mild69PrepStages(plan)){
  const sire=findParentHorse(prep.info?.fatherId),mare=findParentHorse(prep.info?.motherId);
  rows.push({kind:'prep',id:'P:'+prep.kind,label:prep.label,sireId:prep.info?.fatherId,mareId:prep.info?.motherId,
   sireSex:sire?horseSex(sire):'unknown',mareSex:mare?horseSex(mare):'unknown',pedigree:sire&&mare?getFoalPedigree(sire,mare):null});
 }
 for(const [i,prep] of (plan?.hard23?.preparations||[]).entries()){
  const sire=findParentHorse(prep.father),mare=findParentHorse(prep.mother);
  rows.push({kind:'prep',id:'P:hard:'+i,label:prep.label||'追加仕込み'+(i+1),sireId:prep.father,mareId:prep.mother,
   sireSex:sire?horseSex(sire):'unknown',mareSex:mare?horseSex(mare):'unknown',pedigree:sire&&mare?getFoalPedigree(sire,mare):null});
 }
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(plan,n),out=chain09Output(plan,n);
  rows.push({kind:'core',id:'C:'+n,number:n,label:'工程'+n,sireId:pair?.sireId,mareId:pair?.mareId,
   sireSex:pair?.sire?horseSex(pair.sire):'unknown',mareSex:pair?.mare?horseSex(pair.mare):'unknown',
   reused:out?.reused===true,pedigree:pair?.ped});
 }
 return api.assess({matings:rows,stored:compareSaved?plan?.mild98:null,requireSaved:compareSaved,masterCount:master.length});
}
function mild98StageHtml(plan){
 const r=mild98LiveReport(plan,true);if(!r)return '';
 return `<details class="a21-flow" open><summary>v98｜全${r.stages.length}工程の血統保存照合：${r.ok?'一致（ゲーム内未検証）':'要再設計'}</summary>
 ${r.errors.length?`<p class="notice warn">${esc(r.errors.slice(0,6).join('／'))}</p>`:'<p>基幹・準備工程ごとの父母・性別・31枠・因子・系統が保存時と一致しています。</p>'}
 ${r.warnings.length?`<p class="muted">${esc(r.warnings.join('／'))}</p>`:''}<p class="muted">${esc(r.caveat)}</p></details>`;
}
// v115: consolidate existing audits for a practical, read-only BC handoff.
function mild115HandoffHtml(plan){
 const api=window.DabimasMildBCHandoff115;
 if(plan?.autoDesign21?.mode!=='mild')return '';
 if(!api?.inspect)return '<p class="notice warn">v115の実戦チェックモジュールを読み込めません。生産前の判定は未確認です。</p>';
 const readiness=mild97LiveReport(plan,true),stage=mild98LiveReport(plan,true);
 const evidence=window.DabimasExternalReview48?.auditEvidence?.(plan.externalReview48)||null;
 const r=api.inspect({plan,readiness,stageAudit:stage,externalAudit:evidence});
 if(!r)return '';
 const list=r.actions.map(x=>`<li>${esc(x)}</li>`).join('');
 const problems=r.problems.length?`<p class="notice warn"><b>構造上の要確認：</b>${esc(r.problems.join('／'))}</p>`:'';
 const rights=r.rights.length?`<p class="muted">不足・未確認の権利：${esc(r.rights.map(x=>x.id+'（必要'+x.uses+'回／登録'+(x.rights==null?'未確認':x.rights+'回')+'）').join('、'))}</p>`:'';
 return `<details class="a21-flow" open><summary>v115｜公式BC向け・生産着手前の確認表（未認証）</summary>
 <p><b>血統構造・保存照合：</b>${r.structural?'登録上は再照合通過':'未通過・要確認'} ／ <b>至高の指定異因名：</b>${r.anchorComplete?'登録位置一致（外部未検証）':r.notationOnly?'年号表記のみ一致・ID未照合':'外部照合が必要'} ／ <b>ゲーム内成立：</b>未確認。</p>
 ${problems}${rights}<p><b>実戦準備で必要な確認：</b></p><ol>${list}</ol>
 <p class="muted">${esc(r.caveat)} 既存の保存プランや実馬記録は変更しません。</p></details>`;
}
// v137: final-pedigree factor targets; hypothetical only, no stored pedigree edits.
function mild137FactorReport(p,ped=null){
 const api=window.DabimasMildFactorTarget137;if(!api)return null;
 if(!ped){const live=v28PlanPedigree(p);if(live.error||live.anchors?.some(a=>!a.ok))return null;ped=live.ped;}
 return api.inspect(p,ped,state.homebreds,window.DabimasMildNitro107);
}
function mild137FactorHtml(p){
 if(p?.autoDesign21?.mode!=='mild'||!isMaternalDDS67(p))return '';
 const r=mild137FactorReport(p);if(!r?.available)return '<p class="muted">v137 希望因子の逆算：血統・実測情報の再照合が必要です。</p>';
 const format=c=>['短','速','長'].map(k=>k+' '+c[k]).join(' ／ ');
 return `<details class="a21-flow" open><summary>v137｜最終血統から逆算した希望因子（仮目標）</summary>
 <p>記録済み ${r.recordedSlots}/31枠 ／ 仮牡 ${r.targets.length}枠 ／ その他未確認 ${r.unknown.length}枠。記録済み：${esc(format(r.counts))}。</p>
 <table class="detailtbl"><thead><tr><th>工程</th><th>最終位置</th><th>希望因子の研究案</th></tr></thead><tbody>${r.targets.map(t=>`<tr><td>${esc(t.step==='prep'?'締め肌父準備':'工程'+t.step)}</td><td>${esc(t.path)}</td><td>${esc(t.wanted.join('・')||'段階上の追加指定なし')}</td></tr>`).join('')}</tbody></table>
 <p>仮にすべて取得できた場合の記録分＋希望分：${esc(format(r.scenarioCounts))}。残る未確認枠を0因子とはしません。</p>
 <p class="muted">各仮牡に短・速・長から異なる最大2因子を置く研究シナリオ。実際に取得可能か、能力・クロス効果・至高成立は未確認。既存の希望因子・保存血統は変更しません。新規設計では基幹牡の希望欄に研究案を設定します。</p>
 <details><summary>その他の未確認祖先 ${r.unknown.length}枠</summary><ul>${r.unknown.map(x=>`<li>${esc(x.path+' '+x.name+'（'+x.kind+'）')}</li>`).join('')}</ul></details></details>`;
}
// v152: explain exactly which FINAL 31 ancestor factor records are still
// unknown. Compute from current reconstructed pedigree, never infer zero.
function mild152FactorAuditHtml(p){
 if(p?.autoDesign21?.mode!=='mild'||!isMaternalDDS67(p))return '';
 const api=window.DabimasMildFactorIntegrity152;
 if(!api?.audit)return '<p class="notice warn">v152の因子整合性監査を読み込めません。因子評価は保留します。</p>';
 const live=v28PlanPedigree(p);
 const rows=!live.error&&!live.anchors?.some(a=>!a.ok)?live.ped?.rows:null;
 const result=api.audit(rows);
 if(!result.available)return `<details class="a21-flow"><summary>v152｜最終31枠の因子不足箇所</summary><p class="notice warn">${esc(result.reason||'再構築に必要な血統が不足しています')}。旧プランの記録を実測値に置き換えません。</p></details>`;
 const missing=result.unresolved||[];
 const top=missing.map(x=>`<tr><td>${esc(x.path)}</td><td>${esc(x.name)}</td><td>${esc(x.status==='invalid'?'形式不正／全因子未確認':'因子未収録')}</td></tr>`).join('');
 return `<details class="a21-flow"><summary>v152｜最終31枠・因子の未確認位置（${esc(result.missing)}枠）</summary>
 <p>現在の保存プランの連結血統を再構成：因子あり${esc(result.recordedFactorRows)}枠／実測0因子${esc(result.verifiedZero)}枠／未収録${esc(result.unknown)}枠／不正形式${esc(result.invalid)}枠。未知を0として加点・減点しません。</p>
 <p class="muted">未確認位置の世代別内訳：${[1,2,3,4,5].map(i=>esc(i)+'代 '+esc(result.byDepth[i])+'枠').join(' ／ ')}。生産前に因名・本人因子を資料またはゲーム内で照合します。</p>
 ${missing.length?`<div style="overflow:auto"><table class="detailtbl"><thead><tr><th>位置</th><th>祖先</th><th>不足理由</th></tr></thead><tbody>${top}</tbody></table></div>`:'<p>この31枠には因子未収録位置がありません（効果や能力が確定する意味ではありません）。</p>'}
 <p class="muted">${esc(result.caveat)} 所持・権利・プラン・マスターの書換えは行いません。</p></details>`;
}
// v135: one candidate's concrete 10-mating verification sheet, no writes to plans.
function mild135Report(plan){
 const api=window.DabimasMildFirstCheck135;
 if(!api?.build)return null;
 return api.build(plan,{definitions:chain09Definitions(plan),owned:state.owned});
}
function mild135FirstCheckHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild'||!isMaternalDDS67(plan))return '';
 const r=mild135Report(plan);
 if(!r)return '<p class="notice warn">v135の照合モジュールが未読込です。生産承認はできません。</p>';
 if(!r.available)return `<details class="a21-flow" open><summary>v135｜全交配のゲーム内確認シート（要再照合）</summary><p class="notice warn">${esc(r.errors.join('／'))}</p></details>`;
 const rows=r.rows.map((x,i)=>`<tr><td>${i+1}</td><td><b>${esc(x.label)}</b><div class="muted">${esc(x.sex)} ／ ${esc(x.output)}</div></td><td>${esc(x.sire)} × ${esc(x.mare)}${x.deps.length?`<div class="muted">前提：${esc(x.deps.join('、'))}</div>`:''}</td><td>未確認</td></tr>`).join('');
 const rights=r.studUses.map(x=>`${esc(x.id)}：${esc(x.uses)}回（登録権利${esc(x.rights==null?'不明':x.rights+'回')}）`).join('、');
 return `<details class="a21-flow" open><summary>v135｜この保存プランのゲーム内照合シート（全${r.matings}交配・未承認）</summary>
 <p>保存した実配合を<b>準備${r.preparations}＋基幹${r.core}工程</b>で再構成。${r.priority?`v134確認優先父系：${esc(r.priority)}。`:''}全工程の配合理論・実馬・SP/STは未確認です。</p>
 <div style="overflow-x:auto"><table class="detailtbl"><thead><tr><th>順</th><th>工程／性別</th><th>父 × 母</th><th>ゲーム内照合</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p class="muted">種牡馬：${rights||'未収録'}。権利0も所持済みなら交換候補として表示し、元の権利数は変更しません。</p>
 ${r.warnings.length?`<p class="notice warn">${esc(r.warnings.join('／'))}</p>`:''}
 <div class="btnrow"><button type="button" class="btn small ghost" data-m135-download="1">ゲーム内確認シートをTXT保存</button></div>
 <p class="muted">${esc(r.caveat)} このボタンは照合表の保存だけを行い、ゲーム内操作や計画・実馬の変更はしません。</p></details>`;
}
// v116: do not infer that a linked virtual foal has already been produced.
function mild116FlowHtml(plan){
 const api=window.DabimasMildFlowReview116;
 if(plan?.autoDesign21?.mode!=='mild')return '';
 if(!api?.inspect)return '<p class="notice warn">v116工程確認モジュールが未読込です。生産完了とは扱いません。</p>';
 const steps=[];
 for(const [i,p] of mild69PrepStages(plan).entries()){
  const f=p.foal;
  steps.push({kind:'prep',id:'P:'+p.kind,label:'準備'+(i+1)+'：'+p.label,sireId:p.info?.fatherId,mareId:p.info?.motherId,
   outputId:p.info?.foalId||f?.id||'',outputMode:f?.mode||'',reused:false});
 }
 for(const [i,p] of (plan?.hard23?.preparations||[]).entries()){
  const f=state.homebreds.find(h=>key(h.id)===key(p.foalId||p.outputId));
  steps.push({kind:'prep',id:'P:hard:'+i,label:'追加仕込み'+(i+1),sireId:p.father,mareId:p.mother,
   outputId:p.foalId||p.outputId||'',outputMode:f?.mode||'',reused:false});
 }
 for(let n=1;n<=9;n++){
  const pair=chain09Parents(plan,n),out=chain09Output(plan,n);
  steps.push({kind:'core',id:'C:'+n,number:n,label:'工程'+n,sireId:pair?.sireId,mareId:pair?.mareId,
   outputId:out?.horse?.id||plan?.chain09?.outputs?.[n]||'',outputMode:out?.horse?.mode||'',reused:out?.reused===true});
 }
 const report=api.inspect({plan,stages:steps,readiness:mild97LiveReport(plan,true),stageAudit:mild98LiveReport(plan,true)});
 if(!report)return '';
 const rows=report.rows.map(r=>`<tr><td>${esc(r.label)}</td><td>${esc(r.sireId||'未指定')}</td><td>${esc(r.mareId||'未指定')}</td><td>${esc(r.state)}${r.reused?'（再利用）':''}</td></tr>`).join('');
 const alerts=report.errors.concat(report.warnings);
 return `<details class="a21-flow"><summary>v116｜生産順と実馬・仮馬の照合（${report.ok?'登録上の参照は正常':'要確認'}）</summary>
 <p>基本${report.coreCount}工程＋準備${report.prepCount}工程。実馬登録${report.realCount}件／仮馬${report.virtualCount}件／未連結${report.unlinkedCount}件。</p>
 ${alerts.length?`<p class="notice warn">${esc(alerts.slice(0,8).join('／'))}</p>`:''}
 <div class="pedigree-scroll"><table class="detailtbl"><thead><tr><th>実施順</th><th>父</th><th>母</th><th>産駒の状態</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p class="muted">${esc(report.caveat)} ゲーム内の成立確認前に種付け権利を消費しないでください。</p></details>`;
}
// v117: read-only coverage audit, separate planned pedigree from produced horses.
function mild117RealismHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const api=window.DabimasMildRealism117;
 if(!api?.inspect)return '<p class="notice warn">v117実データ監査モジュールを読み込めません。</p>';
 const stages=[];
 for(const [i,p] of mild69PrepStages(plan).entries()){
  stages.push({kind:'prep',id:'P:'+p.kind,label:'準備'+(i+1),sireId:p.info?.fatherId,mareId:p.info?.motherId,
   outputId:p.info?.foalId||p.foal?.id||'',outputMode:p.foal?.mode||''});
 }
 for(const [i,p] of (plan?.hard23?.preparations||[]).entries()){
  const f=state.homebreds.find(h=>key(h.id)===key(p.foalId||p.outputId));
  stages.push({kind:'prep',id:'P:hard:'+i,sireId:p.father,mareId:p.mother,outputId:p.foalId||p.outputId||'',outputMode:f?.mode||''});
 }
 for(let n=1;n<=9;n++){
  const x=chain09Parents(plan,n),o=chain09Output(plan,n);
  stages.push({kind:'core',id:'C:'+n,number:n,sireId:x?.sireId,mareId:x?.mareId,
   outputId:o?.horse?.id||plan?.chain09?.outputs?.[n]||'',outputMode:o?.horse?.mode||'',reused:o?.reused===true});
 }
 const readiness=mild97LiveReport(plan,true),stageAudit=mild98LiveReport(plan,true);
 const flow=window.DabimasMildFlowReview116?.inspect?.({plan,stages,readiness,stageAudit});
 const result=api.inspect({plan,exportReport:plan.externalReview48,flow,readiness});
 if(!result)return '';
 const virtual=result.virtualPositions.slice(0,12).map(x=>x.path+'='+x.name).join('、');
 const messages=result.problems.map(x=>'<li>'+esc(x)+'</li>').join('');
 const todo=result.tasks.map(x=>'<li>'+esc(x)+'</li>').join('');
 return `<details class="a21-flow" open><summary>v117｜実生産に向けた未確定データの棚卸し（ゲーム内未検証）</summary>
 <p>祖先登録：${result.registeredSlots}/31枠 ／ <b>仮馬名の祖先枠：${result.virtualCount}</b> ／ 因子未収録：${result.unknownFactorCount}枠</p>
 ${virtual?`<p class="muted">仮馬名の位置（最大12件）：${esc(virtual)}</p>`:''}
 ${messages?`<ul>${messages}</ul>`:''}
 <p><b>次に確認すること</b></p><ol>${todo}</ol>
 <p class="muted">${esc(result.caveat)} 保有・保存データの変更はありません。</p></details>`;
}
// v119: Shared, read-only stage IDs for the current-device portfolio and plan details.
function mild119StageRows(plan){
 const stages=[];
 for(const [i,p] of mild69PrepStages(plan).entries())stages.push({kind:'prep',id:'P:'+p.kind,label:'準備'+(i+1),sireId:p.info?.fatherId,mareId:p.info?.motherId,outputId:p.info?.foalId||p.foal?.id||''});
 for(const [i,p] of (plan?.hard23?.preparations||[]).entries())stages.push({kind:'prep',id:'P:hard:'+i,label:'準備（拡張）'+(i+1),sireId:p.father,mareId:p.mother,outputId:p.foalId||p.outputId||''});
 for(let n=1;n<=9;n++){const parents=chain09Parents(plan,n),out=chain09Output(plan,n);
  stages.push({kind:'core',id:'C:'+n,label:'工程'+n,sireId:parents?.sireId,mareId:parents?.mareId,outputId:out?.horse?.id||plan?.chain09?.outputs?.[n]||''});
 }
 return stages;
}
// v119: Compare saved plans by verification/rights, not fabricated racing ability.
function mild119RenderPortfolio(){
 const target=$('mild119Portfolio'),api=window.DabimasMildPortfolio119;
 if(!target)return;
 if(!api?.inspect){target.innerHTML='<div class="notice warn">v119保存候補横断監査モジュール未読込です。</div>';return;}
 const selected=target.querySelector('#mild119Race')?.value||'all';
 const report=api.inspect({plans:state.plans,owned:state.owned,master,homebreds:state.homebreds,
  buildStages:mild119StageRows,realdata:window.DabimasMildRealdata118});
 const races=[...new Set(report.rows.map(x=>x.race).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));
 const options=['<option value="all">全レース（準備負担順）</option>',...races.map(x=>`<option value="${esc(x)}" ${selected===x?'selected':''}>${esc(x)}</option>`)];
 const shown=(report.ordered||report.shortlist).filter(r=>selected==='all'||r.race===selected).slice(0,8);
 const unit=r=>`<tr><td>${esc(r.race)}／${esc(r.goal||'未指定')}</td><td>${esc(r.title)}</td><td>${esc(r.route==='sireOnly'?'種側＋1':r.route==='both'?'両側＋1':r.route==='mareOnly'?'肌側＋1':r.route==='direct'?'追加なし':'不明')}</td><td>${r.publicMareTypes===null?'未確認':r.publicMareTypes+'種類'}</td><td>${r.nitroStages?esc(JSON.stringify(r.nitroStages)):'未記録'}</td><td><button class="btn grey small" data-mild119-open="${esc(r.id)}">開く</button></td></tr>`;
 target.innerHTML=`<div class="card"><h3>v119｜マイルド型・保存済み候補の横断監査</h3>
 <p>マイルド型${report.total}件／保存時3検査あり${report.withSavedAudits}件／現端末での31枠・工程の登録照合通過${report.currentStructural}件／旧形式・再監査必要${report.unreviewed}件。工程構成の記録：追加なし${report.distribution.direct}／種側＋1 ${report.distribution.sireOnly}／肌側＋1 ${report.distribution.mareOnly}／両側＋1 ${report.distribution.both}／不明${report.distribution.unknown}。</p>
 <p class="muted">保存案を「追加工程が少ない順」に表示。取得済み種牡馬の権利数はランキング・判定に使用しません。実際のSP/STやBCの強さの順位ではありません。構造照合通過も、ゲーム内の至高成立を意味しません。</p>
 <label>目標レースで絞る：<select id="mild119Race">${options.join('')}</select></label>
 ${shown.length?`<div style="overflow:auto"><table class="detailtbl"><thead><tr><th>対象</th><th>保存プラン</th><th>追加工程</th><th>公開牝馬（種類）</th><th>ニトロ段階（記録値）</th><th>詳細</th></tr></thead><tbody>${shown.map(unit).join('')}</tbody></table></div>`:'<p>この条件で横断監査を通過した保存プランはありません。未検証の旧プランは不成立とはみなしません。</p>'}
 <p class="muted">${esc(report.caveat)} 全プランのデータは維持しています。</p></div>`;
}
// v123: verify saved 31-slot evidence separately from effectiveness / game check.
function mild123EvidenceHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild'||!plan.externalReview48)return '';
 const api=window.DabimasMildEvidence123;
 if(!api?.study)return '<p class="notice warn">v123血統根拠監査モジュール未読込。</p>';
 const x=api.study(plan.externalReview48,master),foal=x.parts?.foal||{};
 const names=x.sharedNames.slice(0,12).map(c=>esc(c.name)+'（種'+esc(c.sirePaths.join('・'))+'／肌'+esc(c.marePaths.join('・'))+'）').join('、');
 const anchors=x.anchors.map(a=>`${esc(a.slot)}=${esc(a.path)}：${a.positionOk&&a.masterOk?'登録ID・因子一致':'要確認'}`).join('／');
 return `<details class="a21-flow"><summary>v123｜31枠の根拠と有効クロス未判定を分離（読み取り専用）</summary>
 <p>登録血統：<b>${x.structural?'構造一致':'要再確認'}</b> ／ 父母継承 ${x.inherited.matched}/30枠 ／ 最終因子未収録 ${foal.missingFactors??'—'}枠 ／ 仮馬祖先 ${foal.virtualPositions?.length??0}枠。</p>
 <p>至高指定：${anchors}</p>
 <p>最終31枠の記録因子（未収録は含まない）：短 ${x.observedFactorCounts?.['短']||0}／速 ${x.observedFactorCounts?.['速']||0}／長 ${x.observedFactorCounts?.['長']||0}。ニトロ効果の保証ではありません。</p>
 <p><b>父母それぞれの5代血統で同名の祖先 ${x.sharedNames.length}種類</b>（うち両側に因子記録あり ${x.sharedFactorCoverage}種類）。この旧方式は最終産駒から見た6代目も含みます。<b>最終産駒5代以内の重複は下のv126監査を優先</b>してください。有効・独立クロスの本数ではありません。</p>
 ${names?`<p class="muted">${names}</p>`:''}
 ${x.errors.length?`<p class="notice warn">照合問題：${esc(x.errors.join('／'))}</p>`:''}
 <p class="muted">${esc(x.caveat)} 実生産・至高成立は別途ゲーム内照合が必要です。</p></details>`;
}
// v124: LIVE crosscheck with the current plan-linked horse registrations (read-only).
function mild124LiveHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const api=window.DabimasMildLiveAudit124;
 if(!api?.assess)return '<p class="notice warn">v124現行登録監査を読み込めません。再照合は未実施です。</p>';
 const r=api.assess({plan,homebreds:state.homebreds,master});
 if(!r)return '';
 const notes=[...r.errors,...r.unconfirmed].slice(0,8).map(x=>`<li>${esc(x)}</li>`).join('');
 return `<details class="a21-flow" open><summary>v124｜現行プランと仮馬・93祖先枠の照合：${r.fullyReconciled?'登録上一致（ゲーム内未確認）':'要確認'}</summary>
 <p>父母IDと工程 ${r.checkedParents}/${r.checkedStages}件 ／ 種・肌・最終産駒の祖先 ${r.registeredAncestorMatches}/${r.registeredAncestorsChecked||93}枠 ／ 自家製馬：仮${r.draftCount}件・実${r.realCount}件。</p>
 <p>最初の設計上の準備交配：<b>${esc(r.firstMating?.sire||'未指定')} × ${esc(r.firstMating?.mare||'未指定')}</b>（母馬の入手・ゲーム内理論未確認）。</p>
 ${notes?`<p class="notice warn">照合事項：</p><ul>${notes}</ul>`:''}
 <p class="muted">${esc(r.caveat)} 個人データや権利数は更新しません。</p></details>`;
}
// v125: present actual cross candidate positions and an honest decision gate.
function mild125DecisionHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const api=window.DabimasMildDecision125;
 if(!api?.assess)return '<p class="notice warn">v125判断シート未読込：判定は未実施です。</p>';
 const x=api.assess({plan,homebreds:state.homebreds,master,
  liveAudit:window.DabimasMildLiveAudit124,evidenceAudit:window.DabimasMildEvidence123});
 if(!x)return '';
 const origin=window.DabimasMildCrossOrigin126?.classify?.({report:plan.externalReview48})||null;
 const line=(origin?.crosses||[]).map(c=>`<li><b>${esc(c.name)}</b>：${esc(c.label)}。最終産駒の父側 ${esc(c.sire.map(v=>v.foalPath).join('・'))}／母側 ${esc(c.mare.map(v=>v.foalPath).join('・'))}。因名複数 ${c.differsByVariant?'あり':'記録上なし'}、因名未収録 ${c.missingIdentity}枠、因子未収録 ${c.missingFactors}枠（有効性未確認）</li>`).join('');
 const todo=x.issues.map(i=>`<li>${esc(i)}</li>`).join('');
 return `<details class="a21-flow"><summary>v126｜マイルド生産判断・クロス由来監査：${esc(x.phase)}（有効クロス・至高は未確定）</summary>
 <p>工程：基幹9＋追加${esc(x.extraBirths??'未確認')}／締め肌：${esc(x.grade)}／現行血統 ${x.dataMatched?'整合':'要確認'}／最終31枠の因子未収録 ${esc(x.missingFactorSlots??'未確認')}枠。</p>
 <p>至高の研究上の一次条件：<b>${x.recordedShikoBasis?'3×4×5の位置・因子6種類以上の登録一致':'位置・因子種類の再確認が必要'}</b>（記録${esc(x.distinctAnchorFactorTypes)}種類／ゲーム内成立未確認）。</p>
 <p>登録因子の短・速・長：${esc(x.observedFactors['短']||0)}・${esc(x.observedFactors['速']||0)}・${esc(x.observedFactors['長']||0)}（能力予測ではありません）。</p>
 <p><b>最終産駒5代以内で両側に現れる同名祖先 ${origin?.crosses?.length??'未確認'}種類</b>（至高指定馬 ${origin?.counts?.['shiko-anchor']??'未判定'}／指定馬からの継承 ${origin?.counts?.['anchor-descendant']??'未判定'}／指定馬の外側にも両側出現 ${origin?.counts?.['outside-both']??'未判定'}／片側出現 ${origin?.counts?.['outside-one']??'未判定'}）。<b>追加の独立・有効クロスは0本と断定も確定もしていません。</b></p>
 <p class="muted">v126は最終産駒の5代31枠のみで重複の「由来」を整理します。父母各31枠の5代目は最終産駒では6代目なので除外します。アンカー外の同名馬も独立クロス確定にはならず、因子が未収録なら「因子なし」とは判断しません。</p>
 ${line?`<details><summary>最終5代のクロス候補の祖先位置 ${origin?.crosses?.length??'未確認'}種類を表示</summary><ul>${line}</ul></details>`:''}
 <p>確認の起点：<b>${esc(x.firstMating?.sire||'未確認')} × ${esc(x.firstMating?.mare||'未確認')}</b>。ゲーム内理論・牝馬確保はこれから確認します。</p>
 <p><b>実生産前に残る確認事項</b></p><ol>${todo}</ol>
 <p class="muted">${esc(x.caveat)} 保存プラン・所持データ・権利数は変更しません。</p></details>`;
}
function mild119PreflightRun(){
 const target=$('mild119BroadResult'),btn=$('mild119BroadRun'),api=window.DabimasMildBroad119;
 if(!target||!api?.inspect){if(target)target.textContent='探索モジュール未読込';return;}
 if(!parentRegistry68?.observed){target.textContent='公開CSVの親系統記録がありません。先にデータ管理から公開マスターを取り込んでください。';return;}
 const res=window.DabimasFamilySearch46?.resolve(auto21Candidates,$('auto21Horse')?.value,24,6);
 const anchorId=res?.pool?.[0]?.set?.[0]?.id;
 if(!anchorId){target.textContent='中心種牡馬の候補が特定できません。';return;}
 btn.disabled=true;target.textContent='実際の所持馬と公開牝馬を一次照合しています。保存内容は変更しません。';
 setTimeout(()=>{try{
  const d=api.inspect({owned:state.owned,master,anchorId,mareRank:r=>mareRank12(r).value,
   theory:currentParentTheory68(),inverse:window.DabimasInverseMild69,goal:$('auto21Goal')?.value||'speed',limit:160});
  if(!d.ok){target.textContent='一次探索を実施できません：'+d.error;return;}
  const row=(title,a)=>`<tr><td>${esc(title)}</td><td>${esc(a.stats?.ownedSires??'—')}頭</td><td>${esc(a.stats?.mares??'—')}頭</td><td>${esc(a.stats?.precheckedPrepared??'—')}組</td><td>${esc(a.stats?.ranked??'—')}案</td><td>${esc(a.stats?.returned??'—')}案</td></tr>`;
  const r=d.expanded.stats||{},g=d.designated.stats||{};
  target.innerHTML=`<p><b>起点：${esc(anchorId)}</b>／固定親系統 ${esc(d.sourceSummary.fixedParentSystems.join('＋'))}（公開記録のみ）</p>
  <div style="overflow:auto"><table class="detailtbl"><thead><tr><th>一次探索範囲</th><th>所持父</th><th>公開牝馬</th><th>種側仕込み事前検査</th><th>一致の前段候補</th><th>抽出上限</th></tr></thead><tbody>${row('名牝登録のみ',d.designated)}${row('公開牝馬を全件確認',d.expanded)}</tbody></table></div>
  <p>全公開牝馬の4ルート内訳：追加なし ${esc(r.availableDirect??0)}／種側＋1 ${esc(r.availableOptionalSires??0)}／肌側＋1 ${esc(r.availableOptionalMares??0)}／両側＋1 ${esc(r.availableBothPrepared??0)}（いずれも親系統の一次条件）。名牝登録のみの一次候補 ${esc(g.ranked??0)}案。</p>
  <p class="notice warn"><b>最終31枠・至高成立は未検査です。</b> 名牝ランク未確認 ${d.sourceSummary.unconfirmedMares}頭を、実生産可能な名牝と扱いません。元の保存データは変更しません。</p>
  <p class="muted">${esc(d.caveat)}</p>`;
 }catch(e){target.textContent='一次照合エラー：'+e.message;}finally{btn.disabled=false;}},20);
}
// v118: live current-device IDs/rights and planned parent graph (read-only).
function mild118RealdataHtml(plan){
 if(plan?.autoDesign21?.mode!=='mild')return '';
 const api=window.DabimasMildRealdata118;
 if(!api?.inspect)return '<p class="notice warn">v118実登録監査を読み込めません。所持データ・工程は未照合です。</p>';
 const stages=mild119StageRows(plan);
 const a=api.inspect({plan,stages,owned:state.owned,master,homebreds:state.homebreds});
 if(!a)return '';
 const inventory=a.inventory,missing=inventory.unmatched.slice(0,8).map(x=>x.id).join('、');
 const shortages=a.rightsToConfirm.map(x=>`${x.id}（予定${x.uses}回／登録${x.rights==null?'不明':x.rights+'回'}）`).join('、');
 const problems=a.errors.slice(0,6).map(x=>`<li>${esc(x)}</li>`).join('');
 const confirmations=a.unconfirmed.slice(0,6).map(x=>`<li>${esc(x)}</li>`).join('');
 return `<details class="a21-flow" open><summary>v118｜現端末330頭・公開名牝・工程の実データ監査（読み取り専用）</summary>
  <p>所持 ${inventory.acquired}頭（マスター完全一致 ${inventory.matched}頭／未収録 ${inventory.unmatched.length}頭）／公開種牡馬 ${inventory.stallions}頭・繁殖牝馬 ${inventory.mares}頭。取得済み権利0もポイント交換前提で候補に含めます（保存権利数は不変更）。</p>
  ${missing?`<p class="muted">公開血統未収録の所持馬：${esc(missing)}${inventory.unmatched.length>8?' ほか':''}。所持記録は残し、血統は捏造しません。</p>`:''}
  <p>当プラン：基幹9工程＋準備${stages.length-9}工程／仮登録の産駒${a.virtualOutputs.length}件／公開牝馬${a.publicMares.length}種類。取得済み種牡馬は交換前提です。</p>
  ${shortages?`<p class="notice warn"><b>未所持・要確認の種牡馬：</b>${esc(shortages)}</p>`:''}
  ${problems?`<p><b>工程の登録不一致</b></p><ul>${problems}</ul>`:''}
  ${confirmations?`<p><b>資料・ゲーム側で未確認</b></p><ul>${confirmations}</ul>`:''}
  ${a.proposedFirst?`<p>設計上の先頭工程：${esc(a.proposedFirst.label)} ─ ${esc(a.proposedFirst.sire)} × ${esc(a.proposedFirst.mare)}（在庫・理論成立は未確認）</p>`:''}
  <p class="muted">${esc(a.caveat)} この監査は端末データを更新しません。</p></details>`;
}
function mild97ReadinessHtml(plan){
 const report=mild97LiveReport(plan,true);if(!report)return '';
 const status=report.ok?'構造・保存内容を再照合済み（ゲーム内未確認）':'保存後の変更または未確認事項あり';
 const errors=report.errors.length?`<p class="notice warn"><b>再検証が必要：</b>${esc(report.errors.slice(0,5).join('／'))}${report.errors.length>5?'（ほか'+esc(report.errors.length-5)+'件）':''}</p>`:'';
 const mares=report.publicMares.map(m=>`<li>${esc(m.id)}：予定${esc(m.uses)}回（入手・在庫未確認）</li>`).join('');
 const rights=report.publicSires.filter(s=>!s.owned).map(s=>
  `<li>${esc(s.id)}：予定${esc(s.uses)}回／登録権利${esc(s.rights===null?'未確認':s.rights+'回')}${s.shortage>0?'（不足'+esc(s.shortage)+'回）':''}</li>`).join('');
 return `<details class="a21-flow" open><summary>v97｜生産前の再検証：${esc(status)}</summary>
  <p>設計条件：<b>${esc(report.currentRace||'未確認')}</b>／${esc(GOAL_LABELS[report.currentGoal]||report.currentGoal||'未確認')}。基幹${report.core}工程＋準備${report.preparations}工程、最終31枠と締め肌の血統を現在の登録から再計算しました。</p>
  ${errors}${report.ok?'<p class="notice">登録上の父母・31枠・過去の保存内容は一致しています。次はゲーム内で実際の配合理論と繁殖牝馬の確保を確認してください。</p>':''}
  <details><summary>公開繁殖牝馬の確保・重複利用（${report.publicMares.length}種類）</summary><ul>${mares||'<li>公開牝馬の直接使用なし</li>'}</ul><p class="muted">公開CSVは牝馬を所有している証明ではありません。必要な数はゲーム内で確保してください。</p></details>
  ${rights?`<p class="muted"><b>未所持の種牡馬に注意：</b></p><ul>${rights}</ul>`:''}
  <p class="muted">${esc(report.limitations)} 既存プランの親馬や距離を変更すると旧検証結果は無効になります。再び「作成決定」で設計してください。</p></details>`;
}
function mild96VariantHtml(plan){
 const x=plan?.mild96;if(!x||x.version!==96)return '';
 const list=(x.considered||[]).map(r=>`<tr><td>${esc(r.id)}</td><td>${esc((r.factors||[]).join('・')||'未収録')}</td><td>${esc(r.rights)}</td><td>${esc(r.checked31?'再検査済み':'不採用')}</td></tr>`).join('');
 return `<details class="a21-flow"><summary>v96｜締め肌の父仕込み・同名異因名の比較（${esc(x.checked)}件）</summary>
 <p>採用：<b>${esc(x.chosen)}</b> ／ 比較前：${esc(x.previous)} ／ ${x.changed?'同名異因名を変更':'比較の結果、維持'}。</p>
 <p class="muted">${esc(x.caveat)}</p><div class="pedigree-scroll"><table class="detailtbl"><thead><tr><th>比較した取得済み種牡馬</th><th>本人因子</th><th>登録権利</th><th>再検査</th></tr></thead><tbody>${list}</tbody></table></div>
 <p class="muted">締め肌の父を1代仕込むDDSルートのみ対象。ゲーム内成立確定や能力値予想ではありません。権利0の候補も検査対象です。</p></details>`;
}
function mild95SiblingHtml(plan){
 const a=plan?.mild95;
 if(!a)return '';
 const status=a.blocked?'既知の全兄弟姉妹の衝突あり':'公開血統の既知ペアのみ照合済み（未網羅）';
 return `<details class="a21-flow"><summary>v95｜至高・全兄弟姉妹の追加チェック：${esc(status)}</summary>
  <p>${esc(a.status||'未確認')}</p>
  <p class="muted">${esc(a.caveat||'母系の隠れた牝馬などは未確認です。')} <a href="https://note.com/huh_ds/n/n0eb8a439d3f3" target="_blank" rel="noopener">根拠：ふふ牧場のプレイヤー検証</a>（2026-11-16確認）</p>
  </details>`;
}
function mild94ReleaseHtml(plan){
 const a=plan?.mild94;if(!a)return '';
 const anchors=(a.anchors||[]).map(x=>`${esc(x.id)}〔${esc(x.factors.join('・')||'因子未収録')}〕`).join(' ／ ');
 const historicalOtherWarnings=(a.warnings||[]).filter(x=>!/登録権利|必要権利|種付け権利|権利数|不足[0-9０-９]+回/.test(x));
 const warning=historicalOtherWarnings.length?`<p class="notice warn"><b>旧保存時の注意：</b>${esc(historicalOtherWarnings.join('／'))}</p>`:'';
 return `<details class="a21-flow" open><summary>v94｜最終保存案の再検査：${a.ok?'血統と締め肌の一次条件を再確認':'要再確認'}（ゲーム内未確認）</summary>
 <p><b>採用した指定3頭：</b>${anchors||'未確認'}。登録因子 ${esc(a.anchorFactorKinds??'未確認')}種類、最終血統 ${esc(a.finalRows)}/31枠、追加仕込みを含む記録工程 ${esc(a.stagesChecked)}件。</p>
 <p><b>締め肌（工程${esc(a.closingStep??'未確認')}）：</b>探索時 完璧${esc(a.expectedPerfect)}／超完璧${esc(a.expectedSuperPerfect)} → <b>最終連結後 完璧${esc(a.actualPerfect)}／超完璧${esc(a.actualSuperPerfect)}</b>。ここでの「成立」は公開血統データからの一次判定です。</p>
 <p class="muted">登録所持馬の予定種付けは延べ${esc(a.plannedPublicUses)}回です。取得済み種牡馬はポイント交換前提で扱い、元の権利記録は変更しません。</p>
 ${warning}${a.errors?.length?`<p class="notice warn">要修正：${esc(a.errors.join('／'))}</p>`:''}
 <p class="muted">${esc(a.caveat)}</p></details>`;
}
// v93 | Candidate selection evidence. This is a scoped bounded-search receipt,
// not a game-verified strength ranking or a claim of exhaustive optimality.
function mild93Audit(trials,selectedTrial,selectedCandidate,goal,choice,fast){
 const label={dds:'DDS（母母父）',maternal:'DSS（母側）',paternal:'旧（父側）'};
 const items=(trials||[]).map((t,i)=>{
  const c=t?.ranked?.[0]?.candidate;
  if(!c||c.matches!==3||c.full?.known!==31)return null;
  const m=window.DabimasMildFinish610?.metric?.(c,goal)||null;
  return {key:i,route:t.routeType,routeLabel:label[t.routeType]||t.routeType,
   anchor:t.anchor?.base||'',variants:(t.anchor?.set||[]).map(r=>r.id),
   anchorFactorKinds:new Set((t.anchor?.set||[]).flatMap(r=>Array.isArray(r.factors)?r.factors:[])).size,
   factorRows:(t.anchor?.set||[]).map(r=>({id:r.id,factors:Array.isArray(r.factors)?[...r.factors]:[]})),
   slots:{...(t.draft?.routeDraft?.slots||{})},
   theory:c.theory66?.superPerfect==='成立'?'超完璧':c.theory66?.perfect==='成立'?'完璧':'未確認',
   theoryRank:opt66TheoryRank(c),additionalBirths:Number(c.additionalBirths)||0,
   independentCrosses:m?.independentCrossEvidence??null,
   crossFactors:m?.crossFactorEvidence??null,
   sourceScore:m?.score??null,
   chosen:t===selectedTrial,valid31:true};
 }).filter(Boolean);
 // Sorting here changes REPORT ORDER ONLY. It never replaces the engine's
 // validated winner or turns an unverified cross score into game ability.
 const order=(a,b)=>b.theoryRank-a.theoryRank||a.additionalBirths-b.additionalBirths||
  ((b.independentCrosses??-1)-(a.independentCrosses??-1))||
  ((b.crossFactors??-1)-(a.crossFactors??-1))||a.key-b.key;
 const chosen=items.find(x=>x.chosen)||null;
 const alternatives=items.filter(x=>!x.chosen).sort(order).slice(0,5);
 const reviewedRoutes={dds:0,maternal:0,paternal:0};
 for(const x of items)if(Object.hasOwn(reviewedRoutes,x.route))reviewedRoutes[x.route]++;
 return {version:93,choice,fast:!!fast,goal,reviewed:items.length,
  validRoutes:reviewedRoutes,chosen:chosen?{...chosen,localRefinementPossible:true}:null,
  alternatives,shown:alternatives.length,gameVerified:false,
  scope:'一次基礎探索で9工程・31枠・指定祖先を確認できた各ルートの代表候補のみ。名牝・Xの途中差替え後の最終案は別途血統検査。探索上限あり。',
  caveat:'理論の見込み、追加工程、文書化済み独立クロスを表示。未収録因子・全兄弟姉妹の成立阻害・SP/ST実測は未確定。ゲーム内の至高成立は未確認。数値は競走能力ではない。'};
}
function mild93AuditHtml(plan){
 const a=plan?.mild93;if(!a)return '';
 const row=(x,first)=>`<tr><td>${first?'<b>採用基礎案</b>':'別の基礎案'}</td><td>${esc(x.anchor)}<br><small>${esc((x.variants||[]).join('・'))}</small><br><small>登録因子 ${esc(x.anchorFactorKinds??'未確認')}種類：${(x.factorRows||[]).map(r=>esc((r.factors||[]).join('・')||'未収録')).join(' ／ ')}</small></td><td>${esc(x.routeLabel)}</td><td>${esc(x.theory)}</td><td>${esc(x.additionalBirths)}</td><td>${esc(x.independentCrosses??'未計算')}</td></tr>`;
 const c=a.chosen;
 return `<details class="a21-flow"><summary>v93｜一次基礎案の比較：31枠を確認できた候補${esc(a.reviewed)}件</summary>
 <p class="muted">DDS ${esc(a.validRoutes?.dds||0)}件／DSS ${esc(a.validRoutes?.maternal||0)}件／旧ルート ${esc(a.validRoutes?.paternal||0)}件。${a.fast?'高速限定探索':'詳細探索'}で、選んだ中心種牡馬・異因名・締め肌理論・準備回数を確認します。</p>
 <div style="overflow-x:auto"><table class="detailtbl"><thead><tr><th>位置</th><th>中心種牡馬・異因名3頭</th><th>経路</th><th>締め肌</th><th>追加準備</th><th>記録済み独立クロス</th></tr></thead><tbody>${c?row(c,true):''}${(a.alternatives||[]).map(x=>row(x,false)).join('')||'<tr><td colspan="6">比較できる別案なし</td></tr>'}</tbody></table></div>
 <p class="muted">${esc(a.scope)} ${esc(a.caveat)} この一覧は<b>最終保存プランの評価結果ではありません</b>。一次候補の比較後に名牝・補助Xが差し替えられるため、最終案はv94の再検査欄で確認してください。</p></details>`;
}
function auto21Result(plan,ped,goal,mode,meta){
 const c=effectiveCrossFactors16(ped.rows,plan);
 const extraReport=mode==='mild'&&isMaternalDDS67(plan)?mildExtraCross143(ped.rows,plan,c).pairs:null;
 const extraLabel=extraReport?.validRoots?String(extraReport.filtered.length):'未確認';
 const lines4=ped.rows.filter(r=>r.path.length===4);
 const sp=lines4.filter(r=>BONUS_SPEED.has(canonicalLine(r.line))).length;
 const st=lines4.filter(r=>BONUS_STAMINA.has(canonicalLine(r.line))).length;
 const foalRow=ped.rows.map(r=>({...r}));
 const sire=meta.sire,mare=meta.mare;
 const goalName=GOAL_LABELS[goal]||'バランス';
 const counts=Object.entries(c.frequency).map(([f,n])=>chip(f+' ×'+n)).join('');
 return `<div class="a21-report"><h3>作成済み｜${esc(plan.title)}</h3>
 <p class="normal167-only">研究上の推奨案・自動保存済み。ゲーム内成立・種付け権利を確認してください。</p><div class="a21-metrics"><div><b>${meta.stages||9}</b><small>生産工程（仮設計・追加仕込み含む）</small></div><div><b>${ped.known}/31</b><small>最終産駒・種牡馬祖先</small></div><div><b>${c.independentCount}</b><small>全クロス候補（至高指定含む）</small></div><div><b>${c.total}${c.complete?'':'+'}</b><small>因名判明分の全クロス因子</small></div>${extraReport?`<div><b>${esc(extraLabel)}</b><small>追加独立クロス候補（至高由来除外）</small></div>`:''}</div>
 ${production165Html(plan,'result')}
 <p>目標：${esc(goalName)}｜レース：${esc(plan.target)}｜${isMaternalDDS67(plan)?(plan.hard23?.version===174?'至高3代目種牡馬の母系DDS配置を逆算（補助Xは必要時に追加仕込み）':'選択した至高3代目種牡馬の直仔牝馬×所持締め肌父Aを逆算（必要なら1代仕込み）'):isMaternal66(plan)?(plan.hard23?.version===174?'母系DSSに至高3異因名を配置し、基礎名牝・補助Xと父母枝を探索しました':'公開名牝7頭と所持の至高3異因名を配置しました（補助X不要）'):'名牝6頭と所持種牡馬を自動配置しました'}。</p>
 ${mild69PrepStages(plan).length?`<p class="notice"><b>追加準備 ${mild69PrepStages(plan).length}工程</b>を基幹工程1より前に生産します。下の「生産順の配合フロー」に父母・産駒を記載しています。</p>`:''}
 ${plan.mild50?.reusedCount?`<p class="notice"><b>v5.0 実馬再利用：${plan.mild50.reusedCount}工程短縮</b>。基本9工程のうち新規生産は${plan.mild50.productionStages}工程です。既存実馬の父母・性別・31枠を一致検証しました。実馬記録の編集時はリンクを再確認します。</p>`:''}
 ${!isMaternal66(plan)&&!plan.hard23&&plan.research10?.xSelection31?`<p class="muted"><b>工程7の補助X：</b>${esc(plan.research10.xSelection31.selected)}（${esc(plan.research10.xSelection31.lineage||'子系統未確認')}）。所持X ${plan.research10.xSelection31.candidateCount}頭を各6牝馬候補の固定条件で再比較。独立追加クロス候補：${esc(plan.research10.xSelection31.extraIndependentCrosses.join('・')||'なし')}。${(plan.research10.xSelection31.tiedCount||1)>1?`参考評価で同点${plan.research10.xSelection31.tiedCount}頭（最良確定ではありません）。`:''}全組合せの最適保証ではありません。</p>`:''}
 ${plan.mildDiversity60?`<details class="a21-flow"><summary>v8.5｜親系統・子系統の配置監査（中心種牡馬に連動）</summary><p>必須至高の3×4×5祖先とその子孫を除く、4・5代目の対象${esc(plan.mildDiversity60.eligibleSlots)}枠：親系統判明${esc(plan.mildDiversity60.parentKnown)}枠／未確認${esc(plan.mildDiversity60.parentUnknown)}枠。基準親系統 ${esc(plan.mildDiversity60.focusParent||'未確認')} の追加重複 ${esc(plan.mildDiversity60.extraFocusParent??'未確認')}枠。参考：Ro ${esc(plan.mildDiversity60.extraRoyalCharger)}枠・非Ro ${esc(plan.mildDiversity60.nonRoyalCharger)}枠。子系統判明${esc(plan.mildDiversity60.childLineKnown)}枠／異なる子系統${esc(plan.mildDiversity60.distinctChildLines)}種類。</p><p class="muted">親系統は公開CSVのpa列と公式限定資料を参照。未確認を有利扱いしません。至高と途中の完璧・超完璧の条件を優先し、研究評価が同点の場合だけ選択中心種牡馬の親系統重複を参考比較します。子系統数が多ければ強いと保証するものではありません。</p></details>`:''}
 <p class="muted">自家製種牡馬の本人因子はゲーム内実測待ちです。表示するクロス因子${c.total}${c.complete?'':'+'}個は公開血統中心の試算であり、最終確定値ではありません。実測因子を登録した後は、保存プランを開いて保存プランの実測因子プレビューで反映位置を確認してください。</p>
 <p><b>全クロス因子の内訳（至高指定含む・研究上）：</b>${counts||'因名確定分なし'}。<br>${mode==='mild'?'子系統からSP/STへの直接加点は行いません。':`4代目のSP/ST対象系統 ${sp}／${st}枠。`}ニトロ段階・正確なSP/ST・公式BC勝率は未計算です。</p>
 <details class="a21-flow"><summary>全クロス候補と配置位置（至高指定含む）</summary>${c.crosses.map(x=>`<p><b>${esc(x.name)}</b>：${esc(x.paths.join(' × '))} ／ 因子${x.total}（${x.unresolved.length?'因名未確認あり':'因名判明分'}）</p>`).join('')||'なし'}</details>
 ${extraReport?.validRoots?`<details class="a21-flow"><summary>追加独立クロス候補（探索評価と同じ基準）</summary>${extraReport.filtered.map(x=>`<p><b>${esc(x.name)}</b>：${esc(x.paths.join(' × '))} ／ ${x.outsidePairEvidenceComplete?'因子記録あり':'因名・因子未確認（加点なし）'}</p>`).join('')||'なし'}<p class="muted">至高指定馬とその継承経路を除外。ゲーム内効果は未確認。</p></details>`:''}
 ${meta.searchNote?`<p class="notice">${esc(meta.searchNote)}</p>`:''}
 ${audit34Html(plan,ped)}
 ${mild84GateHtml(plan)}
 ${mild97ReadinessHtml(plan)}
 ${mild56TheoryHtml(plan)}
 ${cross36Html(ped)}
 ${external103Html(plan)}
 ${evidence37Html(ped,plan)}
 <p class="muted"><b>v3.5 候補選択基準：</b>祖先の欠損・衝突など、客観的な血統構造の不備が少ない候補を優先し、同等なら従来の研究用評価で比較します。因子未収録は因子なしと判定しません。<b>ゲーム内の至高成立・能力優劣は未検証です。</b></p>
 ${plan.mild66?`<div class="notice"><b>${isMaternalDDS67(plan)?'v6.9｜DDS8枠逆算ルート':'v6.6｜母側3代目の別ルート'}：</b>最終祖先 ${isMaternalDDS67(plan)?'DDS':'DSS'}／SSSS／SDSSS。実際の9工程を全て再連結し、近親回避・31枠・異因名と因子を照合。締め肌は工程2で、超完璧${esc(plan.mild66.evaluation?.superPerfect||'未確認')}／完璧${esc(plan.mild66.evaluation?.perfect||'未確認')}（部分的親系統）。<b>成立確定ではありません。</b>${isMaternalDDS67(plan)?'取得済み種牡馬→必要時1代仕込み→母系を逆算。9基本工程＋必要な追加準備のみです。':'名牝7枠の上限付き探索です。'}</div>`:''}
 ${plan.mild74?`<details class="a21-flow"><summary>v7.4｜至高4代目・5代目の配置比較（${esc(plan.mild74.compared||0)}候補）</summary>
  <p class="muted">選択した至高の中心種牡馬を3代目に固定し、4代目（SSSS）と5代目（SDSSS）の異因名を入れ替えて9基幹工程・31枠・締め肌理論を再検査しました。採用配置：4代目 ${esc(splitName(plan.mild74.selected?.g4||'').variant||'未確認')} ／ 5代目 ${esc(splitName(plan.mild74.selected?.g5||'').variant||'未確認')}。</p>
  ${(plan.mild74.variants||[]).map(v=>`<p class="muted"><b>${esc(splitName(v.slots?.g4||'').variant||'不明')}（4代目）→${esc(splitName(v.slots?.g5||'').variant||'不明')}（5代目）</b>：${v.qualified?'9工程の一次検査通過':'限定探索で成立案なし'} ／ 締め肌${esc(v.theory)} ／ 追加準備${v.additionalBirths==null?'未確認':esc(v.additionalBirths)}工程 ／ 因子位置の研究用順位${v.factor?.valid?esc(v.factor.score):'未確認'}。${v.reason?esc(v.reason):''}</p>`).join('')}
  <p class="muted"><b>比較順：</b>締め肌の超完璧→完璧、必要な新規準備工程の少なさを優先。同一3頭・同一3代目の4/5代交換で条件が同じ場合、記録済み因子の4代目優先を研究上の仮順位として利用します。4代目の実際の効果倍率は未検証です。ゲーム内の強さ・至高成立を保証しません。</p>
 </details>`:''}
 ${plan.mild610?`<details class="a21-flow"><summary>v6.10｜マイルド型・最終31枠の比較（${plan.mild610.tests||0}候補）</summary>
  <p class="muted">至高祖先と締め肌の理論を維持し、対象工程に使う名牝を変更して全9工程・最終31枠を再検査しました。比較は${esc(plan.mild610.limited?'上限到達の部分探索':'上限付きの部分探索')}です。</p>
  <p class="muted">研究用相対評価：${esc(plan.mild610.before?.score??'未計算')} → ${esc(plan.mild610.after?.score??'未計算')} ／ 改善${plan.mild610.improved?'あり':'なし（元の構成を維持）'} ／ 入れ替えた基幹工程：${esc((plan.mild610.changedSteps||[]).join('・')||'なし')}。</p>
  <p class="muted">採用案の独立クロス候補 ${esc(plan.mild610.after?.independentCrossCandidates??'未確認')}種類（因子記録まで確認 ${esc(plan.mild610.after?.independentCrossEvidence??'未確認')}種類）、4〜5代目で記録がある因子枠 ${esc(plan.mild610.after?.ancestorFactorsRecorded??'未確認')}枠、子系統 ${esc(plan.mild610.after?.childLineDiversity??'未確認')}種類。<b>因子・クロスのゲーム内効果やSP/ST能力を算出した数値ではありません。</b></p>
 </details>`:''}
 ${plan.mild71?`<details class="a21-flow"><summary>v7.1｜マイルド型・名牝2工程同時比較（${esc(plan.mild71.tested||0)}組）</summary>
  <p class="muted">工程3〜7のうち2工程を同時に差し替え、親子関係・31枠・至高指定位置・締め肌の配合理論をすべて再検査しました。${esc(plan.mild71.rejected||0)}組は不成立・根拠不足等で不採用です。</p>
  <p class="muted">研究用相対評価：${esc(plan.mild71.before?.score??'未計算')} → ${esc(plan.mild71.after?.score??'未計算')} ／ 採用：${plan.mild71.improved?'改善':'変更なし'} ／ 変更した工程：${esc((plan.mild71.changedSteps||[]).join('・')||'なし')}。</p>
  <p class="muted">超完璧→完璧を優先し、同じ理論なら新規生産回数が少ない案を優先。工程増だけの研究スコア上昇は採用しません。${plan.mild71.limited?'比較上限に到達。':'上限付き部分探索。'} 強さやゲーム内理論の確定ではありません。</p>
 </details>`:''}
 ${isMaternalDDS67(plan)&&plan.chain09?.outputs?.[9]?mild71BirthReview(plan):''}
 ${plan.mild75?.savedBirths?mild75ReuseHtml(plan):''}${mild76CoreReuseHtml(plan)}
 ${mild72ScheduleHtml(plan)}
 ${mild79CacheHtml(plan)}
 ${mild85ExtraHtml(plan)}
 ${mild87GlobalHtml(plan)}
 ${mild108CompareHtml(plan)}
 ${mild94ReleaseHtml(plan)}${mild96VariantHtml(plan)}
 ${mild93AuditHtml(plan)}
 ${mild104Html(plan)}
 ${mild88CoverageHtml(plan)}
 ${mild89CoverageHtml(plan)}
 ${mild107NitroHtml(plan)}
 ${mild78EvidenceHtml(plan)}
 ${mild77TopologyHtml(plan)}
 ${plan.mild67?`<div class="notice"><b>v8.5｜中心種牡馬から締め肌DDS逆算：</b> ${plan.mild67.centerParentLines?.values?.length===2?`固定親系統 ${esc(plan.mild67.centerParentLines.values.join('・'))}（公開CSV由来、ゲーム内未確認）。`:''}工程1：選択した至高3代目の直仔牝馬、工程2：${esc(plan.mild67.selectedSireId||'未指定')}と配合。超完璧${esc(plan.mild67.closingTheory?.superPerfect||'未確認')}／完璧${esc(plan.mild67.closingTheory?.perfect||'未確認')}。面白${esc(plan.mild67.closingTheory?.interestingDistinct??'未確認')}/8種類・見事${esc(plan.mild67.closingTheory?.matching||'未確認')}。追加の自家製種牡馬 ${plan.mild67.extraSireBirths}頭・基礎牝馬 ${plan.mild67.extraMareBirths||0}頭。親系統の根拠：${plan.mild67.parentDataObserved?'公開CSVのpa列を照合':'公式限定資料のみ（公開CSVの再取り込みを推奨）'}。見事不一致を早期除外した候補${plan.mild67.prunedMatching||0}組、面白7系統未達で除外した候補${plan.mild67.prunedInteresting||0}頭。v6.9逆算探索${plan.mild67.inverse69?.precheckedPrepared||0}件（上限付き）。種側・肌側で各最大1工程（合計2工程）を有限枠で比較。採用には最終31枠の検査が必要。ゲーム内成立確定ではありません。</div>`:''}
 ${plan.mild57?`<div class="notice"><b>v5.7 締め肌の途中配合理論優先：</b>超完璧 → 完璧 → 未確認 → 不成立の順で既存9工程の${esc(plan.mild57.tested)}候補を比較しました。開始：${esc(plan.mild57.start?.superPerfect)}／${esc(plan.mild57.start?.perfect)}、採用：超完璧${esc(plan.mild57.end?.superPerfect)}・完璧${esc(plan.mild57.end?.perfect)}。奇跡は探索対象外。<b>未確認は成立扱いしません。</b> 親系統は部分収録のため、候補が未確認のままになる場合があります。追加世代による自家製起点探索はv5.8で限定追加しました（採用条件あり）。</div>`:''}
 ${plan.mild58?`<div class="notice"><b>v5.8 マイルド・母系1代仕込み：</b>所持種牡馬${esc(plan.mild58.tested)}候補を工程6の前に追加する形で比較。${plan.mild58.chosenSireId?`採用：${esc(plan.mild58.chosenSireId)}（全${esc(plan.mild58.resultStages)}工程）。`:'途中配合理論の確実な改善と研究評価の維持を同時に満たす候補はなく、9工程のままです。'}超完璧・完璧のみ評価し、奇跡は除外。<b>ゲーム内成立・締め肌能力は未確認。</b>探索は上限付きです。</div>`:''}
 ${plan.mild55?`<div class="notice"><b>v5.5 マイルド型・複数枠の同時改善：</b>2枠変更${esc(plan.mild55.checked)}候補を照合（名牝ペア${esc(plan.mild55.marePairTrials)}／補助X＋名牝${esc(plan.mild55.xMareTrials)}）。${plan.mild55.improved?'研究上の評価が改善':'上位候補は従来案を維持'}。網羅探索・ゲーム内成立保証ではありません。</div>`:''}
 ${plan.mild53?`<div class="notice"><b>v5.3 マイルド型の同工程改善：</b>名牝・補助Xの差し替えを${esc(plan.mild53.searched)}件比較。追加クロス候補 ${esc((plan.mild53.namedExtraCrosses||[]).join('、')||'未検出')}。評価は研究上の局所比較であり、最強・ゲーム内成立を保証しません。</div>`:''}
 ${plan.mildDistance54?`<div class="notice"><b>v5.4 マイルド型の目標距離チェック：</b>締め種父系の起点となる${isMaternal66(plan)?'4':'3'}代目 ${esc(plan.mildDistance54.anchorG3)}／公開距離 ${plan.mildDistance54.range?esc(`${plan.mildDistance54.range.min}〜${plan.mildDistance54.range.max}m`):'未収録'}／目標 ${esc(plan.mildDistance54.race)}。<b>${plan.mildDistance54.rangeStatus==='covered'?'距離範囲内':plan.mildDistance54.rangeStatus==='outside'?'距離範囲外（要注意）':'距離適性未確認'}</b>。${isMaternal66(plan)?'母側3代配置では祖先の距離を探索順位に使わず、参考表示のみ。':'父系起点の距離は探索時の参考情報。'}得意距離の一致やゲーム内の能力を保証しません。</div>`:''}
 ${mild30Html(plan)}
 ${reuse44Html(plan)}
 ${production63Html(plan)}
 ${mild80ProductionDemand(plan)}
 ${mild81ExecutionHtml(plan)}
 ${auto21Flow(plan)}
 ${renderGamePedigree20(sire,mare,{...ped,rows:foalRow},plan)}
 ${plan.externalReview48?`<div class="btnrow"><button class="btn grey" type="button" data-external-review="${esc(plan.id)}">種・肌・産駒の31枠を外部照合用に出力（TXT）</button></div><p class="muted">ダビふぁく等に照らして目視で確認するための資料です。ツールへの自動転送・至高成立の確定判定ではありません。</p>`:''}
 <div class="notice warn normal167-warning">これは研究用の血統シミュレーションです。至高の成立・全兄弟姉妹の除外条件・クロス効果・本人因子・SP/STは未確認です。牝馬の採用SP/ST基準は実際のゲノム解析を確認してから設定してください。${meta.limited?'追加クロスは上限付きの部分探索です。':''}</div>
 <div class="btnrow"><button class="btn" type="button" id="auto21OpenPlan" data-plan-id="${esc(plan.id)}">保存プランを開き、工程と採用ラインを編集</button></div></div>`;
}
// v3.5: prefer reproducible pedigree structure, never interpret research score as ability.
function auto35Quality(pedigree,plan){
 const api=window.DabimasResearchQuality35;
 const ids=['g3','g4','g5'].map(k=>plan.routeDraft?.slots?.[k]||'');
 return api?api.inspect(pedigree,ids,Object.values(anchorPaths66(plan))):{unavailable:true,structural:0,missingNames:0,coverage:0,summary:'監査モジュール未読込'};
}
function auto35CompareQuality(a,b){
 const api=window.DabimasResearchQuality35;
 return api&&a&&!a.unavailable&&b&&!b.unavailable?api.compare(a,b):0;
}
// v3.7: compare documented theory/cross evidence only after structural quality.
function auto37Evidence(pedigree,plan){
 const api=window.DabimasResearchEvidence37;
 const ids=['g3','g4','g5'].map(k=>plan.routeDraft?.slots?.[k]||'');
 return api?api.inspect(pedigree,ids,Object.values(anchorPaths66(plan))):{unavailable:true};
}
function auto37Compare(a,b){
 const api=window.DabimasResearchEvidence37;
 return api?api.compare(a,b):0;
}
function auto38Validation(pedigree,plan){
 const api=window.DabimasResearchValidation38;
 const ids=['g3','g4','g5'].map(k=>plan.routeDraft?.slots?.[k]||'');
 return api?api.inspect(pedigree,ids,Object.values(anchorPaths66(plan))):null;
}
function auto38Compare(a,b){
 const api=window.DabimasResearchValidation38;
 return api&&a&&b?api.compare(a,b):0;
}
function evidence37Html(ped,plan){
 const x=auto37Evidence(ped,plan);
 const v38=auto38Validation(ped,plan);
 if(x.unavailable)return '<p class="notice warn">v3.7根拠比較モジュールが未読込です。評価根拠は未確認です。</p>';
 return `<details class="a21-flow"><summary>v3.8｜探索に用いた判定根拠：${x.anchorObserved?'指定祖先の一次条件を確認':'指定祖先の確認が必要'}</summary>
 <p class="muted">3×4×5同名：${x.anchorSameName?'一致':'要確認'} ／ 登録ID：${x.anchorDistinctIds?'別ID3頭':'要確認'} ／ 指定箇所の判明因子：${x.anchorFactorKinds}種類。</p>
 <p class="muted">父母共通の同名祖先：${x.bothSideNames}種類 ／ 因名・因子が全位置で判明した候補：${x.fullyDocumented}種類 ／ 未確認の候補：${x.unresolvedCrossNames}種類。</p>
 <p class="muted"><b>追加検証：</b>${v38?esc(v38.state):"検証モジュール未読込"}。${v38?`3箇所の判明因子は計${v38.totalKnownFactors}個・${v38.distinctFactorTypes}種類。因名と因子の衝突${v38.variantFactorConflicts.length}件。`:""}4種類・6因子の報告例は独立検証前のため、成立確定とは扱いません。全兄弟姉妹の阻害条件も未確認です。</p>
 <p class="muted">データ構造が同等の候補同士では、判明している根拠が多い候補を優先します。クロス数は効果の強さではなく候補数です。ゲーム内の至高成立、独立クロスの有効性、ニトロ、SP/STは保証できません。</p></details>`;
}
function auto21Create(){
 const out=$('auto21Result'),run=$('auto21Run');
 if(document.body?.classList?.contains("normal167")){ $("auto21Mode").value="mild";$("auto21Route").value="maternal-auto";$("auto21Fast").checked=true; }
 const selection=$('auto21Horse').value;
 let selectionInfo=window.DabimasFamilySearch46?.resolve(auto21Candidates,selection,24,6);
 const autoPick=selectionInfo?.mode==='auto';
 const familyPick=selectionInfo?.mode==='family';
 let selected=null;
 if(!selectionInfo?.pool?.length){out.innerHTML='<div class="notice warn">取得済みの至高候補を先に確認してください。</div>';return;}
 if(!master.length){out.innerHTML='<div class="notice warn">血統の自動生成には公開マスターが必要です。「データ管理」からCSVを読み込んでください。</div>';return;}
 const goal=$('auto21Goal').value,mode=$('auto21Mode').value;
 // v99: Prevent a misleading 'complete' design when imported mare pedigrees
 // or the chosen stallion are absent. Other unmatched owned IDs remain
 // registered and eligible as soon as their real public data is imported.
 const coverage99=mode==='mild'?window.DabimasMildCoverage99?.inspect?.({
  owned:state.owned,master,sexOf:horseSex,selected:selectionInfo.pool.flatMap(x=>x?.set||[])
 }):null;
 if(mode==='mild'&&!coverage99){out.innerHTML='<div class="notice warn">v99のCSV診断が読み込まれていません。再読み込みしてください。</div>';return;}
 if(coverage99&&!coverage99.canRun){out.innerHTML=`<div class="notice warn"><b>v99｜実データ不足のため設計を開始できません。</b> ${esc(coverage99.errors.join('／'))}。データ管理で公開CSVを更新してください。所持情報・保存プランは変更しません。</div>`;return;}
 if(coverage99){
  const recorded=new Set(master.map(r=>key(r.id)));
  selectionInfo={...selectionInfo,pool:selectionInfo.pool.filter(x=>(x.set||[]).every(r=>recorded.has(key(r.id))))};
  if(!selectionInfo.pool.length){out.innerHTML='<div class="notice warn">選択した起点候補の血統が公開CSVに収録されていません。所持情報は維持しています。</div>';return;}
 }
 const coverageBanner99=coverage99?`<div class="notice"><b>v99｜探索前の公開データ診断</b>　所持${coverage99.ownedCount}頭／CSV一致${coverage99.matched}頭／祖先・因子収録${coverage99.usable}頭（未収録${coverage99.missing.length}・不完全${coverage99.incomplete.length}）。公開繁殖牝馬${coverage99.mares}頭（祖先15枠収録${coverage99.completeMares}頭）。権利0：${coverage99.zeroRights}頭（候補から除外しません）。${coverage99.warnings.length?esc(coverage99.warnings.join('／'))+'。':''}<br>${esc(coverage99.caveat)}</div>`:'';

 const routeChoice=$('auto21Route')?.value||'maternal-auto';
 const race=$('auto21Race').value;
 const fast=mode==='mild'&&($('auto21Fast')?.checked!==false);
 run.disabled=true;out.innerHTML=coverageBanner99+'<p class="notice">名牝と取得済み種牡馬から血統を試算しています…</p>';
 // Allow the progress text to paint before the CPU-only bounded search.
 setTimeout(async ()=>{
 const yieldToBrowser=()=>new Promise(resolve=>setTimeout(resolve,0));
 // Per-operation bounded reuse; never retain old CSV, plan or acquired-horse state.
 const inverseMemo79=new Map(),inverseStats79={hits:0,misses:0};
 let mildRollback=null,mildCommitted=false;
 try{
  // v4.5: Automatic anchor selection uses completed 6-mare/X foundations,
  // not just the three stallions' displayed factor counts. Bounded for responsiveness.
  // Never mutate persistent user data while comparing potential foundations.
  async function foundationFor(anchor){
   // Evaluate all six permutations with their visible 5-generation pedigrees.
   // Run the expensive complete six-mare/X search only for a bounded subset.
   const proto=newPlan(anchor);proto.goal=goal;proto.target=`公式BC想定：${race}`;
   const defaults=defaultRouteSlots(proto.source.members);
   const positioning=window.DabimasPlacement49;
   const permutations=positioning?.rank(anchor.set.map(r=>r.id),slots=>getRouteAudit(proto,slots),goal)||[];
   const layoutLimit=mode==='hard'?1:selectionInfo.pool.length<=3?6:2;
   // v142: distance preflight is a paternal-line proxy only. Do not use
   // the maternal g3's distance or legacy SP/ST child-line weights to prune.
   const distanceApi=window.DabimasDistance54;
   const selectedLayouts=positioning?.pick(permutations,layoutLimit,defaults)||[];
   const trials=[],layoutRecords=[];let tests=0,layoutsChecked=0;
   const flexibleMild=(mode==='mild'||mode==='hard')&&!!window.DabimasMaternalDDS67&&!!window.DabimasInverseMild69;
   // One-click default: maternal 3rd generation FIRST. Test the old route only
   // when no usable maternal 9-stage foundation exists for this anchor.
   // Explicit legacy or comparison modes remain for research/debugging.
   const routeTypes=flexibleMild?
    (routeChoice==='paternal'?['paternal']:routeChoice==='maternal'?['maternal']:
     routeChoice==='both'?['dds','maternal','paternal']:['dds','maternal','paternal']):['paternal'];
   for(const routeType of routeTypes){
    // v93: DDS success is not evidence that a DSS/paternal route cannot
   // offer a stronger closing theory or fewer required matings. Compare all
   // three bounded routes in automatic mode; NEVER stop at the first perfect.
    // v7.4: DDS must compare BOTH fourth/fifth permutations sharing the
    // same third-generation center ancestor, even when the preflight top-two cutoff
    // would discard one. Legacy routes keep their original shortlist.
    const routeLayout=routeType==='dds'?'maternal-dds-g3':routeType==='maternal'?'maternal-g3':'paternal-g3';
    const routeProto={...proto,routeDraft:{layout:routeLayout}};
    const routeRanked=(mode==='mild'||mode==='hard')&&positioning?positioning.rank(anchor.set.map(r=>r.id),slots=>getRouteAudit(routeProto,slots),goal,{neutral:true}):permutations;
    const routeSorted=mode==='mild'&&distanceApi?distanceApi.rankForRoute(routeRanked,race,id=>map.get(key(id))||null,routeType):routeRanked;
    const routePicked=(mode==='mild'||mode==='hard')?positioning?.pick(routeSorted,layoutLimit,defaults)||[]:selectedLayouts;
    const layouts=routeType==='dds'&&window.DabimasMildAnchor74?
     window.DabimasMildAnchor74.selectDDS(routeSorted,routePicked,[]):routePicked;
    for(const layout of layouts){
    layoutsChecked++;
    const draft=newPlan(anchor);draft.goal=goal;draft.target=`公式BC想定：${race}`;
    const slots={...layout.slots};
    draft.routeDraft={slots,paths:routeType==='dds'?{...window.DabimasMaternalDDS67.anchorPaths}:routeType==='maternal'?{...window.DabimasMaternal66.anchorPaths}:{g3:'SSS',g4:'DSSS',g5:'DDDSS'},layout:routeLayout,validated:false};
    draft.steps=routeType==='dds'?buildMaternal66Steps(slots,routeLayout):routeType==='maternal'?buildMaternal66Steps(slots):buildDraftSteps(slots);
    const scopeHard=fast||mode==='hard'?'meihin_fast':'meihin';
    const researched=routeType==='dds'?opt69Find(draft,scopeHard,inverseMemo79,inverseStats79):routeType==='maternal'?opt66Find(draft,scopeHard):opt10Find(draft,scopeHard);tests+=researched.tests||0;
    if(fast||mode==='hard')await yieldToBrowser();
    const eligible=researched.results.filter(x=>x.matches===3);
    // Closing mare theory is the first mild-mode ranking rule. Unknown is
    // never promoted to established, and actual game confirmation is separate.
    if(mode==='mild')for(const candidate of eligible)if(!candidate.theory66)
     candidate.theory66=currentParentTheory68()?.inspect?.(candidate.closingPed)||null;
    const rank78=mode==='mild'&&routeType==='dds'?window.DabimasMildRank78:null;
    const ranked=eligible.map((candidate,i)=>({candidate,i,quality:auto35Quality(candidate.full,draft),evidence:auto37Evidence(candidate.full,draft)}));
    if(rank78?.oneExtraEvidence){
     // Compare optional prepared sires against the BEST validated direct
     // mating of the SAME theory grade, not against a weak arbitrary nine-
     // step candidate. Missing baseline never counts as an improvement.
     const baselines=new Map();
     for(const item of ranked){if((item.candidate.additionalBirths||0)!==0)continue;
      const grade=window.DabimasMildNitro107?.comparisonKey?.(item.candidate);if(!grade)continue;const old=baselines.get(grade);
      if(!old||rank78.compare(item,old,{goal,finish:window.DabimasMildFinish610,
       qualityCompare:auto35CompareQuality,evidenceCompare:auto37Compare,fallback:opt10Sort})<0)baselines.set(grade,item);
     }
     for(const item of ranked){if((item.candidate.additionalBirths||0)!==1||!item.candidate.xPrep||item.candidate.marePrep)continue;
      const base=baselines.get(window.DabimasMildNitro107?.comparisonKey?.(item.candidate));
      item.nitro107=base&&window.DabimasMildNitro107?.oneExtra?window.DabimasMildNitro107.oneExtra(item.candidate,base.candidate,{goal,finish:window.DabimasMildFinish610}):null;
      item.oneExtra85=base?rank78.oneExtraEvidence(item.candidate,base.candidate,{goal,finish:window.DabimasMildFinish610}):
       {version:85,approved:false,compared:false,gameVerified:false,reason:'同じ指定3頭・理論・因子未収録位置の9工程候補を今回の探索範囲で確認できない'};
     }
    }
    ranked.sort((a,b)=>{
      if(rank78)return rank78.compare(a,b,{goal,finish:window.DabimasMildFinish610,
       qualityCompare:auto35CompareQuality,evidenceCompare:auto37Compare,fallback:opt10Sort})||a.i-b.i;
      return (mode==='mild'?opt66TheoryRank(b.candidate)-opt66TheoryRank(a.candidate):0)||
       (mode==='mild'?(a.candidate.additionalBirths||0)-(b.candidate.additionalBirths||0):0)||
       auto35CompareQuality(a.quality,b.quality)||auto37Compare(a.evidence,b.evidence)||opt10Sort(a.candidate,b.candidate)||a.i-b.i;
     });
    if(routeType==='dds')layoutRecords.push({slots:{...slots},routeType,
     coverage89:researched.coverage89?{...researched.coverage89}:null,
     qualified:!!ranked.length,theory:ranked[0]?.candidate?.theory66?.superPerfect==='成立'?'超完璧':ranked[0]?.candidate?.theory66?.perfect==='成立'?'完璧':'未確認',
     additionalBirths:ranked[0]?.candidate?.additionalBirths??null,
     reason:ranked.length?'':'9工程・31枠・締め肌理論の条件を通る案が限定探索で見つからず'});
    if(ranked.length)trials.push({anchor,draft,researched,eligible,ranked,placementKey:layout.signature,placementScore:layout.score,routeType});
    }
   }
   return {trials,layoutRecords,tests,permutations:permutations.length,selectedLayouts:layoutsChecked};
  }
  let initial, anchorTried=0,anchorQualified=0,placementSearches=0,placementQualified=0;
  const viableAnchorTrials=[];
  const candidateAudit=[],layoutAudit74=[];
  // v4.9: pick the *final* 31-sire-slot pedigree after six-mare/X mating
  // instead of treating a single preselected arrangement as immutable.
  for(const anchor of selectionInfo.pool){
   anchorTried++;
   if(fast){out.innerHTML=`<p class="notice">血統を比較しています：中心候補${anchorTried}/${selectionInfo.pool.length}（高速限定探索）。保存データはまだ変更していません。</p>`;await yieldToBrowser();}
   const packet=await foundationFor(anchor);
   if(mode==='mild')
    layoutAudit74.push(...(packet.layoutRecords||[]).map(x=>({...x,base:anchor.base,
     memberIds:anchor.set.map(r=>r.id)})));
   placementSearches+=packet.selectedLayouts;placementQualified+=packet.trials.length;
   candidateAudit.push({base:anchor.base,ids:anchor.set.map(r=>r.id),qualified:!!packet.trials.length,
    placementOptions:packet.permutations,placementsEvaluated:packet.selectedLayouts,
    foundationTrials:packet.tests,topResearchIndex:packet.trials[0]?.ranked[0]?.candidate.idx??null});
   if(!packet.trials.length)continue;
   anchorQualified++;
   for(const trial of packet.trials){
    viableAnchorTrials.push(trial);
    if(!initial){initial=trial;continue;}
    const a=trial.ranked[0],b=initial.ranked[0];
    if(mode==='mild'&&routeChoice==='maternal-auto'&&trial.anchor.base===initial.anchor.base&&trial.routeType!==initial.routeType){
     // v6.8: Never sacrifice a demonstrated perfect/super-perfect closing
     // mating for an UNCONFIRMED DDS. If equal certainty, prioritize DDS.
     const currentRank=opt66TheoryRank(initial.ranked[0]?.candidate);
     const newRank=opt66TheoryRank(trial.ranked[0]?.candidate);
     if(newRank>currentRank||(newRank===currentRank&&
      (a.candidate.additionalBirths||0)<(b.candidate.additionalBirths||0))||(newRank===currentRank&&
      (a.candidate.additionalBirths||0)===(b.candidate.additionalBirths||0)&&
      (window.DabimasMaternalDDS67?.routePriority(trial.routeType)||0)>
      (window.DabimasMaternalDDS67?.routePriority(initial.routeType)||0)))initial=trial;
     continue;
    }
    // v5.4: distance priority is a MILD-only ranking, never a Shiko gate.
    // Unknown distance does not mean incompatible. Hard-mode selection unchanged.
    const distanceApi=window.DabimasDistance54;
    // Maternal-DDS g4 is a remote fourth-generation sire, NOT the finished foal's
    // proven race-distance aptitude. Don't promote a pedigree on that proxy.
    const anchorStud=t=>isMaternal66(t.draft)?null:(map.get(key(t.draft?.routeDraft?.slots?.g3||''))||null);
    // A maternal candidate has no evidence-backed final-sire distance proxy.
    // Comparing its 'unknown' to a paternal candidate's 'covered' would still
    // unfairly demote maternal DDS. Compare only when BOTH proxies are known.
    const trialStud=anchorStud(trial),initialStud=anchorStud(initial);
    const distanceOrder=mode==='mild'&&distanceApi&&trialStud&&initialStud&&distanceApi.parseRange(trialStud.distance)&&distanceApi.parseRange(initialStud.distance)?
      distanceApi.compare(distanceApi.assess(race,trialStud),distanceApi.assess(race,initialStud)):0;
    const quality=auto35CompareQuality(a.quality,b.quality);
    const evidence=auto37Compare(a.evidence,b.evidence);
    const theoryOrder=mode==='mild'?opt66TheoryRank(b.candidate)-opt66TheoryRank(a.candidate):0;
    const additionalBirthOrder=mode==='mild'?(a.candidate.additionalBirths||0)-(b.candidate.additionalBirths||0):0;
    // The ONLY factor-generation tie break is a DDS fourth/fifth swap
    // between otherwise identical three Deep variants. Both full nine-stage
    // routes must already have passed validation, theory and birth-count
    // ranking. This is an unpublished research preference, not SP/ST maths.
    const pair74=mode==='mild'&&trial.routeType==='dds'&&initial.routeType==='dds'&&
     trial.anchor.base===initial.anchor.base&&
     window.DabimasMildAnchor74?.compareSwap(trial.draft.routeDraft.slots,initial.draft.routeDraft.slots,
      id=>routeSnapshotMember(id,trial.draft),goal);
    const finishOrder=mode==='mild'&&trial.routeType==='dds'&&initial.routeType==='dds'?
     (window.DabimasMildFinish610?.compare(a.candidate,b.candidate,goal)||0):0;
    // v7.8: for DDS vs DDS, compare objective pedigree completeness first,
    // then documented independent-cross evidence BEFORE generic same-name hits.
    // Fourth/fifth factor placement is only a final research-hypothesis tie-break.
    const rank78=mode==='mild'&&trial.routeType==='dds'&&initial.routeType==='dds'?
      window.DabimasMildRank78:null;
    if(rank78){
     const r=rank78.compare(a,b,{goal,finish:window.DabimasMildFinish610,
      qualityCompare:auto35CompareQuality,evidenceCompare:auto37Compare,fallback:opt10Sort});
     if(r<0||(r===0&&(distanceOrder<0||(distanceOrder===0&&pair74!=null&&pair74<0))))initial=trial;
     continue;
    }
    const researchOrder=quality||evidence||finishOrder||opt10Sort(a.candidate,b.candidate);
    if(theoryOrder<0||(theoryOrder===0&&(additionalBirthOrder<0||(additionalBirthOrder===0&&(distanceOrder<0||(distanceOrder===0&&researchOrder<0))))))initial=trial;
   }
  }
  // v8.7: Compare all *validated* DDS finalists across anchor sets and layouts.
  // Earlier versions approved one extra birth against the best direct horse
  // within EACH layout; a weaker local baseline could thus be misleading.
  // This audit is scoped to one click, does not persist a global cache and
  // cannot turn an incomplete or unknown theory into an eligible candidate.
  let mildGlobal87=null;
  if(mode==='mild'&&window.DabimasMildGlobal87&&window.DabimasMildRank78){
   mildGlobal87=window.DabimasMildGlobal87.select(viableAnchorTrials,{
    ranker:window.DabimasMildRank78,finish:window.DabimasMildFinish610,goal,race,
    qualityCompare:auto35CompareQuality,evidenceCompare:auto37Compare,fallback:opt10Sort});
   const chosen=mildGlobal87.winner;
   if(chosen){
    const grade=opt66TheoryRank(chosen.rank.candidate),prev=opt66TheoryRank(initial?.ranked?.[0]?.candidate);
    const oldBirths=Number(initial?.ranked?.[0]?.candidate?.additionalBirths)||0;
    const newBirths=Number(chosen.rank.candidate.additionalBirths)||0;
    // Preserve an explicitly superior legacy theory or stronger 9-step
    // evidence. Within DDS, always use the global cross-anchor comparator.
    const globalAgainstLegacy=initial?.ranked?.[0]?window.DabimasMildRank78.compare(
     chosen.rank,initial.ranked[0],{goal,finish:window.DabimasMildFinish610,
      qualityCompare:auto35CompareQuality,evidenceCompare:auto37Compare,fallback:opt10Sort}):-1;
    const maySelect=initial?.routeType==='dds'||!initial||grade>prev||
      (grade===prev&&newBirths<=oldBirths&&globalAgainstLegacy<0);
    if(maySelect){
     initial=chosen.trial;
     initial.ranked=[chosen.rank,...initial.ranked.filter(x=>x!==chosen.originalRank)];
    }
   }
  }
  // v131: freeze the same FULL-31, ownership-checked DDS cohort once.
  // No new matings and no hypothetical-owned mares or sires enter this step.
  const mildFinal31V131=mode==='mild'&&window.DabimasMildFinal31V131?.study?.(
   viableAnchorTrials,{ranker:window.DabimasMildRank78,owned:state.owned,maxPerRoute:3})||null;
  // v132: read-only, strict within-coverage step-comparison evidence.
  const mildStepEvidence132=mode==='mild'&&window.DabimasMildStepEvidence132?.study?.(
   viableAnchorTrials,{full31:window.DabimasMildFinal31V131,
    ranker:window.DabimasMildRank78,owned:state.owned,maxExamples:2})||null;
  // v133: read-only diagnosis of why the strict v132 comparator was unavailable.
  const mildDiagnostics133=mode==='mild'&&window.DabimasMildDiagnostics133?.study?.(
   viableAnchorTrials,{v132:window.DabimasMildStepEvidence132,full31:window.DabimasMildFinal31V131,
    ranker:window.DabimasMildRank78,owned:state.owned,maxExamples:2})||null;
  // v134: review unknown-factor mismatches using only slots annotated in BOTH horses.
  const mildCommonEvidence134=mode==='mild'&&window.DabimasMildCommonEvidence134?.study?.(
   viableAnchorTrials,{v132:window.DabimasMildStepEvidence132,
    full31:window.DabimasMildFinal31V131,ranker:window.DabimasMildRank78,
    owned:state.owned,maxExamples:3})||null;
  if(!initial){const audits89=layoutAudit74.map(r=>r.coverage89).filter(Boolean);
   const inspected89=audits89.reduce((sum,r)=>sum+(r.inspected||0),0),outside89=audits89.reduce((sum,r)=>sum+(r.outsideShortlist||0)+(r.notReviewed||0),0);
   out.innerHTML=`<div class="notice warn">${esc(selectionInfo.family||'自動選択')}の${anchorTried}組、配置${placementSearches}通りを調べましたが、選択ルートの9工程を最後まで満たす候補を確定できませんでした（工程検査約${candidateAudit.reduce((s,x)=>s+x.foundationTrials,0)}回）。${audits89.length?`DDS詳細検査${inspected89}案、検査枠外${outside89}案（配置別集計、同一案の重複を含みます）。`:''}<b>この結果は配合不可能を意味しません。</b>高速限定探索をOFFにするか、祖先配置を「旧／新の両方を比較」に切り替えてください。名牝判定・CSVの祖先データ不足、途中の近親交配回避なども候補数に影響します。保存データは変更していません。</div>`;return;}
  // v6.8a: For the Deep mild design, confirmed theory is mandatory for a
  // successful automatic plan. Other legacy routes may be examined, but an
  // UNKNOWN closing mating may not be silently saved as if completed.
  if(mode==='mild'&&
     opt66TheoryRank(initial.ranked[0]?.candidate)<2){
   out.innerHTML='<div class="notice warn"><b>締め肌の完璧・超完璧が確認できる候補は今回の探索範囲で見つかりませんでした。</b> 未確認候補や不成立候補を完成プランとして保存しません。親系統CSVを再読み込みし、「高速限定探索」をOFFにして再探索できます。この結果は配合不可能の証明ではありません。既存の保存データは変更していません。</div>';
   return;
  }
  selected=initial.anchor;
  const {draft,researched,ranked}=initial;
  draft.title=`${selected.base}・${mode==='hard'?'本気型':'マイルド型'} 自動設計 ${race}`;
  // Save the actual tested swap result, including unqualified alternatives.
  // The saved report is a reading aid, not a game result or a predicted value.
  if(mode==='mild'&&isMaternalDDS67(draft)&&window.DabimasMildAnchor74){
   const ap=window.DabimasMildAnchor74;
   const sameSet=x=>x.base===selected.base&&x.memberIds.length===selected.set.length&&
    x.memberIds.every(id=>selected.set.some(r=>key(r.id)===key(id)));
   draft.mild74=ap.report(draft.routeDraft.slots,layoutAudit74.filter(sameSet),
    id=>routeSnapshotMember(id,draft),goal);
  }
  if(fast)draft.fastSearch59={enabled:true,shortlistMares:isMaternalDDS67(draft)?null:12,shortlistXSires:isMaternalDDS67(draft)?null:8,version:69,complete:false,parentSystemBias:'親系統記録を照合・未確認保持・必須至高祖先は除外せず'};
  let base=ranked[0]?.candidate;
  if(!base){out.innerHTML=`<div class="notice warn">9工程に必要な繁殖牝馬の組み合わせを確定できませんでした。${esc(researched.message||'公開データの血統・因子を確認してください。')}（試算 ${researched.tests}通り）</div>`;return;}
  // v5.5: Also consider bounded, mutually beneficial TWO-slot replacements.
  // v5.3 MILD ONLY: after selecting a complete foundation, compare one-slot
  // substitutions for all ranked meihin mares and all owned X stallions.
  // This runs before any saved plan or provisional offspring are created.
  let mild53=null,mild55=null,mild57=null;
  // v5.0 real-horse reuse takes priority over swapping candidates. Until the
  // local optimizer models reuse cost, do not risk losing an already reusable
  // horse just to improve a research score. (No real records: full polish.)
  // v5.5: A completely unrelated recorded horse must not freeze mild
  // optimization. Protect a REAL, exactly reusable early-stage sire only.
  const mild55Api=window.DabimasMildPairs55;
  let mild55ReusableRoots=0;
  if(mode==='mild'&&!isMaternal66(draft)&&mild55Api&&state.homebreds.some(h=>h.mode==='real')){
   const roots=[['g3',1],['g4',3],['g5',5]].map(([slot,n])=>{
    const sireId=draft.routeDraft?.slots?.[slot],mareId=base.choices[n];
    const sire=routeSnapshotMember(sireId,draft),mare=map.get(key(mareId));
    if(!sire||!mare)return {ready:false};
    return {step:n,ready:true,sireId,mareId,lineage:sire.lineage||'',ped:getFoalPedigree(sire,mare)};
   });
   mild55ReusableRoots=mild55Api.rootReuseCount({records:state.homebreds,roots,reuseApi:window.DabimasCoreReuse76||window.DabimasReuse50});
  }
  const mild53ReusePriority=mode==='mild'&&mild55ReusableRoots>0;
  if(mode==='mild'&&!isMaternal66(draft)){
   await yieldToBrowser();
   const api=window.DabimasMildPolish53;
   if(api&&!mild53ReusePriority){
    const mares=mareRows().filter(r=>opt10Self(r)&&mareRank12(r).value==='名牝');
    const sires=opt10XPool(draft).all;
    const evaluate=(choices,xId)=>opt10Trial(draft,choices,xId);
    const polished=await api.optimizeAsync({initial:base,mares:fast?mares.slice(0,12):mares,sires:fast?sires.slice(0,12):sires,evaluate,goal,budget:fast?90:900,
     yieldEvery:fast?6:8,yieldControl:yieldToBrowser,onProgress:(done,total)=>{out.innerHTML=`<p class="notice">名牝・補助種牡馬の改善探索中：${done}/${total}候補を比較（保存データは変更していません）。</p>`;}});
    if(polished?.winner?.matches===3){base=polished.winner;mild53=polished.audit;}
    if(mild55Api){
     const paired=await mild55Api.optimizeAsync({initial:base,mares,sires,evaluate,compare:api.compare,
      goal,budget:fast?50:420,perSlot:fast?4:10,yieldEvery:fast?6:8,yieldControl:yieldToBrowser,
      onProgress:(done,total)=>{out.innerHTML=`<p class="notice">2枠同時改善の探索中：${done}/${total}候補を比較（保存データは変更していません）。</p>`;}});
     if(paired?.winner?.matches===3){base=paired.winner;mild55=paired.audit;}
    }
   }
  }
  // v5.7: continue with the already-validated 9-step route; only compare
  // swaps that keep all 31 ancestor slots and three Shiko anchor positions.
  // A partially populated parent-line registry must not turn UNKNOWN into YES.
  if(mode==='mild')await yieldToBrowser();
  if(mode==='mild'&&!isMaternal66(draft)&&!mild53ReusePriority&&window.DabimasMildMare57&&window.DabimasParentTheory56){
   const api=window.DabimasMildMare57;
   const result=await api.optimizeAsync({initial:base,
    mares:mareRows().filter(r=>opt10Self(r)&&mareRank12(r).value==='名牝'),
    sires:opt10XPool(draft).all,evaluate:(choices,xId)=>opt10Trial(draft,choices,xId),
    goal,budget:fast?70:360,theory:currentParentTheory68(),
    compareResearch:window.DabimasMildPolish53?.compare||opt10Sort,
    yieldEvery:fast?6:8,yieldControl:yieldToBrowser,onProgress:(done,total)=>{out.innerHTML=`<p class="notice">締め肌の超完璧・完璧を探索中：${done}/${total}候補を比較（成立未確認は区別します）。</p>`;}});
   if(result?.winner?.matches===3){base=result.winner;mild57=result.audit;}
  }
  if(mode==='mild')draft.mildDiversity60={schema:60,...(base.diversity60||{}),selection:'同じ研究スコアの場合のみ、必須至高枠以外の判明Ro重複を抑制。親系統未確認は非Ro扱いしない。',gameVerified:false};
  if(mode==='mild'&&
     opt66TheoryRank(base)<2){
   out.innerHTML='<div class="notice warn">締め肌の見事・面白を両方満たす証拠が不足しています。未確認候補は完成プランとして保存せず、検索条件・CSVを見直してください。既存データは変更していません。</div>';
   return;
  }
  if(mode==='mild'&&mildFinal31V131)draft.mild131=mildFinal31V131;
  if(mode==='mild'&&mildStepEvidence132)draft.mild132=mildStepEvidence132;
  if(mode==='mild'&&mildDiagnostics133)draft.mild133=mildDiagnostics133;
  if(mode==='mild'&&mildCommonEvidence134)draft.mild134=mildCommonEvidence134;
  auto21SetResearch(draft,base);
  if(mode==='mild'&&base.variant96)draft.mild96={...base.variant96};
  if(mode==='mild'&&isMaternalDDS67(draft)&&window.DabimasMildRank78){
   draft.mild78=window.DabimasMildRank78.snapshot(base,goal,window.DabimasMildFinish610);
   if(window.DabimasMildNitro107?.inspect)draft.mildNitro107=window.DabimasMildNitro107.inspect(base,goal);
   if(window.DabimasMildFinish610?.parentEvidence)draft.mildParents160=window.DabimasMildFinish610.parentEvidence(base,goal);
   const choice=ranked[0];
   if(mildGlobal87?.stats?.shortlist127)draft.mild127={...mildGlobal87.stats.shortlist127};
   if(mildGlobal87?.stats)draft.mild87={...mildGlobal87.stats,
    selectedFromGlobal:!!mildGlobal87.winner&&mildGlobal87.winner.trial===initial,
    selectedSire:base.xId||'',gameVerified:false};
   draft.mild111={version:111,gameVerified:false,comparison:choice?.twoExtra111||null,additionalBirths:base.additionalBirths||0};
   draft.mild85={version:85,goal,additionalBirths:base.additionalBirths||0,
    preparedSire:!!base.xPrep,comparison:choice?.oneExtra85||null,
    prepTheory:base.prepSireTheory||null,gameVerified:false,
    caveat:'記録済みの因子・独立クロスに基づく限定比較。最終馬の本人因子・実SP/STは未測定。'};
  }
  // v7.9: only counters, never a claim of measured SP/ST or guaranteed speed.
  if(mode==='mild'&&isMaternalDDS67(draft))draft.mild79={version:79,
   cachedInverseSearches:inverseStats79.hits,uniqueInverseSearches:inverseStats79.misses,
   scope:fast?'限定探索':'広域探索',gameVerified:false};
  // v5.8: Optional SINGLE maternal preparation at stage 6. Run only
  // when there are no protected reusable real-horse roots. A confirmed
  // perfect/super-perfect improvement must outweigh the extra birth.
  let mild58=null,mild58Trial=null;
  if(mode==='mild')await yieldToBrowser();
  if(mode==='mild'&&!isMaternal66(draft)&&!mild53ReusePriority&&window.DabimasMildGraft58&&window.DabimasParentTheory56){
   const baseline58=hard23Trial(draft,{},goal);
   if(!baseline58.error){
    const api58=window.DabimasMildGraft58;
    const pool58=maleRows().filter(r=>isOwned(r)&&r.ancestry?.length&&r.factors?.length>=2);
    // Bounded deterministic pool, includes all three-factor choices before two-factor.
    pool58.sort((a,b)=>(b.factors.length-a.factors.length)||a.id.localeCompare(b.id,'ja'));
    const checked58=await api58.optimizeAsync({baseline:baseline58,theory:currentParentTheory68(),
     sires:pool58,evaluate:id=>hard23Trial(draft,{6:[id]},goal),budget:fast?30:180,maxStages:10,
     yieldEvery:fast?6:8,yieldControl:yieldToBrowser,onProgress:(done,total)=>{out.innerHTML=`<p class="notice">母系1代仕込みを探索中：${done}/${total}候補を比較（工程追加は改善が確認できた場合のみ）。</p>`;}});
    if(checked58?.audit){mild58=checked58.audit;if(checked58.improved)mild58Trial=checked58.winner;}
   }
  }
  if(mild58)draft.mild58=mild58;
  if(mode==='mild'&&window.DabimasDistance54){
   const g3=draft.routeDraft?.slots?.[isMaternal66(draft)?'g4':'g3']||'';
   const checked=window.DabimasDistance54.assess(race,map.get(key(g3))||null);
   draft.mildDistance54={version:54,anchorG3:g3,source:'公開マスターの種牡馬「距離」欄',
    race,range:checked.range,rangeStatus:checked.status,preferredCandidateCount:checked.preferredCandidateCount,
    rankingRole:isMaternal66(draft)?'reference-only':'paternal-proxy',
    inheritedAlongPaternalLine:'研究上の仮定（最終締め種でゲーム内未確認）',
    preferredRaceConfirmed:false,gameVerified:false};
  }
  if(mild53)draft.mild53=mild53;
  if(mild55)draft.mild55=mild55;
  if(mild57)draft.mild57=mild57;
  let hardCompared=0,hardTrial=null;
  let saved=null,pedigree=base.full,parents={sire:base.finalSire,mare:base.finalMare,limited:false};
  if(mode==='hard'){
   // v4.7: Keep finalists from DIFFERENT center-trio choices where possible.
   // v4.6 only deep-searched foundations of the single best shallow trio,
   // silently discarding a potentially stronger deep route for other trios.
   const rankedFoundations=window.DabimasGlobalShortlist49?.select(viableAnchorTrials,12,(a,b)=>
    auto35CompareQuality(a.quality,b.quality)||auto37Compare(a.evidence,b.evidence)||opt10Sort(a.candidate,b.candidate))||[];
   // v174: reserve representation for each available route. Comparing only
   // four highest-ranking old-foundation proposals can exclude DDS or DSS.
   const shortlist=[];
   for(const route of ['dds','maternal','paternal']){
    const first=window.DabimasGlobalShortlist49?.select(
     viableAnchorTrials.filter(x=>x.routeType===route),1,(a,b)=>
     auto35CompareQuality(a.quality,b.quality)||auto37Compare(a.evidence,b.evidence)||opt10Sort(a.candidate,b.candidate))?.[0];
    if(first&&!shortlist.some(x=>x.trial===first.trial))shortlist.push(first);
   }
   for(const item of rankedFoundations)if(shortlist.length<6&&!shortlist.some(x=>x.trial===item.trial))shortlist.push(item);
   let chosen=null,search=null,chosenDraft=null,chosenQuality=null,chosenEvidence=null,chosenValidation=null,compared=0,chosenAnchor=null,chosenTrial=null;
   for(const item of shortlist){
    const foundation=item.rank.candidate;
    const variant=JSON.parse(JSON.stringify(item.trial.draft));
    variant.title=`${item.trial.anchor.base}・本気型 自動設計 ${race}`;
    auto21SetResearch(variant,foundation);
    const found=hard174Search(variant,goal,1800);
    if(found.error)continue;
    compared++;
    const trialQuality=auto35Quality(found.best.final,variant);
    const trialEvidence=auto37Evidence(found.best.final,variant);
    const trialValidation=auto38Validation(found.best.final,variant);
    const hardOrder=chosen?window.DabimasHardQuality173.compare(found.best.quality173,chosen.quality173):-1;
    if(!chosen||hardOrder<0){
     chosen=found.best;search=found;chosenDraft=found.draft;chosenQuality=trialQuality;chosenEvidence=trialEvidence;chosenValidation=trialValidation;
     chosenAnchor=item.trial.anchor;chosenTrial=item.trial;
    }
   }
   if(!chosen){out.innerHTML='<div class="notice warn">9工程の完全な血統を再現できませんでした。データの祖先枠を確認してください。</div>';return;}
   selected=chosenAnchor;hardCompared=compared;hardTrial=chosenTrial;
   const result=hard174SafeSave(chosenDraft,chosen,goal,search);
   if(result.error){out.innerHTML=`<div class="notice warn">保存できませんでした：${esc(result.error)}</div>`;return;}
   saved=getPlan(result.id);pedigree=chosen.final;
   parents={sire:chosen.finalSire,mare:chosen.finalMare,limited:search.pruned,stages:chosen.stages,
    searchNote:`v4.9異因名・配置横断探索：異因名セット${new Set(shortlist.map(x=>x.trial.anchor.set.map(r=>r.id).join("|"))).size}組から名牝/X基礎構成${compared}案、2因子を含む追加クロス候補ペア${search.eligiblePairs}組から${search.shortlist}組を優先。${search.tested}通り試算。v174父母枝の多世代探索・最終31枠の研究評価（能力値ではない）。DDS・DSS・旧配置のルート別に有限探索。5代を超える仕込みは加点しません。`};
    }else{
   // Build all nine offspring in memory first. A missing parent must not
   // leave an attractive-looking partial production plan in persistent data.
   if(mild58Trial){
    // v94: The 10-step branch must also pass the post-assembly release gate
    // BEFORE any localStorage commit. Stage in memory and roll back on error.
    mildRollback={plans:state.plans.slice(),homebreds:state.homebreds.slice()};
    stagingAuto21=true;
    let created;
    try{created=hard23Save(draft,mild58Trial,goal,{tested:mild58.tested},{mode:'mild'});}
    finally{stagingAuto21=false;}
    if(created.error){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;
     out.innerHTML=`<div class="notice warn">母系1代仕込みの保存前検査に失敗：${esc(created.error)}</div>`;return;}
    saved=getPlan(created.id);pedigree=mild58Trial.final;
    parents={sire:mild58Trial.finalSire,mare:mild58Trial.finalMare,stages:10,limited:mild58.limited,
     searchNote:'v5.8：工程6の名牝に1代仕込み。工程8の超完璧・完璧が確認でき、研究指数も下がらない候補のみ選択。ゲーム内成立・産駒能力は未確認。'};
   }else{
   const oldPlans=state.plans.slice(),oldHomebreds=state.homebreds.slice();
   mildRollback={plans:oldPlans,homebreds:oldHomebreds};
   const problems=[];
   let reusedCount=0,preparedSireReused=null,preparedMareReused=null;
   draft.note=`【${isMaternalDDS67(draft)?'v6.9 DDS8枠逆算ルート':isMaternal66(draft)?'v6.6 母側3代目ルート':'v5.9マイルド型'}${fast?'・高速限定探索':''}】${isMaternalDDS67(draft)?'取得済み種牡馬の8枠→必要時1代の種牡馬→基礎名牝を逆算。超完璧優先、追加仕込み最小化。':isMaternal66(draft)?'公開名牝7頭を母側3代目＋父側4・5代目の9工程で探索。補助種牡馬Xなし。締め肌は工程2。':'名牝6頭・補助種牡馬Xを研究用評価で自動選択。'}${race}／${goal}。${mild55?`2枠同時差し替え${mild55.checked}候補を追加照合。`:''}${mild53?`同一9工程の差し替え${mild53.searched}候補を追加比較（X: ${mild53.initialX} → ${mild53.chosenX}）。`:mild53ReusePriority?`一致する実馬${mild55ReusableRoots}工程を保護するため追加探索を省略。`:''}目標距離照合：${draft.mildDistance54?.rangeStatus||'未確認'}。至高の一次条件を満たす候補（ゲーム内未確認）。SP/ST能力は未確認。`;
   let mild84Acceptance=null;
   stagingAuto21=true;
   try{
    state.plans.unshift(draft);
    if(isMaternalDDS67(draft)&&base.xPrep){
     const prepResult=mild67StagePreparation(draft,base.xPrep,'male');
     if(prepResult.error)problems.push('締め肌父の準備：'+prepResult.error);
     else {chain09Data(draft).xId=prepResult.horse.id;draft.routeDraft.xSire=prepResult.horse.id;
      if(prepResult.reused)preparedSireReused=prepResult.reuseAudit;}
    }
    if(isMaternalDDS67(draft)&&base.marePrep&&!problems.length){
     const prepResult=mild67StagePreparation(draft,base.marePrep,'female');
     if(prepResult.error)problems.push('至高3代目基礎牝の準備：'+prepResult.error);
     else {chain09Data(draft).mares[1]=prepResult.horse.id;
      if(prepResult.reused)preparedMareReused=prepResult.reuseAudit;}
    }
    for(let n=1;n<=9&&!problems.length;n++){
     const reuse=mild50ReuseStep(draft,n);
     if(reuse.error){problems.push(`工程${n}：${reuse.error}`);break;}
     if(reuse.reused){reusedCount++;continue;}
     const result=makeChain09Foal(draft,n);
     if(result.error){problems.push(`工程${n}：${result.error}`);break;}
    }
    if(!problems.length){
     const finalPair=chain09Parents(draft,9);
     const routeAudit=window.DabimasFlowGuard41?.verify?.(draft,state.homebreds,window.DabimasCoreReuse76||window.DabimasReuse50);
     if(!routeAudit||routeAudit.route!==(draft.routeDraft?.layout||'paternal-g3')){
      problems.push('工程検査の旧版キャッシュまたは祖先配置の不一致：v6.7への更新状態を確認してください');
     }
     const inspection=!problems.length?window.DabimasMildGate51?.inspect(draft,finalPair?.ped,state.homebreds,{
      flowGuard:window.DabimasFlowGuard41,
      reuseApi:window.DabimasCoreReuse76||window.DabimasReuse50,
      validation:window.DabimasResearchValidation38,
      lineage:window.DabimasMildLineage52,
      stageResolver:n=>chain09Parents(draft,n)
     }):null;
     if(!problems.length&&!inspection?.ok)problems.push(...(inspection?.errors||['マイルド型の最終検査モジュールが利用できません']));
     if(inspection?.ok)mild84Acceptance={version:84,
      status:'祖先31枠・登録異因名・親子血統の独立検査通過（ゲーム内未確認）',
      checkedPositions:inspection.checkedPositions,
      checkedStages:inspection.checkedStages,
      checkedLineageStages:inspection.checkedLineageStages,
      anchorFactorKinds:inspection.anchorFactorKinds,
      distinctVariants:inspection.distinctVariants,
      fullSiblingChecked:false,gameVerified:false};
    }
   }catch(error){problems.push(error.message||'仮連結処理に失敗');}
   finally{stagingAuto21=false;}
   if(problems.length){
    state.plans=oldPlans;state.homebreds=oldHomebreds;
    out.innerHTML=`<div class="notice warn">マイルド型の9工程を完成できませんでした。部分的なプラン・仮馬は保存せず破棄しました：${esc(problems.slice(0,4).join('／'))}</div>`;
    return;
   }
   // v5.2: Keep the complete provisional plan in memory until all metadata
   // and the external report are ready. Save once, atomically, below.
   saved=draft;
   const finalPair=chain09Parents(draft,9);
   if(finalPair.ready&&finalPair.ped?.known===31){
    pedigree=finalPair.ped;
    parents={sire:finalPair.sire,mare:finalPair.mare,stages:9-reusedCount+(base.xPrep&&!preparedSireReused?1:0)+(base.marePrep&&!preparedMareReused?1:0),limited:false};
   }
   draft.mild50={version:50,reusedCount,productionStages:9-reusedCount+(base.xPrep&&!preparedSireReused?1:0)+(base.marePrep&&!preparedMareReused?1:0),gameVerified:false};
   if(isMaternalDDS67(draft))draft.mild75={version:75,reusedSireId:preparedSireReused?.id||'',reusedMareId:preparedMareReused?.id||'',
     sireEvidence:preparedSireReused||null,mareEvidence:preparedMareReused||null,
     savedBirths:Number(!!preparedSireReused)+Number(!!preparedMareReused),
     checkedRealFactors:!!preparedSireReused?.verifiedPersonalFactors,gameVerified:false};
   if(isMaternal66(draft))draft.mild66={version:isMaternalDDS67(draft)?67:66,layout:draft.routeDraft.layout,anchorPaths:{...anchorPaths66(draft)},closingStep:2,
    evaluation:base.theory66?{perfect:base.theory66.perfect,superPerfect:base.theory66.superPerfect,blocked:!!base.theory66.blocked}:null,
    searchCount:researched.tests,limited:!!researched.limited,gameVerified:false};
   if(isMaternalDDS67(draft)&&base.finish610)draft.mild610={...base.finish610,version:610,gameVerified:false};
   if(isMaternalDDS67(draft)&&base.efficiency71)draft.mild71={...base.efficiency71,gameVerified:false};
   if(isMaternalDDS67(draft))draft.mild67={version:69,method:'中心種牡馬の親系統から見事4＋面白8枠を逆算・原則最小仕込み、独立クロス証拠が増す1代は比較（公開CSV）',selectedSireId:chain09Data(draft).xId,
      extraSireBirths:base.xPrep&&!preparedSireReused?1:0,extraMareBirths:base.marePrep&&!preparedMareReused?1:0,
      prep:base.xPrep&&!preparedSireReused?{fatherId:base.xPrep.fatherId,motherId:base.xPrep.motherId,foalId:chain09Data(draft).xId}:null,
      marePrep:base.marePrep&&!preparedMareReused?{fatherId:base.marePrep.fatherId,motherId:base.marePrep.motherId,foalId:chain09Data(draft).mares[1]}:null,
      inverse69:researched.inverse69||null,centerParentLines:researched.centerParentLines||null,
      scope:researched.scope,tests:researched.tests,limited:!!researched.limited,parentDataObserved:researched.parentEvidence68||0,prunedMatching:researched.prunedMatching68||0,prunedInteresting:researched.prunedInteresting68||0,
      closingTheory:{perfect:base.theory66?.perfect||'未確認',superPerfect:base.theory66?.superPerfect||'未確認',interestingDistinct:base.theory66?.interestingDistinct??null,interestingEight:base.theory66?.interestingEight||'未確認',matching:base.theory66?.matching||'未確認'},gameVerified:false};
    if(isMaternalDDS67(draft)&&finalPair.ready&&finalPair.ped?.known===31){
     const target=mild137FactorReport(draft,finalPair.ped);
     if(target?.available){for(const t of target.targets){if(typeof t.step==='number'&&draft.steps[t.step-1])draft.steps[t.step-1].wantedFactors=t.wanted.join('・');}draft.mild137=target;}
    }
   if(isMaternalDDS67(draft)){
    if(researched.coverage89)draft.mild89={...researched.coverage89,
     centerId:researched.centerParentLines?.anchorId||'',gameVerified:false};
    if(researched.coverage89?.rescue128)draft.mild128={...researched.coverage89.rescue128,gameVerified:false};
    const publicMares=mareRows(),eligibleMares=publicMares.filter(r=>opt10Self(r)&&mareRank12(r).value==='名牝');
    draft.mild88={version:88,publicMares:publicMares.length,eligibleMares:eligibleMares.length,
     unconfirmedMares:publicMares.filter(r=>mareRank12(r).value==='未確認').length,
     inverse:researched.inverse69?{...researched.inverse69}:null,
     source:'2026-11-15 公開マスターとユーザーの格付け／所持登録を対象にした限定探索',
     status:'ゲーム内未確認・最終31枠は既存検査で別途確認',gameVerified:false};
   }
   draft.mildAcceptance51=mild84Acceptance||{version:52,status:"全9工程の親子血統と一次条件検査通過（ゲーム内未確認）",gameVerified:false};
   }
  }
  if(mode==='mild'){
   const ending=chain09Parents(saved,9),closingStep=chain09ClosureStep(saved),closing=chain09Parents(saved,closingStep);
   const gate=window.DabimasMildGate51?.inspect(saved,ending?.ped,state.homebreds,{
    flowGuard:window.DabimasFlowGuard41,reuseApi:window.DabimasCoreReuse76||window.DabimasReuse50,
    validation:window.DabimasResearchValidation38,lineage:window.DabimasMildLineage52,
    stageResolver:n=>chain09Parents(saved,n)});
   const expected=mild58Trial?{perfect:mild58.end?.perfect,superPerfect:mild58.end?.superPerfect,blocked:false}:base.theory66;
   const actual=currentParentTheory68()?.inspect?.(closing?.ped)||null;
   // v102 deployment guard: the historical v101 differential package omitted
   // research-mild-siblings-v95.js. Never interpret a missing auditor as PASS.
   if(typeof window.DabimasMildSiblings95?.inspect!=='function'){
    if(mildRollback){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;}
    out.innerHTML='<div class="notice warn"><b>v102 必須モジュール未読込：</b>research-mild-siblings-v95.js が読み込めません。GitHubのリポジトリ直下にファイルが存在するか確認してください。全兄弟姉妹の検査は省略せず、今回の新規プランは保存しません。</div>';
    return;
   }
   const siblingAudit=window.DabimasMildSiblings95?.inspect?.({plan:saved,pedigree:ending?.ped});
   const check=window.DabimasMildRelease94?.assess({plan:saved,pedigree:ending?.ped,gate,
    closing:{...closing,step:closingStep,theory:actual},expected,
    stages:mild94MatingStages(saved),inventory:state.owned,siblings:siblingAudit});
   if(!check?.ok){
    if(mildRollback){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;}
    out.innerHTML=`<div class="notice warn"><b>v94 最終保存前検査で停止：</b>${esc(check?.errors?.slice(0,5).join('／')||'検査モジュールが利用できません')}。今回のプランと仮馬は取り消し、既存保存データは変更しません。</div>`;
    return;
   }
   saved.mild94=check;
   saved.mild95=siblingAudit;
   saved.mild93=mild93Audit(viableAnchorTrials,initial,base,goal,routeChoice,fast);
  }
  const chosenQuality=auto35Quality(pedigree,saved);
  const evidence37=auto37Evidence(pedigree,saved);
  saved.autoDesign21={createdAt:nowISO(),mode,goal,race,autoAnchor45:{enabled:autoPick||familyPick,selectionMode:selectionInfo.mode,requestedFamily:selectionInfo.family||null,
    anchorCandidatesCompared:anchorTried,qualifiedCandidates:anchorQualified,totalPrimaryCandidates:auto21Candidates.length,
    eligibleInSelection:selectionInfo.available,distinctFamiliesCompared:new Set(candidateAudit.map(x=>x.base)).size,selectedAnchor:selected.base,selectedVariants:selected.set.map(r=>r.id),
    candidateAudit,searchCap:selectionInfo.limit,hardFinalists:mode==='hard'?viableAnchorTrials.length:null,hardDeepCompared:mode==='hard'?hardCompared:null,verifiedGame:false},searchStage:mode==='hard'?`名牝＋v2.4可変${parents.stages}工程（5代血統・探索上限あり）`:`名牝＋${parents.stages||9}工程（${isMaternal66(saved)?isMaternalDDS67(saved)?'母側DDS＋父側4/5代目・名牝6枠': '母側DSS＋父側4/5代目・名牝7枠':'通常3×4×5'}／実馬再利用${saved.mild50?.reusedCount||0}件）`,
   placement49:{availablePerTriple:6,layoutSearches:placementSearches,validLayouts:placementQualified,
    chosenSlots:{...saved.routeDraft.slots},deepFinalists:mode==='hard'?hardCompared:0,
    scope:mode==='mild'?'DDSは各セット最大6配置・その他は有限候補':selectionInfo.pool.length<=3?'各セット最大6配置':'各セット最大2配置',gameVerified:false},mareTests:mode==='hard'?hardTrial.researched.tests:researched.tests,confirmedTheory:false,
   dataQuality35:{structural:chosenQuality.structural,missingNames:chosenQuality.missingNames,
    coverage:chosenQuality.coverage,unavailable:!!chosenQuality.unavailable,verifiedTheory:false},
   researchEvidence37:{anchorObserved:!!evidence37.anchorObserved,anchorFactorKinds:evidence37.anchorFactorKinds??null,
    bothSideNames:evidence37.bothSideNames??null,fullyDocumented:evidence37.fullyDocumented??null,
    unresolvedCrossNames:evidence37.unresolvedCrossNames??null,verifiedTheory:false}};
  saved.externalReview48=external48Snapshot(saved,pedigree,parents.sire,parents.mare);
  if(mode==='mild'&&isMaternalDDS67(saved)&&window.DabimasMildFactorIntegrity152?.audit){
   const evidence=window.DabimasMildFactorIntegrity152.audit(pedigree?.rows);
   if(evidence.available)saved.mild152={...evidence,source:'新規作成時の最終31枠・因子記録（表示時は現在の連結血統から再計算）'};
  }
  // v104: read-only comparison, no extra persisted schema or simulated SP/ST.
  if(mode==='mild'&&window.DabimasMildDistanceAudit104&&!saved.externalReview48){
   console.warn('v104: 距離別根拠監査は血統表未収録のため省略');
  }
  // v97: commit only a plan whose ACTUAL final matings reproduce the saved
  // intended race, goal, 31-slot pedigree and closing-mare family. Save the
  // immutable comparison fingerprint, then re-evaluate live on every open.
  if(mode==='mild'){
   const readiness=mild97LiveReport(saved,false);
   if(!readiness?.ok){
    if(mildRollback){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;}
    out.innerHTML=`<div class="notice warn"><b>v97 生産前の再検証で停止：</b>${esc(readiness?.errors?.slice(0,5).join('／')||'検査モジュールが未読込')}。新規プラン・仮馬は破棄し、既存データは維持しました。</div>`;
    return;
   }
   const stageAudit=mild98LiveReport(saved,false);
   if(!stageAudit?.ok){
    if(mildRollback){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;}
    out.innerHTML=`<div class="notice warn"><b>v98 全工程血統照合で停止：</b>${esc(stageAudit?.errors?.slice(0,5).join('／')||'照合モジュールが未読込')}。新規計画と仮馬を取り消し、既存データは維持しました。</div>`;
    return;
   }
   saved.mild97=readiness;
   saved.mild98=stageAudit;
  }
  const errors=[];
  if(mode==='mild'&&mildRollback&&document.body?.classList?.contains('normal167')){
   const html=auto21Result(saved,pedigree,goal,mode,parents).replace('作成済み｜','設計結果（未保存）｜').replace('研究上の推奨案・自動保存済み。','研究上の推奨案・未保存。').replace('保存プランを開き、工程と採用ラインを編集','この配合で保存・生産開始');
   const stagedPlans=state.plans,stagedHorses=state.homebreds;
   state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;
   const baseline=JSON.stringify(state),masterBaseline=master;
   out.innerHTML=html;
   const btn=out.querySelector('#auto21OpenPlan');
   btn.onclick=()=>{
    if(JSON.stringify(state)!==baseline||master!==masterBaseline){out.innerHTML='<p class="notice warn">設計後にデータが変更されました。再設計してください。</p>';return;}
    state.plans=stagedPlans;state.homebreds=stagedHorses;
    if(!persist()){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;alert('保存に失敗しました。既存データを維持しました。');return;}
    btn.disabled=true;auto21LastPlanId=saved.id;renderSavedPlans();switchTab('library');showPlanEditor(saved.id);
   };
   btn.insertAdjacentHTML('afterend',' <button class="btn grey" type="button" id="p169Discard">破棄</button>');
   out.querySelector('#p169Discard').onclick=()=>{out.innerHTML='<p class="muted">設計結果を破棄しました。保存データは変更していません。</p>';};
   return;
  }
  if(mode==='mild'&&!persist()){
   if(mildRollback){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;}
   out.innerHTML='<div class="notice warn">保存に失敗したため、新規のマイルド配合プランと仮馬を取り消しました。既存の保存データは変更していません。</div>';
   return;
  }
  if(mode!=='mild'&&!persist()){
   out.innerHTML='<div class="notice warn">本気型プランの保存に失敗しました。バックアップと保存容量を確認してください。</div>';
   return;
  }
  if(mode==='mild')mildCommitted=true;
  auto21LastPlanId=saved.id;
  renderSavedPlans();
  out.innerHTML=coverageBanner99+((autoPick||familyPick)?`<div class="notice"><b>v4.9 異因名・祖先配置の比較：</b>${esc(selectionInfo.family||'全馬名')}の一次候補${selectionInfo.available}組から${anchorTried}組・計${placementSearches}配置を名牝6頭・補助Xと合わせて比較し、${esc(selected.base)}（${esc(selected.set.map(r=>r.variant||r.id).join('・'))}）を採用。${mode==='hard'?`本気型は異因名・祖先配置を横断して${hardCompared}案を追加仕込みまで比較。`: ''}成立はゲーム内未確認、全血統の完全網羅探索でもありません。</div>`:'')+auto21Result(saved,pedigree,goal,mode,parents)+(errors.length?`<div class="notice warn">血統仮連結の一部が未完了：${esc(errors.join('、'))}。保存プランを開いて確認してください。</div>`:'');
  out.querySelector('#auto21OpenPlan').onclick=()=>{switchTab('library');showPlanEditor(saved.id);};
 }catch(e){
  // A late exception before the final commit must not leave staged mild records
  // in memory. This is separate from the capacity-failure return path.
  if(mildRollback&&!mildCommitted){state.plans=mildRollback.plans;state.homebreds=mildRollback.homebreds;}
  out.innerHTML=`<div class="notice warn">自動設計中のエラー：${esc(e.message)}。${mildRollback&&!mildCommitted?'マイルド型の仮生成データは破棄しました。':'保存内容を確認してください。'}</div>`;
 }
 finally{run.disabled=false;}
 },25);
}
function lineage106Run(){
 const target=$('lineage106Result'),api=window.DabimasLineageOptions106;
 if(!target||!api)return;
 if(!master.length||!parentRegistry68?.observed){target.textContent='pa親系統付き公開CSVが未取込です。データ管理から読み込んでください。所持登録だけでは判定できません。';return;}
 const owned=maleRows().filter(r=>isOwned(r)),mares=mareRows(),goal=$('auto21Goal')?.value||'speed';
 const report=api.inspect({sires:owned,mares,theory:currentParentTheory68(),required:['Ro','Ne','Ns','Sw'],goal,limit:25});
 if(report.error){target.textContent=report.error;return;}
 const s=report.stats;
 const row=r=>`<tr><td>${esc(r.route)}</td><td>${esc(r.fatherId)}</td><td>${esc(r.motherId||'—')}</td><td>${esc(r.sp)} / ${esc(r.st)}</td><td>${esc(r.interestingKnownDistinct)}/4${r.interestingMissing?'（欠'+esc(r.interestingMissing)+'）':''}</td></tr>`;
 target.innerHTML=`<p><b>一致 ${s.totalMatches}案</b>（直接 ${s.directMatches}／自家製1代 ${s.preparedMatches}）。所持登録 ${s.ownedTotal}頭、祖先15枠あり ${s.ownedWithPedigree}頭、公開牝馬 ${s.maresWithPedigree}頭。</p><p>検査：直接 ${s.directInspected}頭・1代仕込み ${s.preparedInspected}組。親系統不足：直接 ${s.unknownDirect}頭・仕込み ${s.unknownPrepared}組。見事系統の種類不一致：直接 ${s.notMatchingDirect}頭・仕込み ${s.notMatchingPrepared}組。</p><p class="muted">速・走・短 / 長・底・中 は父母の本人因子の参考本数（子の因子継承や能力予測ではありません）。現在の能力方針で参考順に表示、上位${s.showing}案。先に見事4系統だけをチェックしています。</p>${report.rows.length?`<div style="overflow:auto"><table class="detailtbl"><thead><tr><th>ルート</th><th>所持父</th><th>母（仕込み）</th><th>SP/ST参考</th><th>面白の既知</th></tr></thead><tbody>${report.rows.map(row).join('')}</tbody></table></div>`:'<p>現在の公開CSVで4系統一致を確認できた候補はありません（データ不足による未確認候補は除外できません）。</p>'}<p class="muted">${esc(report.note)} 最終産駒のクロス・系統・親子関係・近親条件の検査を省略して成立と表示することはありません。</p>`;
}
// v129: research-only virtual acquisition. No state.owned mutation or persistence.
function virtual129Run(){
 const target=$('virtual129Result'),btn=$('virtual129Run');if(!target||!btn)return;
 const api=window.DabimasVirtualOwnership129,inv=window.DabimasInverseMild69,dist=window.DabimasDistance54;
 if(!api?.compare||!inv?.search||!parentRegistry68?.observed){target.textContent='公開マスターのpa親系統と研究モジュールが必要です。データ管理でCSVを確認してください。';return;}
 const resolved=window.DabimasFamilySearch46?.resolve(auto21Candidates,$('auto21Horse')?.value,24,6);
 const anchorId=resolved?.pool?.[0]?.set?.[0]?.id;
 if(!anchorId){target.textContent='実所持の中心種牡馬を選択してください。';return;}
 const race=$('auto21Race')?.value||'芝2200m',limit=Number($('virtual129Limit')?.value||100);
 const allMares=$('virtual129Mares')?.value==='all';
 const mares=mareRows().filter(r=>opt10Self(r)&&(allMares||mareRank12(r).value==='名牝'));
 btn.disabled=true;target.textContent=`研究用比較中：${race}／追加上限${limit}頭／SP・バランス・STの3方針。所持・保存データは変更しません。`;
 setTimeout(()=>{try{
  const report=api.compare({master,owned:state.owned,anchorId,race,limit,mares,theory:currentParentTheory68(),inverse:inv,distance:dist,factorProfiles:window.DabimasVirtualFactorProfiles130});
  if(!report.ok){target.textContent='比較を実行できません：'+report.error;return;}
  const selected=report.pool;
  const rows=report.rows.map(r=>{
   const top=r.top;const origin=top?.usesVirtual?'仮想追加の父':'実所持の父';
   const route=top?({direct:'準備0',sireOnly:'種側＋1',mareOnly:'肌側＋1',both:'両側＋1'}[top.route]||top.route):'—';
   return `<tr><td>${esc(r.goalName)}</td><td>${r.scope==='actual'?'実所持のみ':'仮想追加込み'}</td><td>${esc(r.sires)}</td><td>${esc(r.ranked)}</td><td>${esc(r.examined)}</td><td>${esc([r.routes.direct,r.routes.sireOnly,r.routes.mareOnly,r.routes.both].join('/'))}</td><td>${esc(route)}</td><td>${top?esc(top.sireId)+' <small>('+esc(origin)+')</small>':'—'}</td></tr>`;
  }).join('');
  const counts=selected.addedDistance;
  const r1=report.rows.filter(r=>r.scope==='actual'),r2=report.rows.filter(r=>r.scope==='virtual');
  const deltas=r1.map((r,i)=>`${r.goalName} ${r2[i].ranked-r.ranked>=0?'+':''}${r2[i].ranked-r.ranked}`).join('／');
  const studied=(report.study?.comparisons||[]);
  const factorRows=studied.flatMap(x=>['speed','balance','stamina'].map(goal=>{
   const r=x.choices[goal],one=r?.[1],two=r?.[2];
   const format=b=>!b?.top?'—':`${esc(b.top.father)}${b.top.foundation?' ＋ '+esc(b.top.foundation):''}（SP資料${esc(b.top.sp)}・ST資料${esc(b.top.st)}）`;
   return `<tr><td>${esc({speed:'SP重視',balance:'バランス',stamina:'ST重視'}[goal])}</td><td>${x.scope==='actual'?'実所持のみ':'仮想追加込み'}</td><td>${esc(x.cohortSize)}</td><td>${format(one)}</td><td>${format(two)}</td></tr>`;
  })).join('');
  const studyHtml=studied.length?`<h4>v130｜同一候補集合で比較する素材種牡馬の因子プロフィール</h4><p>各対象の3方針で抽出した候補を統合してから比較。実所持と仮想追加は別集合です。<b>同じ工程数の中だけ</b>で速・短・走／長・中・底の記録数を確認します。強さ・SP/ST予測ではありません。</p><div style="overflow:auto"><table class="detailtbl"><thead><tr><th>方針</th><th>範囲</th><th>統合サンプル</th><th>追加1工程の参考素材</th><th>追加2工程の参考素材</th></tr></thead><tbody>${factorRows}</tbody></table></div><p class="muted">${esc(report.study.limitations)}</p>`:'';
  target.innerHTML=`<p><b>実所持で血統照合できる父 ${esc(selected.actual)}頭 → 仮想追加後 ${esc(selected.expanded)}頭（追加 ${esc(selected.added)}頭）</b>。基準種牡馬 ${esc(anchorId)}。目標 ${esc(race)}。</p>
  <p>追加馬の登録距離：範囲内 ${esc(counts.covered)}頭／距離不明 ${esc(counts.unknown)}頭／範囲外 ${esc(counts.outside)}頭。登録距離が当てはまることは産駒の適性を保証しません。</p>
  <div style="overflow:auto"><table class="detailtbl"><thead><tr><th>方針</th><th>対象</th><th>父の数</th><th>一次候補総数</th><th>抽出候補</th><th>抽出内：0/種1/肌1/両1</th><th>抽出先頭の構成</th><th>抽出先頭の父（最良順位ではない）</th></tr></thead><tbody>${rows}</tbody></table></div>
  ${studyHtml}
  <p>一次候補増分：${esc(deltas)}。抽出上限は各条件100件。${allMares?'公開全牝馬を対象とした事前探索であり、名牝ランク未確認馬も含みます。':'登録名牝のみを対象とした事前探索です。'}</p>
  <details><summary>今回仮に追加した馬（先頭20頭）</summary><p>${selected.addedIds.slice(0,20).map(esc).join('／')||'追加馬なし'}</p></details>
  <p class="notice warn"><b>研究用・生産不可。</b> ${esc(report.limitations)} 距離の効果をこの一次候補数から直接判定することもできません。実際の所持馬だけが通常の自動設計の対象です。</p>`;
 }catch(e){target.textContent='仮想比較エラー：'+e.message;}finally{btn.disabled=false;}},25);
}
function setupAuto21(){
 const run=$('auto21Run');if(!run)return;
 const race=$('auto21Race');race.innerHTML=AUTO21_RACES.map(([value,label])=>`<option value="${esc(value)}" ${value==='芝1600m'?'selected':''}>${esc(label)}</option>`).join('');
 $('auto21Goal').addEventListener('change',auto21RefreshCandidates);
 run.addEventListener('click',auto21Create);
 $('lineage106Run')?.addEventListener('click',lineage106Run);
 $('mild119BroadRun')?.addEventListener('click',mild119PreflightRun);
 $('virtual129Run')?.addEventListener('click',virtual129Run);
 auto21RefreshCandidates();
}

document.addEventListener('click',e=>{const b=e.target.closest('[data-external-review]');if(!b)return;const p=getPlan(b.dataset.externalReview);if(p)external48Download(p);});

// wiring
$('homeSire').oninput=()=>{homeDraftPair=null;$('homePreviewArea').innerHTML='';};
$('homeMare').oninput=()=>{homeDraftPair=null;$('homePreviewArea').innerHTML='';};
$('homePreview').onclick=previewHomePair;
$('homeSave').onclick=registerHomebred;
$('homeSearch').oninput=renderHomebreds;
$('homePlan').onchange=()=>refreshHomeSteps();
$('homeList').onclick=e=>{const home=e.target.closest('[data-home-id]')||e.target.previousElementSibling;const view=e.target.closest('[data-home-view]'),use=e.target.closest('[data-home-use]'),edit=e.target.closest('[data-home-edit]'),save=e.target.closest('[data-home-commit]'),del=e.target.closest('[data-home-delete]');
if(view){displayHomePedigree(view.dataset.homeView);return;}
if(use){const container=e.target.closest('[data-home-id]');const id=container?.dataset.homeId;if(!id)return;const target=use.dataset.homeUse==='sire'?'homeSire':'homeMare';$(target).value=id;window.scrollTo({top:$('homebreds').offsetTop,behavior:'smooth'});$('homeStatus').textContent=`${id}を${target==='homeSire'?'父':'母'}に設定しました。もう一方の親を選んでください。`;return;}
if(edit){editHomebred(edit.dataset.homeEdit);return;}
if(save){updateHomebred(save.dataset.homeCommit);return;}
if(del){const id=del.dataset.homeDelete,rec=state.homebreds.find(x=>key(x.id)===key(id));if(!rec)return;if(state.homebreds.some(x=>x.fatherId===rec.id||x.motherId===rec.id)){alert('子孫の血統を守るため、別の馬の親になっている自家製馬は削除できません。');return;}if(!confirm(`${rec.name}の記録を削除しますか？（元に戻せません）`))return;state.homebreds=state.homebreds.filter(x=>key(x.id)!==key(id));persist();renderHomebreds();refreshHomePlanDetail();}
};

function setupStandalone171(){
 const root=$('spst171'),api=window.DabimasProduction169;if(!root||!api)return;
 const h={},ranks=['A','B','C','D','E'];
 const opts=(values,value)=>['',...values].map(v=>`<option value="${esc(v)}">${esc(({speed:'スピードタイプ',stamina:'スタミナタイプ',balance:'バランス型',other:'その他'})[v]||v||'未確認')}</option>`).join('');
 const select=(label,k,values,h)=>`<label>${label}<select class="plan-input" name="${k}">${opts(values,h[k])}</select></label>`;
 const input=(label,k,h,type='text')=>`<label>${label}<input class="plan-input" name="${k}" type="${type}" min="0" step="1"></label>`;
 const range=r=>!r?'未判定':r[0]+'～'+(r[1]??'上限不明');
 root.innerHTML=`<div class="card"><h2>スピスタチェック</h2><p class="muted">配合プランに関係なく使えます。入力は保存データに影響しません。</p><form id="spst171Form"><div class="plan-fields">${select('上段A','upperA',['計り知れない素質を感じます','スピードタイプの素晴らしい馬ですね','スタミナタイプの素晴らしい馬ですね','これは凄い素質の馬ですね','その他'],h)}${select('上段B','upperB',['この御方は馬神様の化身かもしれません','常識では測れないような馬ですね','数多くの馬をみてきましたが時代を築くこと間違いないです','海外でも活躍して時代を代表する馬になるかもしれません','将来は海外も視野に入れたほうが良いでしょう','その他'],h)}${select('中段タイプ','type',['speed','stamina','balance','other'],h)}${select('解析SP','spRank',ranks,h)}${select('解析ST','stRank',ranks,h)}${select('メモリ','memory',['1','2','3','4','5','6'],h)}${select('入厩SPランク','spInitialRank',ranks,h)}${select('入厩STランク','stInitialRank',ranks,h)}${select('下段コメント','lower',['スピードでこの馬が','既にG1で勝ち負け','G1現実的','G1にも手が届く（G1距離次第）','G1相手次第','距離次第','スタミナいまひとつ','スピードスタミナいまひとつ','スピードいまひとつ','今の馬のスピード','まあG1','スタ要求','スピ欠け','その他'],h)}${input('SP初期値（実測）','spInitialMeasured',h,'number')}${input('ST初期値（実測）','stInitialMeasured',h,'number')}</div><p class="muted">下段コメントは現時点では計算対象外。推定は研究上の参考範囲です。</p><div class="notice" id="spst171Result" aria-live="polite"></div><button class="btn grey" type="reset">入力をクリア</button></form><p><a href="https://takana666.github.io/DBMS_SPST_checker/" target="_blank" rel="noopener noreferrer">参考：DBMS Speed &amp; Stamina checker</a></p></div>`;
 const f=root.querySelector('form'),out=root.querySelector('#spst171Result');
 function refresh(){const e=api.estimate(Object.fromEntries(new FormData(f)));out.textContent=e.issues.length?'要確認：'+e.issues.join('／'):'推定SP '+range(e.sp)+' ／ ST '+range(e.st)+(e.total?' ／ 合計 '+range(e.total):'')+'｜'+e.rules.join('／');}
 f.oninput=refresh;f.onchange=refresh;f.onreset=()=>setTimeout(refresh,0);f.onsubmit=e=>e.preventDefault();refresh();
}
setupStandalone171();
for(const b of document.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>switchTab(b.dataset.tab));
for(const el of ['search','ownedFilter','factorFilter','sortFilter'])$(el).addEventListener(el==='search'?'input':'change',()=>{visible=40;renderCatalog();});$('more').onclick=()=>{visible+=40;renderCatalog();};
$('horseList').onclick=e=>{const el=e.target.closest('button[data-detail]');if(el)showDetail(el.dataset.detail);};
$('horseList').onchange=e=>{const el=e.target.closest('input[data-owned]');if(!el)return;const k=key(el.dataset.owned);state.owned[k]={...state.owned[k],owned:el.checked,rights:state.owned[k]?.rights||0};persist();renderAll();};
$('closeDialog').onclick=()=>$('horseDialog').close();
if($('goal'))$('goal').onchange=renderCandidates;
$('mareQuery').oninput=()=>{mareLimit=35;renderMares();};
$('mareFilter').onchange=()=>{mareLimit=35;renderMares();};
$('mareRankFilter12').onchange=()=>{mareLimit=35;renderMares();};
$('mareList').onchange=e=>{const sel=e.target.closest('select[data-mare-grade12]');if(!sel)return;const k=key(sel.dataset.mareGrade12);if(sel.value)state.mareGrades[k]=sel.value;else delete state.mareGrades[k];persist();renderMares();};
$('mareMore').onclick=()=>{mareLimit+=35;renderMares();};
$('mareList').onclick=e=>{const fav=e.target.closest('[data-mare-fav]'),detail=e.target.closest('[data-mare-detail]');if(fav){const id=fav.dataset.mareFav,k=key(id);if(state.mareFavorites[k])delete state.mareFavorites[k];else state.mareFavorites[k]=true;persist();renderMares();}else if(detail)mareDetail(detail.dataset.mareDetail);};
$('pedAnalyze').onclick=renderPedigree;$('pedHorse').onkeydown=e=>{if(e.key==='Enter')renderPedigree();};$('pedDeep').onclick=()=>{$('pedHorse').value='ディープインパクト-央獅-';renderPedigree();};$('loadWebMaster').onclick=loadWeb;$('masterCsv').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{await setMaster(await file.text());}catch(err){$('importStatus').textContent='CSV取込エラー: '+err.message;}e.target.value='';};
$('exportInventory').onclick=()=>dl('dabimas_full_backup.json',productionDataBackup());
$('exportPortable113').onclick=()=>{dl('dabimas_portable_all_v113_'+new Date().toISOString().slice(0,10)+'.json',portableSnapshot113());$('portableStatus113').textContent='端末移行用ファイルを保存しました。別PCでは同じ画面の「端末移行JSONを復元」を使用してください。';};
$('importPortable113').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{await restorePortable113(JSON.parse(await file.text()));}catch(err){$('portableStatus113').textContent='復元失敗：'+err.message;alert('復元できませんでした：'+err.message);}e.target.value='';};
$('clearPersonal113').onclick=clearPersonalForTest113;
$('importInventory').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const imported=importJSON(JSON.parse(await file.text()));if(imported)alert('読み込みました。所持・プラン件数をご確認ください。');}catch(err){alert('JSON取込失敗：'+err.message);}e.target.value='';};
$('clearProductionData').onclick=requestProductionReset;
$('saveGenome').onclick=()=>{const vals=['sp0','sp1','sp2','st0','st1','st2'].map(k=>$(k).value.trim());if(vals.some(v=>v===''||!Number.isFinite(Number(v))||Number(v)<0)){alert('SP/STの最小・中央・最大を入力してください。');return;}const a=vals.map(Number);if(a[0]>a[1]||a[1]>a[2]||a[3]>a[4]||a[4]>a[5]){alert('最小 ≦ 中央 ≦ 最大の順序で入力してください。');return;}state.genomes.unshift({name:$('predName').value.trim(),sp0:a[0],sp1:a[1],sp2:a[2],st0:a[3],st1:a[4],st2:a[5],at:new Date().toLocaleDateString('ja-JP')});persist();$('genomeHistory').innerHTML=genomeRows();alert('ゲーム内解析値を保存しました。');};
$('clearGenome').onclick=()=>['sp0','sp1','sp2','st0','st1','st2'].forEach(k=>$(k).value='');
async function init(){buildMap();setupAuto21();renderAll();updateCleanStatus();const loaded=await readMaster();if(loaded){master=loaded;masterAudit86=null;buildMap();rebuildParentRegistry68();renderAll();$('importStatus').textContent=`保存済みの公開マスター ${master.length}IDを復元しました。${parentRegistryNotice68()}`;}if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});}
init();
// v2.9: Always reachable, accessible back-to-top control for long plans.
const backToTop=document.getElementById('backToTop');
if(backToTop){
 const updateTopButton=()=>{const show=window.scrollY>440;backToTop.classList.toggle('visible',show);backToTop.tabIndex=show?0:-1;backToTop.setAttribute('aria-hidden',show?'false':'true');};
 window.addEventListener('scroll',updateTopButton,{passive:true});
 backToTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
 updateTopButton();
}
// v167: display mode only; no writes to breeding data or backup schema.
const display167=$('displayMode167');
if(display167){
 const apply167=research=>{
  document.body.classList.toggle('normal167',!research);
  display167.setAttribute('aria-pressed',String(research));
  display167.textContent=research?'⚙ 通常モードに戻る':'⚙ 研究・開発モード';
  if(!research){$('auto21Mode').value='mild';$('auto21Route').value='maternal-auto';$('auto21Fast').checked=true;}
  normal167HorseOptions();
 };
 apply167(false);
 display167.addEventListener('click',()=>{if($('auto21Run').disabled)return;apply167(document.body.classList.contains('normal167'));});
}
})();