import sys,re,os,urllib.parse,json
from playwright.sync_api import sync_playwright
U='http://127.0.0.1:4100'; ok=bad=0
def T(n,c,x=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n,x)
PG=['/','/features','/about','/questions','/contact','/privacy','/terms','/refunds','/cookies','/tenant-information','/offline','/500','/no-such-page']
SZ=[(320,568),(360,740),(390,844),(430,932),(768,1024),(844,390),(1024,768),(1280,720),(1440,900),(1920,950),(2560,1300)]
OVER="""()=>{const o=[],W=document.documentElement.clientWidth;if(document.documentElement.scrollWidth>W)o.push('page wider '+document.documentElement.scrollWidth);
for(const e of document.querySelectorAll('h1,h2,h3,p,a,button,summary,dt,dd,li,label,input,output,b,strong,span')){const s=getComputedStyle(e);if(s.visibility=='hidden'||e.closest('.ck,.sheet,.big,[hidden],.skip,[aria-hidden],#lost')||!e.offsetWidth)continue;const r=e.getBoundingClientRect();if(r.right>W+1||r.left<-1)o.push(e.tagName+' out '+(e.textContent||'').slice(0,30));if(e.scrollWidth>e.clientWidth+2&&s.display!='inline'&&e.clientWidth&&!e.matches('.win,.links a,input'))o.push(e.tagName+' cut '+(e.textContent||'').slice(0,30))}
const c=document.querySelector('.lead'),st=document.querySelector('.stage');if(c&&c.getBoundingClientRect().top<st.getBoundingClientRect().top+70)o.push('card over bar');
return [...new Set(o)].slice(0,6)}"""
def run(name,B,full):
    for w,h in (SZ if full else [(390,844),(1440,900)]):
        c=B.new_context(viewport=dict(width=w,height=h)); c.add_init_script("try{localStorage.setItem('dirisha-cookies','need')}catch{}")
        g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:er.append(m.text) if m.type=='error' and '404' not in m.text else 0)
        for u in PG:
            r=g.goto(U+u); g.wait_for_timeout(250)
            T(f'{name} {w} {u} status',r.status==(404 if 'such' in u else 200)); o=g.evaluate(OVER); T(f'{name} {w}x{h} {u} fits',not o,o)
            T(f'{name} {w} {u} one h1',g.locator('h1').count()==1)
        T(f'{name} {w} no errors',not er,er[:3]); c.close()
with sync_playwright() as p:
    C=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    run('chrome',C,True)
    for n in('firefox','webkit'):
        try: B=getattr(p,n).launch()
        except Exception as e: print('no',n,str(e)[:80]); continue
        run(n,B,False); g=B.new_page(viewport=dict(width=1280,height=800)); g.goto(U+'/'); g.locator('#january').scroll_into_view_if_needed(); g.wait_for_timeout(3000); T(n+' windows',g.locator('.win.on').count()==12,g.locator('.win.on').count()); g.locator('.links a').nth(1).click(); g.wait_for_url('**/about'); T(n+' moves',True); B.close()
    c=C.new_context(viewport=dict(width=1280,height=860)); g=c.new_page(); ext=set(); links=set()
    # links, words, search data
    for u in PG:
        g.goto(U+u)
        for h in g.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))"):
            if h.startswith('/'): links.add(h)
            elif h.startswith('#'): T(u+h,g.locator(h).count()==1)
            else: ext.add(h.split('?')[0])
        for i in g.evaluate("[...document.images].filter(i=>!i.matches('.noon')).map(i=>[i.src,i.alt,i.getAttribute('width'),!!i.closest('[aria-hidden=true],.sheet a')])"): T(u+' alt',(len(i[1])>10 or (i[3] and i[1]=='')) and i[2],i)
        d=g.evaluate("[document.title,document.querySelector('meta[name=description]').content]"); T(u+' title',10<len(d[0])<70 and 15<len(d[1])<170,d)
        for t in g.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>s.textContent)"): json.loads(t)
        body=g.evaluate('document.body.innerText'); T(u+' words',not re.search(r'lorem|undefined|NaN|\{|TODO|—',body),re.findall(r'.{20}(?:lorem|undefined|NaN|\{|—).{10}',body)[:2])
    for h in links: r=g.request.get(U+h.split('#')[0]); T('link '+h,r.status==200)
    # cookie box
    c2=C.new_context(viewport=dict(width=1280,height=860)); q=c2.new_page(); q.goto(U+'/'); q.wait_for_timeout(2700); T('cookie box shows',q.locator('.ck').is_visible())
    q.get_by_role('button',name='Only needed').click(); q.wait_for_timeout(900); T('cookie box closes',not q.locator('.ck').is_visible()); T('choice kept',q.evaluate("localStorage.getItem('dirisha-cookies')")=='need')
    q.goto(U+'/cookies'); q.wait_for_timeout(2300); T('stays closed',not q.locator('.ck').is_visible()); T('page says it','only what is needed' in q.locator('[data-ck-now]').inner_text())
    q.locator('main [data-ck]').click(); q.wait_for_timeout(200); q.get_by_role('button',name='Allow counting').click(); q.wait_for_timeout(100); T('choice changed','allowed' in q.locator('[data-ck-now]').inner_text()); T('no cookies set',c2.cookies()==[]); c2.close()
    # building
    g.goto(U+'/'); g.locator('#house').scroll_into_view_if_needed(); g.wait_for_timeout(4600); T('12 lit',g.locator('.win.on').count()==12)
    for i in range(15):
        b=g.locator('.win').nth(i); b.click(); lab=b.get_attribute('aria-label'); T('home '+lab,lab.split(',')[0]==g.locator('#s-home').inner_text())
        was='on' in b.get_attribute('class').split(); g.locator('#s-go').click(); now='on' in b.get_attribute('class').split(); T('toggle '+lab,was!=now); T('count',g.locator('#n').inner_text()==f"{g.locator('.win.on').count()} of 15")
        st=g.locator('#s-state').inner_text(); T('state',('Paid' in st)==now); g.locator('#s-go').click()
    T('back to 12',g.locator('#n').inner_text()=='12 of 15' and '229,500' in g.locator('#sum').inner_text())
    # features: today's day is right, pictures load, phones move with the scroll, laptops never move, and calm motion stays calm
    import datetime; day=(datetime.datetime.now(datetime.UTC)+datetime.timedelta(hours=3)).day; end='th' if 10<day%100<14 else {1:'st',2:'nd',3:'rd'}.get(day%10,'th')
    g.goto(U+'/features'); T('the day is today',g.locator('#day').inner_text()==f'It is the {day}{end}.',g.locator('#day').inner_text())
    for d in (1,2,3,4,11,12,13,21,22,23,31):
        k=C.new_page(); k.clock.set_fixed_time(datetime.datetime(2027,1,d,9,0)); k.goto(U+'/features'); want=f"It is the {d}{'th' if 10<d<14 else {1:'st',2:'nd',3:'rd'}.get(d%10,'th')}."; T('day '+want,k.locator('#day').inner_text()==want,k.locator('#day').inner_text()); k.close()
    for w,h in((390,844),(1280,800)):
        z=C.new_page(viewport=dict(width=w,height=h)); z.goto(U+'/features'); H=z.evaluate('document.body.scrollHeight')
        for y in range(0,H,h//2): z.evaluate(f'scrollTo(0,{y})'); z.wait_for_timeout(90)
        gone=z.evaluate("[...document.images].filter(i=>i.closest('main')&&!i.naturalWidth).map(i=>i.src)"); T(f'features pictures {w}',gone==[],gone)
        at=lambda q:z.evaluate("q=>getComputedStyle(document.querySelector(q)).transform",q)
        z.evaluate("scrollTo(0,document.querySelector('.f-sage').offsetTop-innerHeight*.5)"); z.wait_for_timeout(150); m1=at('.f-sage .mv'); z.evaluate("scrollBy(0,innerHeight*.6)"); z.wait_for_timeout(150); T(f'phone moves {w}',m1!=at('.f-sage .mv'))
        T(f'laptops stay still {w}',z.evaluate("[...document.querySelectorAll('.pan')].every(p=>!p.closest('.mv')&&getComputedStyle(p).animationName=='none')"))
        T(f'three people, all inside {w}',z.evaluate("[...document.querySelectorAll('.row figure')].length==3&&[...document.querySelectorAll('.row figcaption')].every(f=>{const r=f.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})")); z.close()
    q=C.new_context(viewport=dict(width=390,height=844),reduced_motion='reduce').new_page(); q.goto(U+'/features'); T('calm motion: nothing moves',q.evaluate("[...document.querySelectorAll('.mv')].every(m=>getComputedStyle(m).animationName=='none')")); q.context.close()
    # the hero: words, name and phone never cover each other
    for w,h in((390,844),(360,640),(768,1024),(1024,768),(1280,800),(1920,950)):
        z=C.new_page(viewport=dict(width=w,height=h)); z.add_init_script("localStorage.setItem('dirisha-cookies','need')"); z.goto(U+'/'); z.wait_for_timeout(1700)
        v=z.evaluate("(()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),n=r('.word svg'),p=r('.s-phone img'),b=r('.lead .btn'),l=r('.lead'),top=document.elementFromPoint(b.left+30,b.top+b.height/2);return [n.right<=p.left+4||p.top>=n.top+n.height*.45,!!top.closest('.lead'),innerWidth>900||l.height<90]})()"); T(f'hero {w}x{h}',all(v),v); z.close()
    g.goto(U+'/')
    # the night opens wide and is fully open when it is on screen
    g.evaluate("scrollTo(0,document.querySelector('.night').offsetTop-innerHeight*.9)"); g.wait_for_timeout(200); v1=g.evaluate("getComputedStyle(document.querySelector('.night')).clipPath"); g.evaluate("scrollTo(0,document.querySelector('.night').offsetTop)"); g.wait_for_timeout(200); v2=g.evaluate("getComputedStyle(document.querySelector('.night')).clipPath"); T('night starts small',float(re.findall(r'([\d.]+)%',v1)[0])>10,v1); T('night fully open',all(float(x)==0 for x in re.findall(r'([\d.]+)%',v2)),v2)
    # page not found game
    g.goto(U+'/no-such-page'); g.wait_for_timeout(400); T('one lit at the start',g.locator('#lost-n').inner_text().startswith('1 of '))
    for w,h in((390,844),(360,640),(768,1024),(844,390),(1280,720),(1440,900),(2560,1300)):
        z=C.new_page(viewport=dict(width=w,height=h)); z.add_init_script("localStorage.setItem('dirisha-cookies','need')"); z.goto(U+'/no-such-page'); z.wait_for_timeout(400); L=z.locator('#lost .win:not([disabled])'); k=L.count(); T(f'404 game has homes {w}x{h}',k>=3,k)
        for i in range(k):
            if L.nth(i).get_attribute('aria-pressed')=='false':
                try: L.nth(i).click(timeout=1500)
                except Exception as e: T(f'404 window can be tapped {w}x{h} {i}',False,str(e)[:300])
        T(f'404 morning comes {w}x{h}',z.locator('.lost.dawn').count()==1 and 'Good morning' in z.locator('#lost-n').inner_text(),z.locator('#lost-n').inner_text()); L.first.click(); T('404 goes back',z.locator('.lost.dawn').count()==0); z.close()
    g.goto(U+'/')
    # tax
    for v,a,b in((153000,'11,475','141,525'),(24000,'288,000',''),(25000,'1,875','23,125'),(1250000,'93,750','1,156,250'),(1251000,'15 million','')):
        g.locator('#rent').evaluate(f"(e)=>{{e.value={v};e.dispatchEvent(new Event('input',{{bubbles:true}}))}}"); s=g.locator('.res').inner_text(); T(f'tax {v}',a in s and b in s,s)
    # the amount can be typed, the slider follows, and the other way
    A=g.locator('#amt'); A.click(); g.keyboard.type('87650'); T('typed amount gets its comma',A.input_value()=='87,650',A.input_value()); s=g.locator('.res').inner_text(); T('typed tax',('6,574' in s) and '81,076' in s,s); T('slider follows',g.locator('#rent').input_value()=='88000',g.locator('#rent').input_value())
    g.keyboard.press('Home'); g.keyboard.type('1'); T('typing in front keeps place',A.input_value()=='187,650' and g.evaluate("document.activeElement.selectionStart")==1,A.input_value()); A.fill('abc12x'); T('letters dropped',A.input_value()=='12'); A.fill(''); T('empty asks','Type the rent' in g.locator('.res').inner_text()); A.fill('9999999999'); T('huge is safe','15 million' in g.locator('.res').inner_text())
    g.locator('#rent').evaluate("e=>{e.value=300000;e.dispatchEvent(new Event('input',{bubbles:true}))}"); T('slider writes the amount',A.input_value()=='300,000'); A.click(); g.keyboard.press('ArrowUp'); T('arrow up',A.input_value()=='300,500')
    seen_={}
    for u in PG[:4]:
        g.goto(U+u)
        for i in g.evaluate("[...document.querySelectorAll('main img')].filter(i=>!i.closest('[hidden]')).map(i=>i.src.split('/').pop())"): seen_.setdefault(i,set()).add(u)
    # app screens (a-) are on the home and the features page on purpose
    T('pictures do not repeat between pages',all(len(v)==1 or k=='dusk.webp' or k.startswith('a-') for k,v in seen_.items()),{k:v for k,v in seen_.items() if len(v)>1}); T('blog is gone',g.request.get(U+'/blog').status==404)
    # questions, contact
    g.goto(U+'/questions')
    for i in range(g.locator('details').count()): g.locator('summary').nth(i).click(); T('question opens',g.locator('details p').nth(i).is_visible())
    g.goto(U+'/contact'); go=g.locator('#talk [type=submit]')
    err=lambda k:g.locator('#e-'+k).inner_text(); sent=[]; mode={'v':'ok'}
    def api(r):
        sent.append(r.request.post_data_json); v=mode['v']
        r.fulfill(status=200,json={'sent':True}) if v=='ok' else r.abort() if v=='cut' else r.fulfill(status=502,json={'sent':False}) if v=='down' else r.fulfill(status=503,json={'sent':False}) if v=='off' else r.fulfill(status=200,body='<html>',content_type='text/html')
    c.route('**/api/ask',api)
    go.click(); T('asks all five',all(err(k) for k in('name','phone','where','homes','yes'))); T('goes to first gap',g.evaluate('document.activeElement.id')=='name'); T('marked for readers',g.locator('#name').get_attribute('aria-invalid')=='true')
    g.fill('#name','Test <b>Name'); T('note clears while typing',err('name')==''); go.click(); T('asks number','number' in err('phone') and g.evaluate('document.activeElement.id')=='phone')
    for v in('0712','call me','07123456789012345'): g.fill('#phone',v); go.click(); T('refuses number '+v,'check the number' in err('phone'),err('phone'))
    g.fill('#phone','+254 712 345 678'); go.click(); T('asks area','area' in err('where') and g.evaluate('document.activeElement.id')=='where'); g.fill('#where','Rongai')
    for v in('0','-4','2.5','90000'): g.fill('#homes',v); go.click(); T('refuses homes '+v,'whole number' in err('homes'))
    g.fill('#homes','12'); go.click(); T('waits for the tick',bool(err('yes')) and not sent); g.locator('label[for=yes]').click(); T('tick clears note',err('yes')=='' and g.locator('#yes').is_checked())
    for v in('down','cut','odd'):
        mode['v']=v; n=len(sent); go.click(); g.locator('#failed').wait_for(state='visible'); h=urllib.parse.unquote(g.locator('#send').get_attribute('href'))
        T('failure '+v+' keeps the words and offers WhatsApp',len(sent)==n+1 and g.input_value('#where')=='Rongai' and all(x in h for x in('Test <b>Name','Rongai','12 homes','+254 712 345 678','254789979124')),h)
    mode['v']='off'; g.set_viewport_size(dict(width=1280,height=600)); go.click(); g.wait_for_timeout(1200); T('answer is on screen',g.evaluate("(()=>{const r=document.querySelector('#failed').getBoundingClientRect();return r.top>70&&r.bottom<innerHeight})()")); g.set_viewport_size(dict(width=1280,height=860)); T('before sending is set up','One tap sends it' in g.locator('#failed').inner_text(),g.locator('#failed').inner_text())
    c.set_offline(True); c.unroute('**/api/ask'); go.click(); g.wait_for_timeout(1600); T('offline is said plainly','You are offline' in g.locator('#failed').inner_text(),g.locator('#failed').inner_text()); c.set_offline(False); c.route('**/api/ask',api)
    mode['v']='ok'; n=len(sent); go.dblclick(); g.wait_for_timeout(250); T('button says Sending',g.locator('#talk [type=submit]').inner_text().strip()=='Sending',g.locator('#talk [type=submit]').inner_text()); g.locator('#talk [type=submit]').filter(has_text='Sent').wait_for(timeout=4000); T('then says Sent',True); g.locator('#done').wait_for(state='visible'); T('double click sends once',len(sent)==n+1,len(sent)-n); T('sent, thanks by first name',g.locator('#done h2').inner_text()=='Thank you, Test.' and '+254 712 345 678' in g.locator('#done').inner_text(),g.locator('#done').inner_text()); T('names the building',all(x in g.locator('#done').inner_text() for x in('12 homes','Rongai')),g.locator('#done').inner_text()); T('tab says sent',g.title()=='Sent | Dirisha'); g.wait_for_timeout(3800); T('every window lights up',g.locator('#lit .win.on').count()==15); T('one heading for readers',g.locator('h1:visible,h2:visible').first.inner_text()=='Thank you, Test.'); T('reader focus moves',g.evaluate("document.activeElement.id")=='done'); T('form is put away',not g.locator('#talk').is_visible()); T('stays on the page',g.url==U+'/contact'); T('what was sent',sent[-1]=={'name':'Test <b>Name','phone':'+254 712 345 678','where':'Rongai','homes':'12','website':''},sent[-1])
    for u in('/contact','/privacy'): g.goto(U+u); T('email address '+u,g.locator('a[href="mailto:dirisha@vorainternational.com"]').count()>=1)
    # the words search engines read
    for u in PG[:-3]:
        h=g.request.get(U+u).text(); T('no h4 '+u,'<h4' not in h); T('no empty bold '+u,not re.search(r'<(b|strong)[^>]*>\s*</',h)); T('every picture described '+u,not re.search(r'<img(?![^>]*\salt=)',h)); T('page schema '+u,re.search(r'"@type":\s*"(WebPage|AboutPage|ContactPage|FAQPage)"',h)); 
        for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h): json.loads(m)
        T('title and description length '+u,20<=len(re.search('<title>(.*?)<',h)[1])<=65 and 50<=len(re.search('name="description" content="(.*?)"',h)[1])<=165,(len(re.search('<title>(.*?)<',h)[1]),len(re.search('name="description" content="(.*?)"',h)[1])))
    c.route('https://**',lambda r:r.abort())
    # words by where the visitor came from
    for q,w in(('receipts','A receipt for every rent paid.'),('caretakers','Know which homes have paid.'),('constructor','Know who has paid the rent.'),('<b>x','Know who has paid the rent.')): g.goto(U+'/?for='+urllib.parse.quote(q)); T('front words '+q,g.locator('h1').inner_text().replace('\n',' ')==w)
    # next page is fetched early, pictures have a colour before they arrive, letters do not jump
    g.goto(U+'/')
    with g.expect_request(lambda r:r.url.endswith('/about')) as rq: g.locator('.links a').nth(2).hover()
    T('next page fetched early',rq.value.response() is not None and rq.value.response().status==200)
    for u in('/','/about','/contact'): g.goto(U+u); v=g.evaluate("[...document.images].filter(i=>!i.matches('.block')&&!i.src.includes('/img/a-')&&getComputedStyle(i).backgroundImage=='none'&&getComputedStyle(i).backgroundColor=='rgba(0, 0, 0, 0)').map(i=>i.src)"); T('picture colours '+u,not v,v)
    for w in(390,1440):
        z=C.new_page(viewport=dict(width=w,height=844)); z.add_init_script("window.cls=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)cls+=e.value})).observe({type:'layout-shift',buffered:true})")
        import time as tm
        def slow(r): tm.sleep(.7); r.continue_()
        z.route('**/instrument.woff2',slow); 
        for u in('/','/about','/questions','/contact','/refunds','/tenant-information'): z.goto(U+u); z.wait_for_timeout(1500); v=z.evaluate('cls'); T(f'no jump with late letters {w} {u}',v<.02,v)
        z.close()
    # bar: small on scroll, menu on phones, keyboard
    g.goto(U+'/'); a=g.locator('.nav').bounding_box()['width']; g.mouse.wheel(0,600); g.wait_for_timeout(1000); T('bar closes in',g.locator('.nav').bounding_box()['width']<a-200)
    g.keyboard.press('Home'); g.wait_for_timeout(300); g.goto(U+'/about'); g.keyboard.press('Tab'); T('skip link',g.evaluate("document.activeElement.className")=='skip')
    m=C.new_page(viewport=dict(width=390,height=844)); m.goto(U+'/'); m.locator('.menu').click(); m.wait_for_timeout(700); T('menu open',m.locator('.sheet a').first.is_visible() and m.locator('.menu').get_attribute('aria-expanded')=='true'); m.keyboard.press('Escape'); m.wait_for_timeout(700); T('menu shut',not m.locator('.sheet a').first.is_visible()); m.locator('.menu').click(); m.wait_for_timeout(600); m.locator('.sheet a',has_text='Questions').click(); m.wait_for_url('**/questions'); T('menu link',True)
    small=m.evaluate("[...document.querySelectorAll('button,.btn,.win')].filter(e=>e.offsetWidth&&(e.offsetHeight<40||e.offsetWidth<34)).map(e=>e.className+e.offsetWidth+'x'+e.offsetHeight)"); T('finger size',not small,small)
    # moving pages really uses the window opening
    g.goto(U+'/'); g.evaluate("addEventListener('pageswap',e=>sessionStorage.vt=!!e.viewTransition)"); g.locator('.links a').nth(2).click(); g.wait_for_url('**/about'); T('page transition runs',g.evaluate('sessionStorage.vt')=='true'); 
    for u in('/questions','/about'): g.goto(U+u); v=g.evaluate("[...document.querySelectorAll('*')].map(e=>getComputedStyle(e).viewTransitionName).filter(x=>x!='none')"); T('one name each '+u,len(v)==len(set(v)),v)
    # no script, calm motion, reading aids
    n=C.new_context(java_script_enabled=False).new_page(); n.goto(U+'/'); T('without script',n.locator('h1').is_visible() and n.locator('.slip').is_visible())
    ax=open('/tmp/ft/node_modules/axe-core/axe.min.js').read()
    for u in PG:
        for w in(390,1280):
            z=C.new_context(viewport=dict(width=w,height=844),reduced_motion='reduce',bypass_csp=True).new_page(); z.goto(U+u); z.wait_for_timeout(500); z.evaluate(ax); r=z.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(v=>v.id+' '+v.nodes.length+' '+v.nodes[0].target+' '+(v.nodes[0].any[0]?.message||'').slice(0,110)))"); T(f'reading aids {u} {w}',not r,r); z.context.close()
    for f in('sitemap.xml','robots.txt','llms.txt','og.png','icon.svg','icon-512.png','site.webmanifest'): T(f,g.request.get(U+'/'+f).status==200)
print(ok,'passed',bad,'failed'); print('outside links:',sorted(ext))
