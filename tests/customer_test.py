"""Customer test. Drives the real site in a real browser and prints PASS or FAIL for every step.
Needs: pip install playwright && playwright install chromium. Start the site first with: npm start
Run: python3 tests/customer_test.py [address]"""
import os,sys,time
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
R=[];ERR=[]
def ok(name,cond,got=''):
    R.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+name+(f'   -> {got}' if got!='' else ''),flush=True)
A=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=A)
    def ctx(w=1280,h=800,**k):
        c=b.new_context(viewport={'width':w,'height':h},**k); g=c.new_page(); g.set_default_timeout(8000)
        g.on('pageerror',lambda e:ERR.append(str(e))); g.on('console',lambda m:m.type=='error' and 'api/weather' not in (m.location or {}).get('url','') and ERR.append(m.text)); return c,g
    def go(g,h,t=250): g.evaluate(f"location.hash='#{h}'"); g.wait_for_timeout(t)
    tx=lambda g,s:g.locator(s).first.inner_text()
    print('\n== 1. A landlord uses the sample'); c,g=ctx(accept_downloads=True); g.goto(U); g.wait_for_timeout(1500); ok('home opens',tx(g,'h1')=='Know who has paid.',tx(g,'h1')); go(g,'building',400); s0=tx(g,'.big'); ok('collected this month',s0=='KSh 409,500',s0)
    g.click('.tabs [data-t=units]'); g.wait_for_timeout(1500); ok('24 doors and the 3D building',g.locator('.door').count()==24 and g.is_visible('#view #bl canvas')); c0=g.locator('#bl canvas').bounding_box(); g.mouse.click(c0['x']+c0['width']*.5,c0['y']+c0['height']*.6); g.wait_for_timeout(500); ok('tapping the 3D building opens a door',g.locator('.door[aria-pressed=true]').count()==1,tx(g,'#up h2'))
    ids=g.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"); dup={i for i in ids if ids.count(i)>1}; ok('no two things share a name',not dup,dup or '')
    g.click('.door:has-text("A6")'); g.fill('#amt',''); g.click('#pf .btn'); ok('empty payment is stopped','amount' in tx(g,'#toast'),tx(g,'#toast')); d=tx(g,'.door:has-text("A6")'); g.fill('#amt','5,000'); g.click('#pf .btn'); g.wait_for_timeout(300); ok('part payment changes the door','Part paid' in tx(g,'.door:has-text("A6")'),d.replace('\n',' ')+'  =>  '+tx(g,'.door:has-text("A6")').replace('\n',' '))
    g.click('.tabs [data-t=home]'); ok('total goes up by 5,000',tx(g,'.big')=='KSh 414,500',tx(g,'.big')); g.click('[data-todo]>>nth=0') ; ok('tick a task',g.locator('[data-todo]:checked').count()==1); g.fill('#tdi','Paint gate'); g.click('#td .btn'); ok('add a task','Paint gate' in tx(g,'#view'))
    g.click('.tabs [data-t=money]'); ok('payment is in Money','5,000' in tx(g,'#view')); g.locator('#view .rows button').first.click(); g.wait_for_timeout(400); g.click('[data-rem]'); ok('reminder is written and opens in WhatsApp','still due' in tx(g,'.msg') and 'not sent' in tx(g,'#view') and 'wa.me/?text=' in g.get_attribute('.msg a','href'),tx(g,'.msg p')[:90])
    g.fill('#mb',''); g.click('#mf .btn'); ok('blank message is stopped','write a message' in tx(g,'#toast'))
    g.click('.tabs [data-t=units]'); g.click('.door:has-text("A1")'); g.click('[data-out]'); ok('tenant moves out','Empty' in tx(g,'.door:has-text("A1")')); g.click('#toast button'); g.wait_for_timeout(200); ok('undo brings them back','Paid' in tx(g,'.door:has-text("A1")'))
    go(g,'tenant'); g.click('#rf .btn'); ok('empty repair is stopped','broken' in tx(g,'#toast')); g.fill('#rt','Bulb <b>out</b>'); g.click('#rf .btn'); go(g,'building',300); ok('repair reaches the landlord as text','A4: Bulb <b>out</b>' in tx(g,'#view'))
    go(g,'setup'); g.click('#sf .btn'); ok('unnamed building is stopped',g.is_visible('#s-err'),tx(g,'#s-err')); g.fill('#b-name','Jirani Flats'); g.fill('#b-fl','99'); g.click('#sf .btn'); ok('99 floors is stopped','1 to 6' in tx(g,'#s-err'),tx(g,'#s-err')); g.fill('#b-fl','2'); g.click('#sf .btn'); g.fill('#b-no','12'); g.click('#sf .btn.m'); ok('bad paybill is stopped','digits' in tx(g,'#s-err'),tx(g,'#s-err')); g.click('[data-how=Till]'); g.fill('#b-no','512345'); g.click('#sf .btn.m'); g.click('#bk'); ok('back keeps the number',g.input_value('#b-no')=='512345'); g.click('#sf .btn.m'); ok('power and water: all six are off',g.locator('.sup input[type=checkbox]').count()==6 and g.locator('.sup input:checked').count()==0); g.check('#p-kplc'); g.check('#p-tanks'); g.fill('#n-tanks','4'); g.click('#sf .btn.m'); g.click('#sf .btn.m'); g.wait_for_timeout(1200); ok('new building opens with 8 empty doors',g.locator('.door.empty').count()==8,g.locator('.door').count())
    print('\n== 2. Backup and restore')
    g.click('.door:has-text("A1")'); g.fill('#tn','Zawadi <i>N</i>'); g.fill('#tr','14,500'); g.click('#tf .btn'); g.fill('#amt','14500'); g.click('#pf .btn'); g.wait_for_timeout(200); ok('first tenant added and paid','Paid' in tx(g,'.door:has-text("A1")'),tx(g,'.door:has-text("A1")').replace('\n',' '))
    with g.expect_download() as d: g.click('#bkp')
    f=d.value.path(); ok('backup file is saved',os.path.getsize(f)>300,d.value.suggested_filename); data=open(f,'rb').read()
    go(g,'privacy'); g.click('#wipe'); go(g,'building'); g.wait_for_timeout(300); ok('one press does not delete','Jirani' in tx(g,'#view h1')); go(g,'privacy'); g.click('#wipe'); g.click('#wipe'); go(g,'building'); g.wait_for_timeout(300); ok('second press deletes',tx(g,'#view h1')=='Kahawa Court')
    for n,b2 in (('a text file',b'hello'),('wrong shape',b'{"building":"X","units":[]}'),('hostile numbers',data.replace(b'14500',b'"<b>"'))):
        g.set_input_files('#rst-f',[{'name':'x.json','mimeType':'application/json','buffer':b2}]); g.wait_for_timeout(1200); ok(f'restore refuses {n}','not a Halisi Rent backup' in tx(g,'#toast') and tx(g,'#view h1')=='Kahawa Court')
    g.set_input_files('#rst-f',[{'name':'b.json','mimeType':'application/json','buffer':data}]); g.wait_for_timeout(300); ok('restore brings the building back',tx(g,'#view h1')=='Jirani Flats',tx(g,'#toast').replace('\n',' ')); g.click('.tabs [data-t=units]'); ok('with its tenant, as plain text','Zawadi <i>N</i>' in tx(g,'.door:has-text("A1")')); g.reload(); g.wait_for_timeout(700); ok('and it survives a refresh',tx(g,'#view h1')=='Jirani Flats')
    s=g.evaluate("JSON.parse(localStorage['halisi.rent.v1']).site"); ok('what the building has is saved',s['kplc'] and s['tanks']==4 and s['solar']==0,s)
    g.click('.tabs [data-t=units]'); g.fill('#t-tanks','Fundi <b>0700</b>'); g.press('#t-tanks','Tab'); g.fill('#bn','Jirani <i>Two</i>'); g.press('#bn','Tab'); ok('rename the building, as plain text',tx(g,'#view h1')=='Jirani <i>Two</i>',tx(g,'#view h1')); g.reload(); g.wait_for_timeout(600); g.click('.tabs [data-t=units]'); ok('note is kept, as plain text',g.input_value('#t-tanks')=='Fundi <b>0700</b>'); g.fill('#bn',''); g.press('#bn','Tab'); ok('a building cannot lose its name',g.input_value('#bn')=='Jirani <i>Two</i>',tx(g,'#toast'))
    import json
    old=json.loads(data); [old.pop(k,None) for k in ('site','kind')]
    g.set_input_files('#rst-f',[{'name':'old.json','mimeType':'application/json','buffer':json.dumps(old).encode()}]); g.wait_for_timeout(300); s=g.evaluate("import('./js/store.js').then(m=>m.state().site)"); ok('a backup from before this version opens',tx(g,'#view h1')=='Jirani Flats' and s['town']=='nairobi' and s['tanks']==0,s)
    g.evaluate("s=>localStorage.setItem('halisi.rent.v1',s)",json.dumps(old)); g.reload(); g.wait_for_timeout(600); ok('a building saved before this version opens',tx(g,'#view h1')=='Jirani Flats')
    bad=dict(old,site={'town':'<b>','tanks':999,'solar':'x','kplc':'yes','notes':{'tanks':'x'*500}}); g.evaluate("s=>localStorage.setItem('halisi.rent.v1',s)",json.dumps(bad)); g.reload(); g.wait_for_timeout(600); s=g.evaluate("import('./js/store.js').then(m=>m.state().site)"); ok('hostile site data is cleaned',s['town']=='nairobi' and s['tanks']==6 and s['solar']==0 and s['kplc'] is False and len(s['notes']['tanks'])==80)
    go(g,'setup'); g.click('#sf [data-kind=houses]'); g.fill('#b-name','Acacia Homes'); g.fill('#b-homes','90'); g.click('#sf .btn.m'); ok('90 houses is stopped','1 to 40' in tx(g,'#s-err'),tx(g,'#s-err')); g.fill('#b-homes','7'); g.select_option('#b-town','mombasa'); g.click('#sf .btn.m'); g.fill('#b-no','123456'); g.click('#sf .btn.m'); g.check('#p-solar'); g.fill('#n-solar','3'); g.click('#sf .btn.m'); g.click('#sf .btn.m'); g.wait_for_timeout(1000); ok('separate houses open, H1 to H7',g.locator('.door').count()==7 and 'H7' in tx(g,'.door >> nth=6'))
    print('\n== 2b. Weather, sun and menu')
    A=g.evaluate("import('./js/sky.js').then(m=>['2026-12-27T12:30+03:00','2026-06-21T12:30+03:00'].map(t=>m.sun(new Date(t),-1.29,36.82)))"); ok('sun over Nairobi: 68 degrees in the south in December, 65 in the north in June',round(A[0]['altitude'])==68 and 170<A[0]['azimuth']<190 and round(A[1]['altitude'])==65 and (A[1]['azimuth']<10 or A[1]['azimuth']>350),[round(a['altitude'],1) for a in A])
    c2,h=ctx(); h.set_default_timeout(40000); h.route('**/api/weather*',lambda r:r.abort()); h.goto(U); h.wait_for_timeout(2500); ok('weather blocked: right time, no error message','pm' in tx(h,'.now') or 'am' in tx(h,'.now'),tx(h,'.now').replace('\n',' ')); ok('no name, no weather buttons on the front page',h.locator('.sky').count()==0)
    for k in ('row','houses','flats'): h.click(f'[data-kind={k}]'); h.wait_for_timeout(900); ok(f'front page shows {k}',h.locator('#hero-block canvas').count()==1 and h.locator('#hero-block img').count()==0,tx(h,'#tally'))
    h.click('#menuB'); h.wait_for_timeout(800); ok('menu opens; the page behind cannot be used',h.locator('#menu.open').count()==1 and h.evaluate("document.querySelector('main').inert")); h.click('.m-row > a >> nth=0'); h.wait_for_timeout(700); ok('second panel shows photos',h.locator('.m-set:visible .tile').count()==3); h.keyboard.press('Escape'); h.wait_for_timeout(400); ok('Escape closes the second panel first',h.locator('#menu.open').count()==1); h.keyboard.press('Escape'); h.wait_for_timeout(600); ok('then the menu, and returns to the button',h.locator('#menu.open').count()==0 and h.evaluate("document.activeElement.id")=='menuB'); c2.close()
    go(g,'building')
    print('\n== 3. Empty'); go(g,'setup'); g.fill('#b-name','Tupu'); g.click('#sf .btn.m'); g.fill('#b-no','123456'); g.click('#sf .btn.m'); g.click('#skip'); g.click('#sf .btn.m'); g.wait_for_timeout(500); g.click('.tabs [data-t=home]'); ok('empty building: no NaN, no crash','NaN' not in tx(g,'#view') and tx(g,'.big')=='KSh 0',tx(g,'.big'))
    for k in ('money','messages','units'): g.click(f'.tabs [data-t={k}]'); x=tx(g,'#view'); ok(f'empty {k}','NaN' not in x and 'undefined' not in x)
    go(g,'tenant'); ok('tenant page with no tenants','No tenants yet' in tx(g,'#view'))
    print('\n== 4. Try to break it')
    for bad in ['{not json','null','{"units":3}','[]','{"building":"x","floors":1,"per":1,"due":1,"units":[{}],"todos":[],"msgs":[],"pays":[]}']:
        g.evaluate("s=>localStorage.setItem('halisi.rent.v1',s)",bad); g.goto('about:blank'); g.goto(U+'#building'); g.wait_for_timeout(500); ok(f'damaged saved data {bad[:28]!r}',tx(g,'#view h1')=='Kahawa Court')
    for h in ['nonsense','rent-app','%3Cscript%3E']: go(g,h); ok(f'bad link #{h}','not here' in tx(g,'#view h1'))
    go(g,'building'); g.click('.tabs [data-t=units]'); g.click('.door:has-text("A6")'); g.fill('#amt','999999999999'); g.click('#pf .btn'); ok('absurd payment is stopped','two years' in tx(g,'#toast'),tx(g,'#toast')); g.fill('#amt','-500'); g.click('#pf .btn'); g.wait_for_timeout(200); ok('minus sign is ignored, never a negative','Part paid' in tx(g,'.door:has-text("A6")'))
    g.go_back(); g.wait_for_timeout(300); ok('back button',g.locator('#view h1').count()==1); c.close()
    c,g=ctx(); print('\n== 5. Every link and every button, page by page')
    seen=0;dead=[]
    for h in ['home','building','tenant','setup','privacy']:
        g.goto('about:blank'); g.goto(U+'#'+h); g.wait_for_timeout(600)
        hr=g.evaluate("()=>[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')))]")
        for l in hr:
            if l.startswith('#'):
                go(g,l[1:],90); seen+=1
                if 'That page is not here' in g.inner_text('main'): dead.append(l)
        g.goto('about:blank'); g.goto(U+'#'+h); g.wait_for_timeout(500); n=g.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled).length"); before=len(ERR); clicked=0
        for i in range(n):
            g.goto('about:blank'); g.evaluate("0"); g.goto(U+'#'+h); g.wait_for_timeout(160); L=g.evaluate_handle("i=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled)[i]",i).as_element()
            if L: L.evaluate("e=>e.click()"); g.wait_for_timeout(60); clicked+=1
        ok(f'#{h}: {len(hr)} links, {clicked} buttons clicked',len(ERR)==before,'no errors' if len(ERR)==before else ERR[-1])
    ok('dead links',not dead,dead or f'0 of {seen} followed'); c.close()
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); ok('Vora credit',tx(g,'#vora')=='Halisi Rent is a Vora product' and g.get_attribute('#vora','href')=='https://vorainternational.com',tx(g,'#vora')); ok('links to Halisi Spaces',g.locator('a[href^="https://halisi-spaces"]').count()>=3); c.close()
    print('\n== 6. Phone, keyboard, no 3D')
    for w in (320,390,768,1280,1920):
        c,g=ctx(w,800); g.goto(U); g.wait_for_timeout(500); bad=[]
        for h in ['home','building','tenant','setup','privacy']:
            go(g,h,200); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and bad.append((h,o))
        go(g,'building')
        for k in ('units','money','messages'): g.click(f'.tabs [data-t={k}]'); g.wait_for_timeout(100); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and bad.append((k,o))
        ok(f'{w}px wide: nothing runs off the screen',not bad,bad or '8 screens'); c.close()
    c,g=ctx(390,844,has_touch=True,is_mobile=True); g.goto(U); g.wait_for_timeout(600); g.tap('#menuB'); g.wait_for_timeout(700); ok('phone menu opens',g.locator('#menu.open').count()==1); g.keyboard.press('Escape'); ok('Escape closes it',g.locator('#menu.open').count()==0); c.close()
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); g.keyboard.press('Tab'); f=g.evaluate("document.activeElement.textContent"); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('keyboard: first Tab is a skip link that works',tx(g,'#view h1')=='Kahawa Court',f); c.close()
    c,g=ctx(); g.add_init_script("const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}"); g.goto(U+'#building'); g.wait_for_timeout(600); g.click('.tabs [data-t=units]'); ok('phone without 3D: doors still work',g.locator('.door').count()==24); c.close()
    print('\n== 7. Bad network, then none'); c,g=ctx(390,844); cd=c.new_cdp_session(g); cd.send('Network.enable'); cd.send('Network.emulateNetworkConditions',{'offline':False,'latency':400,'downloadThroughput':50000,'uploadThroughput':20000}); t=time.time(); g.goto(U,wait_until='commit'); g.wait_for_selector('#bar a',state='attached'); ok('slow 3G (400 kbit/s): text and menu ready',time.time()-t<15,f'{time.time()-t:.1f} s'); c.close()
    c,g=ctx(390,844); g.goto(U); g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(2000); c.set_offline(True); g.reload(); g.wait_for_timeout(1000); ok('no internet, reload: site opens',g.is_visible('h1')); go(g,'building'); g.click('.tabs [data-t=units]'); g.click('.door:has-text("A6")'); g.fill('#amt','1000'); g.click('#pf .btn'); g.reload(); g.wait_for_timeout(800); g.click('.tabs [data-t=units]'); ok('no internet: payment is saved and survives a reload','Part paid' in tx(g,'.door:has-text("A6")')); c.close()
    b.close()
E1=[e for e in ERR if 'ERR_INTERNET' not in e and 'favicon' not in e]
print('\n== Browser errors during the whole run:',len(E1)); [print('  ',e[:200]) for e in dict.fromkeys(E1)]
print(f'\nRESULT  {sum(R)} passed, {len(R)-sum(R)} failed, of {len(R)}')
sys.exit(0 if all(R) and not E1 else 1)
