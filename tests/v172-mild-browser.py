#!/usr/bin/env python3
"""Isolated mild +1 maternal-graft saver regression; only opt-in old private JSON."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json
import os,sys
R=Path(__file__).resolve().parents[1];PORTABLE=os.environ.get('DABIMAS_TEST_JSON')
if not PORTABLE or not Path(PORTABLE).is_file():
 print('SKIP: DABIMAS_TEST_JSON not supplied (private JSON is never bundled)');sys.exit(0)
html=(R/'index.html').read_text();scripts=re.findall(r'<script\b[^>]*\bsrc="([^"?]+)(?:\?[^\"]*)?"[^>]*></script>',html);body=re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*></script>','',html)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':900});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(body,wait_until='domcontentloaded')
 page.evaluate('''() => {const mem=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}})}''')
 for name in scripts:
  src=(R/name).read_text()
  if name=='app.js':
   at=src.rfind('})();')
   inj='''window.mildCheck172=(d)=>{
    state={...state,...d.personal,owned:Object.fromEntries(Object.entries(d.personal.owned).map(([id,v])=>[key(id),v]))};master=d.publicMaster.records;buildMap();rebuildParentRegistry68();
    const drafts=state.plans.filter(x=>x.autoDesign21?.mode==='mild'&&x.routeDraft?.slots&&x.chain09?.mares&&Object.keys(x.chain09.mares).length===6);
    const sires=maleRows().filter(x=>isOwned(x)&&(x.ancestry||[]).length).slice(0,200);
    const out={drafts:drafts.length,sires:sires.length,baseline:[],tried:0,passing:0,result:null};
    for(const old of drafts.slice(-16).reverse()){
      const draft=JSON.parse(JSON.stringify(old));const ch=chain09Data(draft);ch.outputs={};
      const base=hard23Trial(draft,{},old.goal);
      if(base.error){out.baseline.push(base.error);continue;}
      out.baseline.push('OK');
      for(const sire of sires){
       out.tried++;const t=hard23Trial(draft,{6:[sire.id]},old.goal);
       if(t.error)continue;
       out.passing++;draft.mild58={chosenSireId:sire.id,tested:1,resultStages:10};
       const pre={plan:state.plans.length,home:state.homebreds.length};
       const s=hard23Save(draft,t,old.goal,{tested:1},{mode:'mild'});
       if(s.error){out.result={error:s.error,unchanged:state.plans.length===pre.plan&&state.homebreds.length===pre.home,trial:true};continue;}
       const saved=getPlan(s.id),recs=state.homebreds.filter(x=>x.planId===s.id),guard=window.DabimasProductionGuard42.verify(saved,recs,state.homebreds.filter(x=>x.planId!==s.id));
       const last=chain09Parents(saved,9).ped;
       out.result={ok:!!guard.ok&&recs.length===10&&last?.known===31,records:recs.length,sex:recs.find(x=>x.name.startsWith('v24仕込みR2'))?.sex,guard,known:last?.known,ma:old.title,sire:sire.id};return out;
      }
    }
    return out;
   };'''
   src=src[:at]+inj+src[at:]
  page.add_script_tag(content=src)
 out=page.evaluate('(d)=>window.mildCheck172(d)',json.load(open(PORTABLE)))
 print(json.dumps(out,ensure_ascii=False,indent=2)[:10000]);print('JS ERRORS', errs)
 assert not errs,errs
 assert out['drafts'] > 0 and out['passing'] > 0,out
 assert out['result'] and out['result'].get('ok') and out['result']['records']==10 and out['result']['sex']=='female' and out['result']['known']==31,out
 b.close()
