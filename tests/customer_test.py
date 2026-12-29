"""Customer test. Drives the real site in a real browser and prints PASS or FAIL for every step.
Needs: pip install playwright && playwright install chromium. Start the site first with: npm start
Run: python3 tests/customer_test.py [address]"""
import os,sys,time
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
R=[];ERR=[]
def ok(name,cond,got=''):
    R.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+name+(f'   -> {got}' if got!='' else ''),flush=True)
A=['--no-sandbox','--disable-dev-shm-usage']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=A)
    def ctx(w=1280,h=800,**k):
        c=b.new_context(viewport={'width':w,'height':h},**k); g=c.new_page(); g.set_default_timeout(8000)
        g.on('pageerror',lambda e:ERR.append(str(e))); g.on('console',lambda m:m.type=='error' and ERR.append(m.text)); return c,g
    def go(g,h,t=250): g.evaluate(f"location.hash='#{h}'"); g.wait_for_timeout(t)
    def till(g,js,t=60):
        # the site's security policy forbids eval, so the page is asked again and again instead
        e=time.time()+t
        while time.time()<e:
            if g.evaluate(js): return True
            g.wait_for_timeout(200)
        return False
    tx=lambda g,s:g.locator(s).first.inner_text()
    st=lambda g,x:g.evaluate("import('./js/store.js').then(m=>{const s=m.state();return "+x+"})")
    tab=lambda g,t:g.click(f'.tabs [data-t={t}]')
    row=lambda g,u:g.locator(f'#view .r:has(b:text-is("{u}"))')
    op=lambda g,u:row(g,u).locator('.r-m').click()
    lab=lambda g,u:row(g,u).inner_text().replace('\n',' ')
    big=lambda g:tx(g,'#due')
    def more(g,k): tab(g,'more'); g.click(f'#view [data-t={k}]')
    def shut(g): g.keyboard.press('Escape'); g.wait_for_timeout(150)
    print('\n== 1. The landing page'); c,g=ctx(390,844); g.goto(U); g.wait_for_timeout(400); ok('headline',tx(g,'h1')=='Rent, without the chasing.')
    T=lambda i:g.locator('#demo .tick').nth(i); T(0).click(); ok('tap a home: paid, and the total goes down',tx(g,'#sum')=='KSh 21,500' and 'Paid' in g.locator('#demo .r').nth(0).inner_text(),tx(g,'#sum')); T(1).click(); ok('all paid says so',tx(g,'#sum')=='All paid.'); T(1).click(); ok('tap again takes it back',tx(g,'#sum')=='KSh 21,500')
    h=g.evaluate("document.documentElement.scrollHeight/innerHeight"); ok('the whole page is under two phone screens',h<2,round(h,2)); g.click('.go .btn >> nth=0'); g.wait_for_timeout(200); ok('Add your building opens',tx(g,'#view h1')=='Your building'); c.close()
    c,g=ctx(java_script_enabled=False); g.goto(U); ok('without JavaScript the page still reads',g.is_visible('h1') and g.is_visible('#demo') and g.is_visible('#foot')); c.close()
    print('\n== 2. A landlord uses the sample'); c,g=ctx(accept_downloads=True); g.goto(U+'#building'); g.wait_for_timeout(500); ok('still to collect',big(g)=='KSh 49,500',big(g)); ok('24 homes, who owes comes first',g.locator('#view .r').count()==24 and [g.locator('#view .r b').nth(i).inner_text() for i in range(3)]==['A6','B5','C7'])
    ids=g.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"); dup={i for i in ids if ids.count(i)>1}; ok('no two things share a name',not dup,dup or '')
    row(g,'A6').locator('.tick').click(); ok('one tap: paid, total goes down',big(g)=='KSh 31,500' and 'Paid' in lab(g,'A6'),lab(g,'A6')); ok('the row stays where it was',g.locator('#view .r b').nth(0).inner_text()=='A6'); g.click('#toast button:text-is("Undo")'); g.wait_for_timeout(150); ok('undo puts it back',big(g)=='KSh 49,500' and '18,000' in lab(g,'A6'))
    row(g,'A6').locator('.tick').click(); g.click('#toast button:text-is("Receipt")'); x=tx(g,'.deal .slip2'); ok('receipt opens from the message','KSh 18,000' in x and 'A6' in x and 'Nothing' in x); shut(g)
    row(g,'A6').locator('.tick').click(); ok('tapping a paid home opens it, and never un-pays it','Paid' in tx(g,'.deal h2') and big(g)=='KSh 31,500'); shut(g)
    op(g,'C7'); g.fill('#amt',''); g.click('#pf .btn'); ok('empty payment is stopped','amount' in tx(g,'.deal #s-err')); g.fill('#amt','999999999999'); g.click('#pf .btn'); ok('absurd payment is stopped','two years' in tx(g,'.deal #s-err')); g.fill('#amt','5,000'); g.click('.deal .seg label:has-text("Bank")'); g.click('#pf .btn'); ok('part payment leaves the rest','16,500' in lab(g,'C7'),lab(g,'C7')); ok('it is written as Bank',st(g,"s.pays[0].how")=='Bank'); op(g,'C7'); g.fill('#amt','-500'); g.click('#pf .btn'); ok('minus sign is ignored, never a negative',st(g,"s.units.find(u=>u.id==='C7').paid")==5500)
    op(g,'C7'); h=g.get_attribute('.deal a.ln','href'); ok('reminder opens WhatsApp with the words ready','wa.me' in h and 'still%20due' in h and '16%2C000' in h,h[:60]); shut(g); g.click('[data-remind]'); ok('remind: one line for each who owes',g.locator('.deal .rems a').count()==2); shut(g)
    op(g,'A1'); g.click('[data-act=out]'); ok('one press does not move a tenant out',st(g,"s.units[0].tenant")!=''); g.click('[data-act=out]'); ok('tenant moves out','Add a tenant' in lab(g,'A1')); g.click('#toast button'); g.wait_for_timeout(150); ok('undo brings them back','Paid' in lab(g,'A1'))
    op(g,'C4'); g.click('#tf .btn'); e1=lambda:tx(g,'.deal #s-err'); ok('tenant without a name is stopped','name' in e1()); g.fill('#tn','Zawadi <i>N</i>'); g.fill('#tr','14,500'); g.fill('#ti','A1'); g.click('#tf .btn'); ok('two homes cannot share a name','already' in e1(),e1()); g.fill('#ti','C4'); g.fill('#tp','123'); g.click('#tf .btn'); ok('wrong phone is stopped','Kenyan' in e1()); g.fill('#tp','0712345678'); g.click('#tf .btn'); ok('tenant added, shown as plain text','Zawadi <i>N</i>' in lab(g,'C4'),lab(g,'C4'))
    op(g,'A6'); g.click('[data-act=ed]'); g.wait_for_timeout(200); g.fill('#e-h','Shop 1'); g.click('.deal .btn'); g.wait_for_timeout(200); ok('a home can be renamed; its payments follow',row(g,'Shop 1').count()==1 and st(g,"s.pays.some(p=>p.unit==='Shop 1')&&!s.pays.some(p=>p.unit==='A6')"))
    tab(g,'repairs'); g.click('#fxf .btn'); ok('empty repair is stopped','broken' in tx(g,'#toast')); g.fill('#fxt','Gate squeaks'); g.select_option('#fxu','Shared'); g.click('#fxf .btn'); k=g.locator('#view .ln:has-text("Gate squeaks")'); ok('landlord adds a repair','New' in k.inner_text()); k.locator('button').click(); a=k.inner_text(); k.locator('button').click(); ok('it moves: being fixed, then fixed','Being fixed' in a and 'Fixed' in k.inner_text())
    go(g,'tenant'); g.select_option('#as','A4'); g.click('#rf .btn'); ok('tenant: empty repair is stopped','broken' in tx(g,'#toast')); g.fill('#rt','Bulb <b>out</b>'); g.click('#rf .btn'); go(g,'building'); tab(g,'repairs'); ok('repair reaches the landlord as text','Bulb <b>out</b>' in tx(g,'#view'))
    print('\n== 3. Add a building, back up, restore')
    go(g,'setup'); g.click('#sf .btn'); ok('unnamed building is stopped',g.is_visible('#s-err'),tx(g,'#s-err')); g.fill('#b-name','Jirani Flats'); g.fill('#b-n','99'); g.click('#sf .btn'); ok('99 homes is stopped','1 to 60' in tx(g,'#s-err')); g.fill('#b-n','7'); g.click('[data-by="1"]'); g.click('#sf .btn'); g.wait_for_timeout(300); ok('two answers, and 8 homes are ready',g.locator('.r.off').count()==8 and 'Jirani Flats' in tx(g,'.sum'))
    ok('empty building: no NaN','NaN' not in tx(g,'#view') and big(g)=='KSh 0'); 
    for k in ('repairs','more'): tab(g,k); x=tx(g,'#view'); ok(f'empty {k}','NaN' not in x and 'undefined' not in x)
    for k in ('payments','papers','settings'): more(g,k); x=tx(g,'#view'); ok(f'empty {k}','NaN' not in x and 'undefined' not in x)
    g.click('.back'); ok('back goes to More',tx(g,'#view h1')=='More'); go(g,'tenant'); ok('tenant page with no tenants','No tenants yet' in tx(g,'#view')); go(g,'building'); tab(g,'rent')
    op(g,'1'); g.fill('#ti','A1'); g.fill('#tn','Zawadi <i>N</i>'); g.fill('#tr','14500'); g.click('#tf .btn'); row(g,'A1').locator('.tick').click(); ok('home renamed, tenant added, paid','Paid' in lab(g,'A1') and big(g)=='All paid.',big(g)); g.click('[data-add]'); g.wait_for_timeout(150); ok('add one more home',g.locator('#view .r').count()==9 and g.is_visible('.deal')); g.click('[data-act=del]'); g.click('[data-act=del]'); g.wait_for_timeout(150); ok('and remove it',g.locator('#view .r').count()==8)
    tab(g,'more')
    with g.expect_download() as d: g.click('#bkp')
    f=d.value.path(); ok('backup file is saved',os.path.getsize(f)>300,d.value.suggested_filename); data=open(f,'rb').read()
    g.click('#wipe'); g.wait_for_timeout(150); ok('one press does not delete',st(g,'s.building')=='Jirani Flats'); g.click('#wipe'); g.wait_for_timeout(150); ok('second press deletes',st(g,'s.building')=='Kahawa Court'); tab(g,'more')
    for n1,b2 in (('a text file',b'hello'),('wrong shape',b'{"building":"X","units":[]}'),('hostile numbers',data.replace(b'14500',b'"<b>"'))):
        g.set_input_files('#rst-f',[{'name':'x.json','mimeType':'application/json','buffer':b2}]); g.wait_for_timeout(400); ok(f'restore refuses {n1}','not a Halisi Rent backup' in tx(g,'#toast') and st(g,'s.building')=='Kahawa Court')
    g.set_input_files('#rst-f',[{'name':'b.json','mimeType':'application/json','buffer':data}]); g.wait_for_timeout(400); ok('restore brings the building back','Jirani Flats' in tx(g,'.sum')); ok('with its tenant, as plain text','Zawadi <i>N</i>' in lab(g,'A1')); g.reload(); g.wait_for_timeout(500); ok('and it survives a refresh','Jirani Flats' in tx(g,'.sum'))
    more(g,'settings'); g.fill('#bn',''); g.click('#stf .btn'); ok('a building cannot lose its name','name' in tx(g,'#s-err')); g.fill('#bn','Jirani <i>Two</i>'); g.fill('#bd','40'); g.click('#stf .btn'); ok('day 40 is stopped','1 to 28' in tx(g,'#s-err')); g.fill('#bd','5'); g.fill('#bo','12'); g.click('#stf .btn'); ok('bad paybill is stopped','digits' in tx(g,'#s-err')); g.fill('#bo','512345'); g.click('#stf .btn'); g.reload(); g.wait_for_timeout(500); ok('settings are kept, as plain text','Jirani <i>Two</i>' in tx(g,'.sum') and st(g,'s.no')=='512345')
    import json
    old=dict(json.loads(data),site={'town':'<b>','tanks':999},todos=[{'id':'t1','text':'Old task','done':False}],kind='flats',floors=2,per=4)
    g.evaluate("s=>localStorage.setItem('halisi.rent.v1',s)",json.dumps(old)); g.reload(); g.wait_for_timeout(500); ok('a building saved by the older version opens','Jirani Flats' in tx(g,'.sum') and g.locator('#view .r').count()==8); c.close()
    print('\n== 4. Try to break it'); c,g=ctx()
    for bad in ['{not json','null','{"units":3}','[]','{"building":"x","floors":1,"per":1,"due":1,"units":[{}],"todos":[],"msgs":[],"pays":[]}']:
        g.goto(U); g.evaluate("s=>localStorage.setItem('halisi.rent.v1',s)",bad); g.goto('about:blank'); g.goto(U+'#building'); g.wait_for_timeout(500); ok(f'damaged saved data {bad[:28]!r}','Kahawa Court' in tx(g,'.sum'))
    for h in ['nonsense','rent-app','%3Cscript%3E']: go(g,h); ok(f'bad link #{h}','not here' in tx(g,'#view h1'))
    go(g,'about'); go(g,'setup'); g.go_back(); g.wait_for_timeout(300); ok('back button','easy part' in tx(g,'#view h1')); c.close()
    print('\n== 5. Tenant and landlord, back and forth'); c,g=ctx(390,844,accept_downloads=True); g.goto(U+'#building'); g.wait_for_timeout(700)
    def sign(s='.deal'):
        b=g.locator(s+' .pad canvas'); b.scroll_into_view_if_needed(); g.wait_for_timeout(300); q=b.bounding_box(); g.mouse.move(q['x']+40,q['y']+90); g.mouse.down()
        for i in range(24): g.mouse.move(q['x']+40+i*8,q['y']+90+(30 if i%4<2 else -20))
        g.mouse.up()
    g.click('[data-yes]'); ok('landlord says yes: the money is recorded once',big(g)=='KSh 39,500' and g.locator('[data-yes]').count()==0,big(g))
    go(g,'tenant'); g.select_option('#as','A6'); ok('a tenant sees only their own page','A6' in tx(g,'.sum') and '18,000' in tx(g,'.sum')); g.click('[data-told]'); g.fill('#k-a',''); g.click('.deal .btn'); ok('empty amount is stopped',g.is_visible('.deal #s-err')); g.fill('#k-a','18000'); g.fill('#k-r','qwe123<b>'); g.click('.deal .btn'); g.wait_for_timeout(200); ok('tenant says it is paid; it waits for the landlord','Waiting for a yes' in tx(g,'#view') and '18,000' in tx(g,'.sum') and g.locator('[data-told]').count()==0)
    go(g,'building'); ok('landlord sees it, with the code as text','QWE123<B>' in tx(g,'.claim')); g.click('[data-no]'); ok('not yet: nothing is recorded',big(g)=='KSh 39,500'); g.click('#toast button'); g.wait_for_timeout(200); g.click('[data-yes]'); g.wait_for_timeout(200); go(g,'tenant'); ok('after the yes the tenant has paid and has a receipt','Paid' in tx(g,'.sum h1') and g.locator('[data-rc]').count()==1)
    g.click('[data-rc]'); x=tx(g,'.deal .slip2'); ok('receipt shows amount, door and what is left','KSh 18,000' in x and 'A6' in x and 'Nothing' in x)
    with g.expect_download() as d: g.click('.deal [data-act=pdf]')
    f=open(d.value.path(),'rb').read(); ok('receipt is a real PDF',f[:5]==b'%PDF-' and b'KSh 18,000' in f and f.strip().endswith(b'%%EOF'),d.value.suggested_filename); shut(g)
    go(g,'building'); tab(g,'repairs'); g.click('[data-fix=r2]'); g.click('[data-fix=r2]'); go(g,'tenant'); g.select_option('#as','A4'); ok('landlord marks a repair fixed; the tenant sees it','Fixed' in g.locator('#view .ln.done').first.inner_text())
    go(g,'building'); more(g,'papers'); g.select_option('#npu',label='A4, W.K.'); g.click('#npf .btn'); s='.deal form .btn:not(.q)'; e1=lambda:tx(g,'.deal #s-err'); g.click(s); ok('agreement without a name is stopped','name' in e1()); g.fill('#a-own','Wanjiru <b>K</b>'); g.fill('#a-rent','19000'); g.fill('#a-due','31'); g.click(s); ok('day 31 is stopped','1 to 28' in e1()); g.fill('#a-due','5'); g.fill('#a-dep','19,000'); g.click(s); ok('not signed is stopped','sign' in e1(),e1()); sign(); g.click(s); ok('not ticked is stopped','tick' in e1()); g.check('#s-ok'); g.click(s); g.wait_for_timeout(300); ok('sent: it waits for the tenant','Waiting' in tx(g,'.pap'))
    R4="s.units.find(u=>u.id==='A4').rent"; r0=st(g,R4); go(g,'tenant'); g.select_option('#as','A4'); g.click('.claim [data-read]'); n1=g.locator('.deal .agr ol li').count(); ok('tenant reads every term; terms cannot be typed in',n1==22 and g.locator('.deal .agr input, .deal .agr textarea').count()==0 and 'Wanjiru <b>K</b>' in tx(g,'.deal .agr'),f'{n1} terms'); ok('rent does not change before the signature',r0==18000 and 'KSh 19,000 a month' in tx(g,'.deal .agr'))
    sign(); g.check('#s-ok'); g.click('.deal .sg .btn:not(.q)'); g.wait_for_timeout(500); ok('signed: the agreed rent counts',st(g,R4)==19000); g.click('.pap'); ok('signed copy keeps both signatures and a code',g.evaluate("[...document.querySelectorAll('.deal .d-sig img')].every(i=>i.naturalWidth>50)&&document.querySelectorAll('.deal .d-sig img').length")==2 and 'Document code' in tx(g,'.deal .agr'))
    with g.expect_download() as d: g.click('.deal [data-act=pdf]')
    f=open(d.value.path(),'rb').read(); ok('agreement PDF has several pages and both signatures',f[:5]==b'%PDF-' and f.count(b'/Type /Page ')>=2 and f.count(b'/Subtype /Image')==2,f"{f.count(b'/Type /Page ')} pages, {len(f)//1000} KB"); shut(g)
    go(g,'building'); tab(g,'rent'); op(g,'A4'); g.click('[data-act=ed]'); g.wait_for_timeout(300); ok('name and rent are locked after signing',g.is_disabled('#e-r') and g.is_disabled('#e-n')); g.fill('#e-p','123'); g.click('.deal .btn:not(.q)'); ok('a wrong phone number is stopped','Kenyan' in e1()); g.click('[data-act=amend]'); g.wait_for_timeout(300); g.fill('#c-rent','20000'); sign(); g.check('#s-ok'); g.click('.deal .btn:not(.q)'); g.wait_for_timeout(300); a=st(g,f'[{R4},s.papers.length]'); go(g,'tenant'); g.select_option('#as','A4'); g.click('.claim [data-read]'); x=tx(g,'.deal .diff'); ok('a change shows old and new, and waits',a==[19000,2] and '19,000' in x and '20,000' in x); sign(); g.check('#s-ok'); g.click('.deal .sg .btn:not(.q)'); g.wait_for_timeout(500); a=st(g,f'[{R4},s.papers.at(-1).body.agreed[0][1]]'); ok('change signed: new rent counts, the first paper still says the old one',a==[20000,'KSh 19,000 a month'],a)
    go(g,'building'); more(g,'payments'); n1=g.locator('[data-rc]').count(); g.locator('[data-rc]').first.click(); g.click('.deal .acts .text'); g.wait_for_timeout(200); ok('a payment typed wrong can be removed',g.locator('[data-rc]').count()==n1-1); g.click('#toast button'); g.wait_for_timeout(200); ok('and undo brings it back',g.locator('[data-rc]').count()==n1)
    with g.expect_download() as d: g.click('#csv')
    f=open(d.value.path(),encoding='utf-8-sig',newline='').read(); ok('payments open in Excel, one line each',len(f.split('\r\n'))==n1+1 and f.startswith('"Receipt"'),f"{n1} payments")
    m=g.evaluate("""import('./js/store.js').then(m=>{const s=m.state(),u=s.units.find(x=>x.id==='C7'),v=s.units.find(x=>x.id==='A1'),y=+s.month.slice(0,4),k=+s.month.slice(5),nx=k===12?(y+1)+'-01':y+'-'+String(k+1).padStart(2,'0');m.change(()=>{v.paid=v.rent+5000});m.roll(s,nx);return [m.owed(u)===u.rent*2,m.owed(v)===v.rent-5000,s.months.length,s.month===nx,s.pays.length]})"""); ok('a new month: old debt is carried over, money paid ahead counts',m[:4]==[True,True,1,True],m); g.reload(); g.wait_for_timeout(600); more(g,'payments'); ok('last month stays, side by side',g.locator('#mons dd').count()==1); c.close()
    print('\n== 6. Admin and plain addresses'); c,g=ctx(1280,860)
    for a,w in (('landlord','KSh'),('tenant','Paid'),('about','easy part'),('contact','easy part'),('admin','47')): g.goto(U+a); g.wait_for_timeout(500); ok(f'/{a} opens',w in tx(g,'#view h1'),g.title())
    ok('admin sees no rent and no payments','KSh' not in tx(g,'#view')); g.locator('[data-lord]').first.click(); g.fill('#l-p','99'); g.click('.deal form .btn'); ok('a wrong phone number is stopped',g.is_visible('.deal #s-err')); g.click('[data-act=yes]'); g.wait_for_timeout(200); ok('admin approves a landlord',tx(g,'#view h1')=='71' and 'approved' in tx(g,'#view')); tab(g,'lords'); g.fill('#fd','kisumu'); ok('search finds by town',g.locator('#ll [data-lord]').count()==1 and 'Atieno' in tx(g,'#ll')); g.fill('#fd','zzz'); ok('search with no match says so','Nobody' in tx(g,'#ll'))
    tab(g,'help'); g.locator('[data-ask]').first.click(); g.click('.deal .btn'); ok('empty answer is stopped',g.is_visible('.deal #s-err')); g.fill('#q-a','Yes, from the menu.')
    c.route('https://wa.me/**',lambda r:r.fulfill(status=200,body='ok'))
    with c.expect_page() as n1: g.click('.deal .btn')
    ok('answer opens WhatsApp with the words ready','from%20the%20menu' in n1.value.url,n1.value.url[:70]); n1.value.close(); ok('question is marked answered','Answered' in tx(g,'#view')); tab(g,'terms'); ok('terms can be read, not changed',g.locator('.trm li').count()==25 and g.locator('#view input, #view textarea').count()==0); g.reload(); g.wait_for_timeout(400); tab(g,'now'); ok('admin work is kept after a refresh',tx(g,'#view h1')=='71'); c.close()
    c,g=ctx(); print('\n== 7. Every link and every button, page by page')
    seen=0;dead=[]
    for h in ['home','building','tenant','setup','about','admin','privacy']:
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
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); ok('Vora credit',tx(g,'#vora')=='Made by Vora' and g.get_attribute('#vora','href')=='https://vorainternational.com',tx(g,'#vora')); go(g,'about'); ok('links to Halisi Spaces',g.locator('a[href^="https://halisi-spaces"]').count()>=1,g.locator('a[href^="https://halisi-spaces"]').first.get_attribute('href')); c.close()
    print('\n== 8. Phone, keyboard')
    for w in (320,390,768,1280,1920):
        c,g=ctx(w,800); g.goto(U); g.wait_for_timeout(500); bad=[]
        for h in ['home','building','tenant','setup','about','admin','privacy']:
            go(g,h,200); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and bad.append((h,o))
        go(g,'building')
        for k in ('payments','repairs','papers','settings'): (tab if k=='repairs' else more)(g,k); g.wait_for_timeout(100); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and bad.append((k,o))
        ok(f'{w}px wide: nothing runs off the screen',not bad,bad or '11 screens'); c.close()
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); g.keyboard.press('Tab'); f=g.evaluate("document.activeElement.textContent"); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('keyboard: first Tab is a skip link that works','Kahawa Court' in tx(g,'.sum'),f); c.close()
    print('\n== 9. Bad network, then none'); c,g=ctx(390,844); cd=c.new_cdp_session(g); cd.send('Network.enable'); cd.send('Network.emulateNetworkConditions',{'offline':False,'latency':400,'downloadThroughput':50000,'uploadThroughput':20000}); t=time.time(); g.goto(U,wait_until='commit'); g.wait_for_selector('#bar a',state='attached'); ok('slow 3G (400 kbit/s): text and menu ready',time.time()-t<15,f'{time.time()-t:.1f} s'); c.close()
    c,g=ctx(390,844); g.goto(U); g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(2000); c.set_offline(True); g.reload(); g.wait_for_timeout(1000); ok('no internet, reload: site opens',g.is_visible('h1')); go(g,'building'); op(g,'A6'); g.fill('#amt','1000'); g.click('#pf .btn'); g.reload(); g.wait_for_timeout(800); ok('no internet: payment is saved and survives a reload','17,000' in lab(g,'A6')); c.close()
    b.close()
E1=[e for e in ERR if 'ERR_INTERNET' not in e and 'favicon' not in e]
print('\n== Browser errors during the whole run:',len(E1)); [print('  ',e[:200]) for e in dict.fromkeys(E1)]
print(f'\nRESULT  {sum(R)} passed, {len(R)-sum(R)} failed, of {len(R)}')
sys.exit(0 if all(R) and not E1 else 1)
