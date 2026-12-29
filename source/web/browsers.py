import time,sys,re,os,subprocess
from selenium import webdriver
src=open('test.py').read(); OVER=re.search(r'OVER="""(.*?)"""',src,re.S).group(1); PG=eval(re.search(r'PG=(\[.*?\])',src).group(1)); U='http://127.0.0.1:4100'
def ff():
    from selenium.webdriver.firefox.service import Service; from selenium.webdriver.firefox.options import Options
    o=Options(); o.binary_location='/tmp/ff/firefox/bin/FirefoxApp/firefox'; o.add_argument('-headless'); return webdriver.Firefox(options=o,service=Service('/tmp/ff/geckodriver/bin/geckodriver'))
def wk():
    from selenium.webdriver.webkitgtk.service import Service; from selenium.webdriver.webkitgtk.options import Options
    o=Options(); o.binary_location='/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation'); return webdriver.WebKitGTK(options=o,service=Service('/usr/bin/WebKitWebDriver'))
for n,mk in(('firefox',ff),('safari engine',wk)):
    d=mk(); ok=bad=0
    def T(a,c,x=''):
        global ok,bad
        if c: ok+=1
        else: bad+=1; print('FAIL',n,a,x)
    J=d.execute_script; css=lambda s:d.find_element('css selector',s)
    for w,h in((1440,900),(500,860)):
        d.set_window_size(w,h); d.get(U+'/'); J("localStorage.setItem('dirisha-cookies','need')")
        for u in PG:
            d.get(U+u); time.sleep(.5); o=J('return ('+OVER+')()'); T(f'{w} {u} fits',not o,o)
            T(f'{w} {u} style',J("return getComputedStyle(document.querySelector('.nav')).position")=='fixed' and J("return [...document.images].filter(i=>i.loading!='lazy'&&!i.naturalWidth).length")==0)
        d.get(U+'/'); time.sleep(2.2); d.save_screenshot(f'/tmp/ft/{n[0]}{w}a.png')
        J("document.querySelector('#january').scrollIntoView({behavior:'instant'})"); time.sleep(4.8)
        T(f'{w} 12 lit',J("return document.querySelectorAll('.win.on').length")==12,J("return document.querySelectorAll('.win.on').length")); J("document.querySelectorAll('.win')[3].click();document.querySelector('#s-go').click()"); time.sleep(.9); T(f'{w} 13 of 15',css('#n').text=='13 of 15',css('#n').text); d.save_screenshot(f'/tmp/ft/{n[0]}{w}b.png')
        J("const e=document.querySelector('#rent');e.value=200000;e.dispatchEvent(new Event('input',{bubbles:true}))"); T(f'{w} tax','15,000' in J("return document.querySelector('.res').textContent"))
        if w==500: J("scrollTo(0,0)"); time.sleep(.5); css('.menu').click(); [time.sleep(.2) for _ in range(20) if J("return document.querySelector('.nav').offsetHeight")<=300]; time.sleep(.5); T('menu',J("return document.querySelector('.nav').offsetHeight")>300); d.save_screenshot(f'/tmp/ft/{n[0]}{w}c.png')
        d.get(U+'/about'); J("document.querySelector('.links a:nth-child(3)').click()"); time.sleep(1.4); T(f'{w} moves',d.current_url.endswith('/questions'),d.current_url); T(f'{w} page visible',J("return getComputedStyle(document.querySelector('main')).opacity")=='1')
    print(n,ok,'passed',bad,'failed'); d.quit()
