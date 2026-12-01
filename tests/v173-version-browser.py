from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text(); scripts=re.findall(r'<script\b[^>]*\bsrc="([^"?]+)(?:\?[^\"]*)?"[^>]*></script>',html); body=re.sub(r'<script\b[^>]*\bsrc="[^\"]+"[^>]*></script>','',html)
assert 'dbms-v173-1' in (root/'sw.js').read_text()
assert './research-hard-quality-v173.js' in (root/'sw.js').read_text()
assert 'app.js?v=173' in html
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in [390,1280]:
  page=b.new_page(viewport={'width':w,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(body,wait_until='domcontentloaded');page.evaluate('''()=>{const mem=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}});window.snapshot173=()=>JSON.stringify([...mem]);}''')
  for name in scripts: page.add_script_tag(content=(root/name).read_text())
  before=page.evaluate('snapshot173()')
  for research in [False,True,False]:
   assert page.locator('#displayMode167').get_attribute('aria-pressed')==str(research).lower()
   assert page.title()=='ダビマス配合研究所 v173｜至高・配合探索'
   assert page.locator('#appVersion173').is_visible() and page.locator('#appVersion173').inner_text()=='v173'
   if not research and page.locator('#displayMode167').get_attribute('aria-pressed')=='false' and page.evaluate('window.__versionTestDone')!=True:
    page.evaluate('window.__versionTestDone=true');page.locator('#displayMode167').click()
   elif research: page.locator('#displayMode167').click()
  assert before==page.evaluate('snapshot173()');assert not errors,errors
  print('PASS version header and mode switching',w,flush=True);page.close()
 b.close()
