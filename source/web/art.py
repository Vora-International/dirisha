import sys; sys.path.insert(0,'..'); import logo2 as L
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for s in(180,512):
        g=B.new_page(viewport=dict(width=s,height=s)); g.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{s}px}}</style>'+L.icon(bg='#ffffff',ink='#111111',lamp='#FFC533')); g.screenshot(path=f'src/icon-{s}.png')
    g=B.new_page(viewport=dict(width=1200,height=630)); g.add_init_script("try{localStorage.setItem('dirisha-cookies','need')}catch{}"); g.goto('http://127.0.0.1:4100/'); g.add_style_tag(url='') if 0 else None
    g.evaluate("""()=>{const s=document.querySelector('.stage');s.style.cssText='margin:0;height:630px;min-height:0;border-radius:0';s.firstElementChild.style.setProperty('--roof','56cqh');document.querySelector('.nav').style.display='none';document.querySelectorAll('.card').forEach(e=>e.style.display='none')}"""); g.wait_for_timeout(2200); g.screenshot(path='src/og.png')
