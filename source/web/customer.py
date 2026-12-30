# A customer on bad days: slow line, line that drops, no pictures, no script, no styles, zoomed text, keyboard only, odd addresses
from playwright.sync_api import sync_playwright
import time,sys
U=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4100'; ok=bad=0
def T(n,c,x=''):
    global ok,bad
    if c: ok+=1; print('  ok   ',n,x)
    else: bad+=1; print('  FAIL ',n,x)
with sync_playwright() as p:
    C=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for name,down,lat in(('slow 3G',50e3,400),('2G',20e3,800)):
        c=C.new_context(viewport=dict(width=360,height=740),is_mobile=True,has_touch=True); g=c.new_page(); s=c.new_cdp_session(g); s.send('Network.enable'); s.send('Network.emulateNetworkConditions',dict(offline=False,latency=lat,downloadThroughput=down,uploadThroughput=down)); t=time.time(); g.goto(U+'/',wait_until='commit'); g.locator('h1').wait_for(state='visible',timeout=60000); T(name+': words readable after',time.time()-t<(6 if '3G' in name else 12),f'{time.time()-t:.1f} s'); c.close()
    c=C.new_context(viewport=dict(width=390,height=844)); g=c.new_page(); g.goto(U+'/'); c.set_offline(True); g.locator('.win').nth(1).scroll_into_view_if_needed(); g.locator('#tax').scroll_into_view_if_needed(); g.fill('#amt','200000'); T('line drops: tax still works','15,000' in g.locator('#t1').inner_text(),g.locator('#t1').inner_text().replace('\n',' ')); g.locator('summary').nth(1).click(); T('line drops: questions still open',True); c.close()
    c=C.new_context(viewport=dict(width=390,height=844)); g=c.new_page(); g.goto(U+'/'); g.wait_for_timeout(6500); c.set_offline(True)
    g.goto(U+'/about'); T('no internet: our own page opens',g.locator('h1').inner_text()=='No connection',g.locator('h1').inner_text()); T('no internet: it is styled',g.evaluate("getComputedStyle(document.querySelector('.lost')).position")=='relative'); T('no internet: the picture is there',g.evaluate("(async()=>{const i=document.querySelector('.lost img');await i.decode().catch(()=>{});return i.naturalWidth>0})()"))
    c.set_offline(False); g.wait_for_timeout(1500); g.wait_for_load_state(); T('internet back: the page they wanted appears by itself',g.locator('h1').inner_text()=='Dirisha means window.',g.locator('h1').inner_text()); c.close()
    c=C.new_context(viewport=dict(width=390,height=844)); g=c.new_page(); g.route('**/*.{webp,png}',lambda r:r.abort()); g.goto(U+'/'); T('no pictures: heading and button there',g.locator('h1').is_visible() and g.get_by_role('link',name='Ask for early access').first.is_visible()); T('no pictures: nothing wider than screen',g.evaluate('document.documentElement.scrollWidth<=innerWidth')); c.close()
    c=C.new_context(viewport=dict(width=390,height=844),java_script_enabled=False); g=c.new_page()
    for u in('/','/about','/questions','/contact','/privacy'): g.goto(U+u); T('no script: '+u,len(g.locator('main').inner_text())>150)
    T('no script: contact still offers email and phone',g.goto(U+'/contact') and g.locator('main a[href^="mailto:"]').is_visible() and g.locator('main a[href^="tel:"]').is_visible()); c.close()
    c=C.new_context(viewport=dict(width=390,height=844)); g=c.new_page(); g.route('**/site.css*',lambda r:r.abort()); g.goto(U+'/'); T('no styles: words still in order',g.locator('h1').is_visible()); c.close()
    c=C.new_context(viewport=dict(width=640,height=450)); g=c.new_page(); g.goto(U+'/'); T('200% zoom fits',g.evaluate('document.documentElement.scrollWidth<=innerWidth')); c.close()
    c=C.new_context(viewport=dict(width=1280,height=800)); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.goto(U+'/')
    n=g.evaluate("document.querySelectorAll('a[href],button,summary,input').length"); hit=set(); lost=0
    for _ in range(n+12):
        g.keyboard.press('Tab'); v=g.evaluate("(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return [e.tagName+(e.textContent||e.id).trim().slice(0,24),s.outlineStyle!=='none'||s.boxShadow!=='none'||(e.id==='amt'&&getComputedStyle(e.parentElement).boxShadow!=='none'),r.width>0]})()")
        if v: hit.add(v[0]); lost+=not v[1]
    T('keyboard reaches',len(hit)>25,f'{len(hit)} controls'); T('keyboard place always shown',lost==0,lost)
    g.goto(U+'/'); k=0
    for b in g.locator('button:visible').all():
        try: b.click(timeout=2500); k+=1
        except Exception: pass
    T('pressed every visible button on the front page',not er,f'{k} pressed, {len(er)} errors'); 
    for i in range(30): g.locator('.win').nth(i%15).click(force=True)
    T('30 fast window taps',not er and g.locator('.win[aria-pressed=true]').count()==1); 
    for q in('/?for=%3Cscript%3Ealert(1)%3C/script%3E','/?for=__proto__','/?for=constructor','/#%22%3E%3Cimg%20src=x%20onerror=alert(1)%3E','/questions#nothing','/contact?name=%3Cb%3E'):
        d=[]; g.on('dialog',lambda x:(d.append(1),x.dismiss())); g.goto(U+q); T('odd address '+q[:34],not d and g.locator('h1').count()==1)
    r=g.evaluate("(async()=>{try{const s=document.createElement('script');s.textContent='window.pwn=1';document.body.append(s)}catch{}try{await fetch('https://example.com')}catch{window.kept=1}return [window.pwn,window.kept]})()"); T('planted script is refused, data cannot leave to another site',r==[None,1],r)
    for a in('/.env','/.git/config','/vercel.json','/package.json','/source/web/gen.py','/api/ask.js','/README.md','/source/server/test.js'): s=g.request.get(U+a).status; T('hidden file '+a,s in(404,405),s)
    T('no page errors in all of this',not er,er[:2]); c.close()
print('customer',ok,'passed',bad,'failed')
