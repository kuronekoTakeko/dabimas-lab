#!/usr/bin/env python3
"""Opt-in real-data integration. Uses isolated memory storage, no writes to input JSON."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json,os,sys
ROOT=Path(__file__).resolve().parents[1]; source=os.getenv('DABIMAS_TEST_JSON')
if not source or not Path(source).is_file(): print('SKIP: DABIMAS_TEST_JSON required');sys.exit(0)
html=(ROOT/'index.html').read_text();scripts=re.findall(r'<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"[^>]*></script>',html);body=re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>','',html)
assert scripts[-1]=='app.js' and 'research-hard-quality-v173.js' in scripts
inj='''window.testHard173=(data,budget)=>{
 state={...state,...data.personal,owned:Object.fromEntries(Object.entries(data.personal.owned).map(([id,v])=>[key(id),v]))};master=data.publicMaster.records;buildMap();rebuildParentRegistry68();
 const initial=JSON.stringify(state),results=[],seen=new Set();let chosen=null;
 for(const old of state.plans.filter(p=>p.autoDesign21?.mode==='hard'&&p.hard23?.baseMares)){
  const draft=JSON.parse(JSON.stringify(old)),ch=chain09Data(draft);ch.mares={...old.hard23.baseMares};ch.outputs={};
  if(old.hard23.xPlan?.sireId){ch.xId=old.hard23.xPlan.sireId;draft.routeDraft.xSire=ch.xId;}
  const family=draft.source.members[0].name;if(seen.has(family)||!map.has(key(ch.xId)))continue;
  const base=hard23Trial(draft,{},'balance');if(base.error){results.push({family,error:base.error});continue;}
  const q=hardQuality173(base,draft,'balance');if(!q?.valid){results.push({family,error:'invalid',anchor:q?.anchor,risk:q?.risk});continue;}
  seen.add(family);const modes=['speed','balance','stamina'].map(goal=>{const e=hardQuality173(hard23Trial(draft,{},goal),draft,goal);return {goal,valid:e?.valid,known:e?.factor?.known,nitro:e?.factor?.stages,priority:window.DabimasHardQuality173.priority(e)};});
  const goal=family==='キングカメハメハ'?'stamina':'speed';draft.goal=goal;
  const start=performance.now(),found=hard23Search(draft,goal,budget);if(found.error){results.push({family,error:found.error});continue;}
  const best=found.best.quality173;results.push({family,modes,goal,ms:Math.round(performance.now()-start),tested:found.tested,valid:found.valid,checked:found.quality173.checked,rejected:found.quality173.rejected,stages:best.births,known:best.factor.known,documentedCross:best.cross.documented,comparison:found.quality173.comparison,validQuality:best.valid,immutable:JSON.stringify(state)===initial});
  if(!chosen||best.births>chosen.found.best.stages)chosen={draft,found,goal};if(seen.size>=2)break;
 }
 let saved=null;if(chosen){const {draft,found,goal}=chosen,t=found.best,id=hard23Save(draft,t,goal,found);if(id.error)saved={error:id.error};else{const p=getPlan(id.id),records=state.homebreds.filter(r=>r.planId===p.id),guard=window.DabimasProductionGuard42.verify(p,records,state.homebreds.filter(r=>r.planId!==p.id));switchTab('library');showPlanEditor(p.id);saved={ok:guard.ok&&chain09Parents(p,9).ped?.known===31&&p.hard23.quality173?.selected?.valid&&records.length===t.stages,records:records.length,view:document.querySelector('#planEditor')?.textContent.includes('v173 STEP1｜本気型・配合品質の研究評価'),legacyPlansUnchanged:data.personal.plans.every(x=>JSON.stringify(x)===JSON.stringify(state.plans.find(y=>y.id===x.id)))};}}
 return {results,saved,owned:Object.values(state.owned).filter(x=>x.owned).length,master:master.length};};'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(body,wait_until='domcontentloaded');page.evaluate('''()=>{const mem=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}})}''')
 for n in scripts:
  code=(ROOT/n).read_text()
  if n=='app.js': at=code.rfind('})();');code=code[:at]+inj+code[at:]
  page.add_script_tag(content=code)
 assert 'v173' in page.title() and page.locator('#appVersion173').is_visible()
 budget=int(os.getenv('DABIMAS_HARD_BUDGET','1800'));out=page.evaluate('([d,b])=>window.testHard173(d,b)',[json.load(open(source)),budget]);print(json.dumps(out,ensure_ascii=False,indent=2),flush=True);print('JS ERRORS',errors,flush=True)
 assert not errors,errors
 usable=[r for r in out['results'] if r.get('validQuality')];assert usable and all(r['immutable'] and 0<r['tested']<=budget and r['valid']>0 and all(m['valid'] for m in r['modes']) for r in usable),out
 assert out['saved'] and out['saved'].get('ok') and out['saved']['view'] and out['saved']['legacyPlansUnchanged'],out
 print('PASS hard STEP1 real data exploration and save');b.close()
