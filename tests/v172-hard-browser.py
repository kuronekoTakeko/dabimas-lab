#!/usr/bin/env python3
"""Full old real-data hard route in isolated Chromium (NO account or actual data edits).
Regression checks: staged X sire sex, 31 ancestor paths, parent IDs, DAG, rollback."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json,os,sys
ROOT=Path(__file__).resolve().parents[1]
PORTABLE=os.environ.get('DABIMAS_TEST_JSON')
if not PORTABLE or not Path(PORTABLE).is_file():
 print('SKIP: DABIMAS_TEST_JSON not supplied (real data is never bundled)');sys.exit(0)
html=(ROOT/'index.html').read_text()
scripts=re.findall(r'<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"[^>]*></script>',html)
body=re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>','',html)
assert scripts[-1]=='app.js'
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(body,wait_until='domcontentloaded')
 page.evaluate('''() => { const mem=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}}); }''')
 for name in scripts:
  src=(ROOT/name).read_text()
  if name=='app.js':
   at=src.rfind('})();')
   injection='''window.hard172Test=(d)=>{
    state={...state,...d.personal,owned:Object.fromEntries(Object.entries(d.personal.owned).map(([id,v])=>[key(id),v]))};
    master=d.publicMaster.records;buildMap();rebuildParentRegistry68();
    const entries=state.plans.filter(p=>p.hard23?.xPlan?.mareIds?.length);
    const outcomes=[];const original={plans:state.plans.length,home:state.homebreds.length};
    for(const old of entries.slice(0,3)){
     const draft=JSON.parse(JSON.stringify(old));const ch=chain09Data(draft);ch.mares={...old.hard23.baseMares};ch.outputs={};
     const t=hard23Trial(draft,old.hard23.grafts,old.goal,old.hard23.xPlan);
     if(t.error){outcomes.push({title:old.title,error:t.error,rejectedWithoutMutation:state.plans.length===original.plans+outcomes.filter(o=>o.ok).length&&state.homebreds.length===original.home+outcomes.filter(o=>o.generated).reduce((v,x)=>v+x.generated,0)});continue;}
     const before={plans:state.plans.length,home:state.homebreds.length};
     const audit=window.DabimasHardAudit172.frontier([t],old.goal);
     const saved=hard23Save(draft,t,old.goal,{tested:1,audit172:audit});
     if(saved.error){outcomes.push({title:old.title,error:saved.error,rejectedWithoutMutation:state.plans.length===before.plans&&state.homebreds.length===before.home});continue;}
     const plan=getPlan(saved.id),records=state.homebreds.filter(x=>x.planId===saved.id);
     const guard=window.DabimasProductionGuard42.verify(plan,records,state.homebreds.filter(x=>x.planId!==saved.id));
     const actual=chain09Parents(plan,9).ped;showPlanEditor(saved.id);
     const ui172=document.querySelector('#planEditor')?.textContent.includes('v172｜本気型の比較候補');
     const stale=records.filter(r=>(r.ancestry||[]).some(x=>/__h23_foal_|通常工程[0-9]の仮馬/.test(x.horse||'')));
     outcomes.push({title:old.title,ok:!!guard.ok&&ui172&&actual?.known===31&&!stale.length&&records.every(r=>r.sex==='female'||r.sex==='male'),
       generated:records.length,prep:plan.hard23.preparations.length,guard,known:actual?.known,stale:stale.length,
       sexX:records.filter(r=>r.name.includes('v24補助X-')).map(r=>r.sex),
       frontier:plan.hard23.audit172?.candidates?.length,ui172,before,after:{plans:state.plans.length,home:state.homebreds.length}});
    }
    return {outcomes,errors:[]};
   };'''
   src=src[:at]+injection+src[at:]
  page.add_script_tag(content=src)
 data=json.load(open(PORTABLE))
 out=page.evaluate('(d)=>window.hard172Test(d)',data)
 print(json.dumps(out,ensure_ascii=False,indent=2)[:14000],flush=True)
 assert not errors,errors
 assert len(out['outcomes'])>=3 and sum(bool(x.get('ok')) for x in out['outcomes'])>=2,out
 assert all(x.get('ok') or x.get('rejectedWithoutMutation') for x in out['outcomes']),out
 assert all(x.get('sexX')==['male'] and x.get('known')==31 and x.get('stale')==0 for x in out['outcomes'] if x.get('ok')),out
 page.close();browser.close()
