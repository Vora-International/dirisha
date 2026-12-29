from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
INK,LAMP='#111111','#FFC533'
def make(wt=600,track=-22,variant='sq'):
    f=instantiateVariableFont(TTFont('/tmp/ft/node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2'),{'wght':wt}); gs,cm=f.getGlyphSet(),f.getBestCmap()
    def b(ch): p=BoundsPen(gs); gs[cm[ord(ch)]].draw(p); return p.bounds
    S=100/b('d')[3]; xh=b('x')[3]*S; t=(b('l')[2]-b('l')[0])*S
    W=(b('n')[2]-b('n')[0])*S*1.0+t*.35; top=100-xh; r={'sq':0,'soft':xh*.30}[variant]
    body=f'M{W-t:.2f} 0H{W:.2f}V100H0V{top+r:.2f}'+(f'Q0 {top:.2f} {r:.2f} {top:.2f}' if r else '')+f'H{W-t:.2f}Z'
    ww=W-2*t; wy=top+t*.95; wh=100-t*.95-wy; win=f'M{t:.2f} {wy:.2f}H{t+ww:.2f}V{wy+wh:.2f}H{t:.2f}Z'
    x=W+t*.95; P=[]; first=True
    for ch in 'irisha':
        g=gs[cm[ord(ch)]]; p=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.'))
        if first: x-=b(ch)[0]*S; first=False
        g.draw(TransformPen(p,(S,0,0,-S,x,100))); P.append(p.getCommands()); last=x; x+=(g.width+track)*S
    end=last+b('a')[2]*S; iy=100-b('i')[3]*S
    return body,win,''.join(P),end,W,min(0,iy)
D=make(500,-20,'sq')
def svg(kind='word',ink=INK,lamp=LAMP,pad=0,D=D):
    body,win,rest,end,W,top=D; w=end if kind=='word' else W
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad:.1f} {top-pad:.1f} {w+2*pad:.1f} {101-top+2*pad:.1f}">'+(f'<path d="{win}" fill="{lamp}" stroke="{lamp}"/>' if lamp else '')+f'<path fill-rule="evenodd" d="{body}{win}" fill="{ink}"/>'+(f'<path d="{rest}" fill="{ink}"/>' if kind=='word' else '')+'</svg>'
def icon(bg=INK,ink='#fff',lamp=LAMP,s=2.9,D=D):
    body,win,*_,W,_t=D; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="{bg}"/><g transform="translate({256-W*s/2:.1f} {256-50*s:.1f}) scale({s})"><path d="{win}" fill="{lamp}" stroke="{lamp}"/><path fill-rule="evenodd" d="{body}{win}" fill="{ink}"/></g></svg>'
if __name__=='__main__':
    from playwright.sync_api import sync_playwright
    cells=''.join(f'<div style="padding:50px;border:1px solid #eee"><div style="width:420px">{svg(D=d)}</div><div style="width:110px;margin:30px 0">{svg(D=d)}</div><div style="display:flex;gap:16px;align-items:end"><div style="width:110px">{icon(D=d)}</div><div style="width:110px">{icon("#FFC533",INK,"#fff",D=d)}</div><div style="width:34px">{svg("mark",D=d)}</div><div style="width:14px">{svg("mark",D=d)}</div></div></div>' for d in (make(600,-22,'sq'),make(600,-22,'soft'),make(500,-20,'sq'),make(500,-20,'soft')))
    open('/tmp/ft/l.html','w').write(f'<body style="margin:0;display:grid;grid-template-columns:1fr 1fr">{cells}')
    with sync_playwright() as p:
        B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=B.new_page(viewport={'width':1100,'height':860}); g.goto('file:///tmp/ft/l.html'); g.screenshot(path='/tmp/ft/l.png')
