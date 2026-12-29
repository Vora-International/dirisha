import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for a in sys.argv[1:]:
        path,w,h,y,out=a.split(',')
        g=B.new_page(viewport=dict(width=int(w),height=int(h)),device_scale_factor=1); g.add_init_script("try{localStorage.setItem('dirisha-cookies','need')}catch{}")
        g.on('console',lambda m:print(m.type,m.text) if m.type in('error','warning') else 0); g.on('pageerror',lambda e:print('ERR',e))
        g.goto('http://127.0.0.1:4100'+path); g.wait_for_timeout(2300)
        if y=='full':
            H=g.evaluate('document.documentElement.scrollHeight')
            for k in range(0,H,int(h)//2): g.evaluate(f'scrollTo(0,{k})'); g.wait_for_timeout(120)
            g.wait_for_timeout(2600); g.evaluate('scrollTo(0,0)'); g.wait_for_timeout(700); g.screenshot(path=out,full_page=True)
        else:
            g.evaluate(f'scrollTo(0,{y})'); g.wait_for_timeout(2800 if int(y) else 300); g.screenshot(path=out)
        g.close()
