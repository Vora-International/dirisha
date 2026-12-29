"""Device test. Opens every page at real screen sizes, upright and sideways, and looks for
cut text, sideways scrolling, overlaps, tiny text and buttons too small to tap.
Run after npm start: python3 tests/device_test.py [address]"""
import os, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/'
SIZES = [('small phone', 320, 568), ('phone', 360, 640), ('phone', 360, 740), ('phone', 393, 852), ('big phone', 430, 932), ('phone sideways', 667, 375),
         ('phone sideways', 844, 390), ('small tablet', 600, 960), ('tablet', 768, 1024), ('tablet', 820, 1180), ('tablet sideways', 1024, 768),
         ('tablet sideways', 1180, 820), ('laptop', 1366, 768), ('desktop', 1920, 1080), ('wide screen', 2560, 1440), ('phone showing the computer version', 980, 1850)]
PAGES = ['home', 'home*1', 'home*2', 'home*3', 'home*end', 'building', 'building*repairs', 'building*more', 'building*payments', 'building*papers', 'building*settings', 'building+owes', 'building+empty', 'building+remind',
         'building+receipt', 'building+write', 'building+edit', 'tenant', 'tenant*A6', 'tenant+told', 'setup', 'about', 'admin', 'admin*lords', 'admin*help', 'admin*terms', 'admin+lord', 'privacy', 'nope']
OPEN = {'owes': (".r-m",), 'empty': (".r.off .r-m",), 'remind': ("[data-remind]",), 'receipt': ("[data-t=more]", "[data-t=payments]", "[data-rc]"), 'write': ("[data-t=more]", "[data-t=papers]", "#npf .btn"), 'edit': (".r-m", "[data-act=ed]"), 'told': ("[data-told]",), 'lord': ("[data-lord]",)}
LOOK = r"""()=>{const o=[],W=innerWidth,vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&r.height&&s.visibility!=='hidden'&&!e.closest('[hidden],#menu:not(.open),#toast,.vh,.skip,svg')&&!(document.querySelector('dialog[open]')&&!e.closest('dialog'))},n=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&e.className.split?'.'+e.className.split(' ')[0]:'')+' "'+(e.innerText||'').trim().slice(0,24).replace(/\\n/g,' ')+'"';
if(document.documentElement.scrollWidth>W)o.push('PAGE wider by '+(document.documentElement.scrollWidth-W));
for(const e of document.querySelectorAll('body *')){if(!vis(e))continue;const s=getComputedStyle(e),r=e.getBoundingClientRect();
if(/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.tagName!=='TEXTAREA')o.push('SIDE-SCROLL '+n(e)+' +'+(e.scrollWidth-e.clientWidth));
if(e.matches('h1,h2,h3,p,span,b,button,a,td,th,label,output,li,dd')&&(e.innerText||'').trim()&&e.scrollWidth>e.clientWidth+2&&s.display!=='inline'&&e.clientWidth)o.push('TEXT SPILLS '+n(e));
if(!e.matches('.tick')&&e.matches('button,select,input:not([type=checkbox]):not([type=file]):not([type=range]),a.btn,a.link,nav a')&&r.height<40&&!e.closest('p'))o.push('SMALL TAP '+Math.round(r.height)+' '+n(e));
if(e.children.length===0&&(e.innerText||'').trim()&&parseFloat(s.fontSize)<13)o.push('TINY '+s.fontSize+' '+n(e));}
const hit=(a,b)=>{a=document.querySelector(a);b=document.querySelector(b);if(!a||!b||!vis(a)||!vis(b))return;const q=document.createRange();q.selectNodeContents(b);const x=a.getBoundingClientRect(),y=q.getBoundingClientRect();if(x.width&&y.width&&x.left<y.right-2&&y.left<x.right-2&&x.top<y.bottom-2&&y.top<x.bottom-2)o.push('OVERLAP '+n(a)+' / '+n(b))};
if(scrollY===0){hit('#bar','.say h1');hit('#bar','#view h1');hit('.stage','.say:first-child p');hit('.stage','.go')}hit('.deal .close','.deal h2');
return [...new Set(o)]}"""
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    for name, w, h in SIZES:
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1200, reduced_motion='reduce')
        g = c.new_page()
        found = []
        for q in PAGES:
            page, _, tab = q.partition('*'); page, _, box = page.partition('+')
            g.goto('about:blank'); g.goto(U + '#' + page); g.evaluate('document.fonts.ready.then(() => 1)'); g.wait_for_timeout(300)
            if page == 'home' and tab:
                g.evaluate("scrollTo(0,document.body.scrollHeight)" if tab == 'end' else f"scrollTo(0,innerHeight*{tab})"); g.wait_for_timeout(300)
            elif tab:
                if tab == 'A6':
                    g.select_option('#as', 'A6')
                elif tab in ('payments', 'papers', 'settings'):
                    g.click('.tabs [data-t=more]'); g.click(f'#view [data-t={tab}]')
                else:
                    g.click(f'.tabs [data-t={tab}]')
            if box == 'told':
                g.select_option('#as', 'A6')
            for k in OPEN.get(box, ()):
                g.locator(k).first.evaluate('e => e.click()'); g.wait_for_timeout(120)
            g.wait_for_timeout(150)
            for x in g.evaluate(LOOK):
                found.append(f'#{q}  {x}')
        bad += len(found)
        print(('PASS ' if not found else 'FAIL ') + f'{name} {w} x {h}: {len(PAGES)} screens', flush=True)
        for x in found[:12]:
            print('       ', x[:150])
        c.close()
    b.close()
print(f'\nRESULT  {bad} problems on {len(SIZES)} devices x {len(PAGES)} screens')
sys.exit(1 if bad else 0)
