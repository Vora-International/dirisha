# New photographs (made in Figma, business use allowed) sized for the web, and the small menu pictures
from PIL import Image,ImageOps
o=lambda f:Image.open(f'src/new/{f}.png').convert('RGB')
for f,q in(('walk',80),('keys',80),('dusk',80),('view',80)): o(f).save(f'img/{f}.webp',quality=q,method=6)
o('tap').resize((900,675),Image.LANCZOS).save('img/tap.webp',quality=80,method=6)
def m(n,i,c=(.5,.5)): ImageOps.fit(i,(176,124),Image.LANCZOS,centering=c).save(f'img/m-{n}.webp',quality=80)
m('home',Image.open('img/homes.webp').convert('RGB')); m('about',o('view').crop((420,0,1536,900))); m('questions',o('walk')); m('contact',o('keys').crop((240,300,980,830)))
for f in('gate','drawers','table'): o(f).save(f'img/{f}.webp',quality=80,method=6)
o('water').crop((60,90,960,800)).resize((760,600),Image.LANCZOS).save('img/water.webp',quality=82,method=6)
o('power').crop((180,120,830,633)).resize((760,600),Image.LANCZOS).save('img/power.webp',quality=82,method=6)
# one lit home, wide, for the bill card and the phone
i=Image.open('img/lit.webp').convert('RGB'); w,h=i.size; i.crop((int(w*.245),int(h*.47),int(w*.397),int(h*.70))).resize((640,545),Image.LANCZOS).save('img/b2.webp',quality=82,method=6)
# smaller copies for phones
for f in('noon','night'): Image.open(f'img/{f}.webp').resize((900,507),Image.LANCZOS).save(f'img/{f}-900.webp',quality=80,method=6)
for f in('water','power'): Image.open(f'img/{f}.webp').convert('RGB').resize((520,411),Image.LANCZOS).save(f'img/{f}.webp',quality=74,method=6)
# lighter copies: AVIF for the front page house (WebP stays for older phones), 900 wide for phones on the inside pages
for f,q in(('block-m',52),('block',58)): Image.open(f'img/{f}.webp').save(f'img/{f}.avif',quality=q,speed=2)
for f in('view','walk'): Image.open(f'img/{f}.webp').resize((900,600),Image.LANCZOS).save(f'img/{f}-900.webp',quality=74,method=6)
