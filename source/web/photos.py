# New photographs (made in Figma, business use allowed) sized for the web, and the small menu pictures
from PIL import Image,ImageOps
o=lambda f:Image.open(f'src/new/{f}.png').convert('RGB')
for f,q in(('walk',80),('keys',80),('dusk',80),('view',80)): o(f).save(f'img/{f}.webp',quality=q,method=6)
o('tap').resize((900,675),Image.LANCZOS).save('img/tap.webp',quality=80,method=6)
def m(n,i,c=(.5,.5)): ImageOps.fit(i,(176,124),Image.LANCZOS,centering=c).save(f'img/m-{n}.webp',quality=80)
m('home',Image.open('img/homes.webp').convert('RGB')); m('about',o('view').crop((420,0,1536,900))); m('questions',o('walk')); m('contact',o('keys').crop((240,300,980,830)))
