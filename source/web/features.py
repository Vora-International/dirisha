# The real app on real-looking devices: the words, the look and the movement of the features page.
# The home page borrows some of its sections. Pictures: img/a-*.avif and .webp (drawn from live app screens with three.js)
import json
S=json.load(open('src/sizes.json'))
AR='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 13 13 3M5 3h8v8"/></svg>'
WA='https://wa.me/254789979124?text=Hello%2C%20I%20would%20like%20early%20access%20to%20Dirisha.%20My%20building%20is%20in%20__%20and%20has%20__%20homes.'
def body(img,contact,btn):
    def pic(n,a,first=False,c=''):
        w,h=S[n]; l='fetchpriority="high"' if first else 'loading="lazy" decoding="async"'
        return f'<picture{f" class={chr(34)}{c}{chr(34)} aria-hidden={chr(34)}true{chr(34)}" if c else ""}><source type="image/avif" srcset="{{{img}{n}.avif}}"><img src="{{{img}{n}.webp}}" alt="{a}" width="{w}" height="{h}" {l}></picture>'
    dev=lambda n,a,m='turn',first=False: f'<div class="dev"><div class="mv {m}">{pic(n,a,first)}</div></div>'
    cta=btn('Ask for early access',contact); w,h=S['set']; m,k=S['setm']
    both=f'<picture><source type="image/avif" media="(max-width:759px)" srcset="{{{img}setm.avif}}" width="{m}" height="{k}"><source media="(max-width:759px)" srcset="{{{img}setm.webp}}" width="{m}" height="{k}"><source type="image/avif" srcset="{{{img}set.avif}}"><img src="{{{img}set.webp}}" alt="Dirisha open on a phone, a laptop and a tablet" width="{w}" height="{h}" loading="lazy" decoding="async"></picture>'
    return [x if x.startswith('<section') else '<section'+x for x in f'''<section class="fx f-top"><div class="f-in"><div class="f-say"><h1><span id="day">It is the 5th.</span> Do you know who has paid?</h1><p>Open Dirisha and look at your building. A lit window has paid. A dark one has not.</p>{cta}</div><div class="f-crop">{dev('hero','Dirisha on a phone: 8 of 14 homes have paid, with lit and dark windows','lift',True)}</div></div></section>
<section class="fx f-two f-night">{pic('night','',c='f-bg')}<div class="f-in"><div class="f-say"><h2>Tap the dark window.</h2><p>Ruth, home C4, KSh 40,076. You see who lives there and how much is left, and you can call her from the same place.</p></div>{dev('window','Home C4 opened on a phone: Ruth Wambui, KSh 40,076 not paid, with Call and Mark as paid','turn2')}</div></section>
<section class="fx f-two f-flip"><div class="f-in"><div class="f-say"><h2>Stop typing that message again.</h2><p class="f-old"><s>Hi James, sorry to bother you again</s></p><p>One tap reminds everyone who still owes you. The people who have paid hear nothing.</p></div>{dev('owing','A phone after one tap: 6 reminders are on the way')}</div></section>
<section class="fx f-two f-sage"><div class="f-in"><div class="f-say"><h2>No network behind the block? Keep reading.</h2><p>Your caretaker types the meter number on his phone. With no internet it is kept there, and it sends itself when the network is back.</p></div>{dev('offline','Reading a water meter with no internet. The reading waits on the phone','turn2')}</div></section>
<section class="fx f-two f-flip f-sun"><div class="f-in"><div class="f-say"><h2>“Why is my bill so high?”</h2><p>Now they can check it themselves. Rent, water and electricity are on one bill, with the units and the price of each.</p></div><div class="f-pair"><div class="mv drop">{pic('receipt','The paper receipt for the same month')}</div>{dev('bill','The same bill on a phone, with 7 units of water and 44 units of electricity')}</div></div></section>
<section class="fx f-all"><div class="f-in"><div class="f-say"><h2>Your phone at the gate. Your laptop for the books.</h2><p>It is made for the phone first, and it opens on your tablet and laptop with the same login. There is nothing to install.</p></div></div><div class="f-wide"><div class="pan">{both}</div></div></section>
<section class="fx f-who"><div class="f-in"><h2>Everyone sees only their part.</h2><div class="row">
<figure><figcaption><b>You</b>See every building, every home and all the money. Remind, record and report.</figcaption><div class="mv s1">{pic('you','What the landlord sees: the whole building and the money')}</div></figure>
<figure><figcaption><b>Your caretaker</b>Reads the meters and fixes the repairs. Never sees the amounts.</figcaption><div class="mv s2">{pic('care','What the caretaker sees: 11 meters left to read')}</div></figure>
<figure><figcaption><b>Your tenant</b>Sees their own bill and receipts, and reports what is broken.</figcaption><div class="mv s3">{pic('tenant','What the tenant sees: January rent is all paid')}</div></figure></div></div></section>
<section class="fx f-ink"><div class="f-in"><div class="f-say"><h2>The month, ready for your accountant.</h2><p>What you billed, what came in, what is late and what is left after costs. Take it as an Excel file or a PDF.</p></div></div><div class="f-wide"><div class="pan lap">{pic('laptop','The reports page on a laptop, with the money collected each month')}</div></div></section>
<section class="fx f-end"><div class="f-in"><div class="f-say"><h2>Be calm on the next 5th.</h2><p>We are opening with a few landlords first. Tell us where your building is and how many homes it has. We will write back on WhatsApp.</p><div class="f-go">{cta}<a href="{WA}" target="_blank" rel="noopener">WhatsApp 0789 979 124</a></div></div></div></section>'''.split('\n<section')]
CSS='''
.fx{--fi:#14181c;--fs:#565c61;--fy:#ffc533;position:relative;color:var(--fi);overflow:clip;background:#f1f2ee}
.fx *{box-sizing:border-box;min-width:0}.fx img{display:block;width:100%;height:auto}
.fx h1,.fx h2{margin:0;font-weight:500;letter-spacing:-.05em;word-spacing:.05em;line-height:1;text-wrap:balance}.fx h1{font-size:clamp(50px,13.4vw,108px)}.fx h2{font-size:clamp(42px,11vw,82px)}
.fx p{margin:20px 0 0;max-width:29em;font-size:clamp(18px,4.7vw,21px);line-height:1.5;color:var(--fs);text-wrap:pretty}
.fx .btn{margin-top:30px;min-height:64px;padding:6px 6px 6px 28px;font-size:18px;font-weight:600;gap:clamp(12px,4vw,20px);transition:transform .16s cubic-bezier(.23,1,.32,1)}.fx .btn i{width:52px;height:52px}.fx .btn:active{transform:scale(.97)}
.f-in{position:relative;max-width:1180px;margin:0 auto;padding:clamp(72px,15vw,140px) 22px}
#day{display:block;white-space:nowrap}
.dev{position:relative;width:min(80vw,345px);margin:0 auto;perspective:1500px}.dev::before{content:"";position:absolute;inset:16% -16% -7% 2%;background:radial-gradient(closest-side,#0b12205c,#0b12202b 55%,#0b122000)}
.mv{position:relative;will-change:transform;animation:1s linear -.5s both paused}
.turn{animation-name:turn}.turn2{animation-name:turn2}.lift{animation-name:lift}.drop{animation-name:drop}.s1{animation-name:s1}.s2{animation-name:s2}.s3{animation-name:s3}
@supports(animation-timeline:view()){.mv{animation-duration:auto;animation-delay:0s;animation-play-state:running;animation-timeline:view()}.lift{animation-timeline:scroll();animation-range:0 90vh}}
@keyframes turn{from{transform:translate3d(0,70px,0) rotateY(16deg) rotateX(6deg)}to{transform:translate3d(0,-60px,0) rotateY(-10deg) rotateX(-4deg)}}
@keyframes turn2{from{transform:translate3d(0,70px,0) rotateY(-16deg) rotateX(6deg)}to{transform:translate3d(0,-60px,0) rotateY(10deg) rotateX(-4deg)}}
@keyframes lift{from{transform:none}to{transform:translate3d(0,-90px,0) rotateY(12deg)}}
@keyframes drop{from{transform:translate3d(0,-30px,0) rotate(-3deg)}to{transform:translate3d(0,60px,0) rotate(-9deg)}}
@keyframes s1{from{transform:translate3d(0,60px,0) rotate(2deg)}to{transform:translate3d(0,-50px,0) rotate(-1deg)}}
@keyframes s2{from{transform:translate3d(0,-20px,0)}to{transform:translate3d(0,26px,0)}}
@keyframes s3{from{transform:translate3d(0,80px,0) rotate(-3deg)}to{transform:translate3d(0,-70px,0) rotate(1deg)}}
.f-top{background:linear-gradient(#ffe7a3,#ffc533 72%)}.f-top p,.f-sun p,.f-end p{color:#4b3c10}.f-top .f-in{display:grid;gap:44px;padding-top:clamp(28px,7vw,70px);padding-bottom:0}.f-crop{height:min(140vw,640px)}
.f-night{background:#14181c;color:#fff}.f-night p,.f-ink p{color:#d3d7dc}.f-bg{position:absolute;inset:0;opacity:.62;-webkit-mask:linear-gradient(#0000,#000 45%,#000 70%,#0000);mask:linear-gradient(#0000,#000 45%,#000 70%,#0000)}.f-bg img{height:100%!important;object-fit:cover;object-position:60% 40%}
.f-two .f-in{display:grid;gap:60px}.f-old{margin-bottom:-8px!important}.f-old s{color:#656b69;text-decoration-thickness:2px}
.f-sage{background:#e0e4da}.f-sun{background:var(--fy)}
.f-pair{position:relative}.f-pair .drop{position:absolute;left:calc(50% - min(49vw,300px));top:9%;width:min(66vw,310px);filter:drop-shadow(0 24px 26px #3d2c0045)}.f-pair .dev{left:min(9vw,70px)}
.f-all{background:linear-gradient(#f1f2ee,#dbe3e8)}.f-all .f-in,.f-ink .f-in{padding-bottom:20px}.f-wide{padding-bottom:clamp(60px,12vw,120px)}.pan{width:100%;padding:0 6px}
.f-who{background:#fff}.row{display:grid;gap:84px;margin-top:56px}.row figure{margin:0;width:min(100%,360px);margin-inline:auto}.row .mv{width:82%;margin:32px auto 0}.row figcaption{font-size:clamp(18px,4.7vw,20px);line-height:1.45;color:var(--fs)}.row b{display:block;margin-bottom:6px;color:var(--fi);font-weight:500;font-size:clamp(32px,8.6vw,36px);line-height:1.1;letter-spacing:-.04em}
.f-ink{background:#14181c;color:#fff}
.f-end{background:linear-gradient(#ffc533,#ffe7a3)}.f-go{display:flex;flex-wrap:wrap;gap:0 28px;align-items:center}.f-go>a:last-child{margin-top:30px;padding:14px 0;color:inherit;font-weight:600;text-underline-offset:4px}
@media(max-width:360px){.fx .btn{padding-left:20px;font-size:17px}}
@media(min-width:760px){.fx h1{font-size:clamp(50px,8.2vw,108px)}.fx h2{font-size:clamp(42px,6.2vw,82px)}
.f-crop{height:690px}.f-top .f-in{grid-template-columns:1.3fr 1fr;align-items:end;gap:20px}.f-top .f-say{padding-bottom:110px}.f-top .dev{width:370px}
.f-two .f-in{grid-template-columns:1fr 1fr;align-items:center;gap:50px}.f-two.f-flip .f-say{order:2}
.pan{width:min(1240px,94vw);margin:0 auto}.pan.lap{width:min(1120px,88vw)}}
@media(min-width:760px){.row{grid-template-columns:repeat(3,1fr);gap:5vw;margin-top:70px}.row figure{width:100%}.row .mv{width:min(100%,310px);margin:44px 0 0}.row b{font-size:32px}.row figcaption{min-height:150px;font-size:18px}
.f-pair .drop{left:-34px;width:330px}.f-pair .dev{left:104px;width:320px}.f-bg{-webkit-mask:linear-gradient(90deg,#0000 22%,#000 62%);mask:linear-gradient(90deg,#0000 22%,#000 62%)}}
@media(prefers-reduced-motion:reduce){.mv{animation:none!important}}
'''
JS='''(function(d){
 // today's day, in Kenya. Without this script the page still says "It is the 5th."
 try{var n=+new Intl.DateTimeFormat('en',{day:'numeric',timeZone:'Africa/Nairobi'}).format(new Date()),e=d.getElementById('day');
 if(e&&n>0)e.textContent='It is the '+n+(n%10==1&&n!=11?'st':n%10==2&&n!=12?'nd':n%10==3&&n!=13?'rd':'th')+'.'}catch(x){}
 // newer phones move the pictures by themselves. Older ones get the same movement from here
 if(!d.getAnimations||CSS.supports('animation-timeline:view()')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 var on=new Set,wait=0,go=function(){wait=0;on.forEach(function(x){var a=x.m.getAnimations()[0];if(!a)return;var r=x.box.getBoundingClientRect(),v=innerHeight,p=x.top?scrollY/(v*.9):(v-r.top)/(v+r.height);p=(p-x.a)/(x.b-x.a);a.currentTime=Math.max(0,Math.min(1,p))*1000-500})},ask=function(){wait=wait||requestAnimationFrame(go)};
 var io=new IntersectionObserver(function(l){l.forEach(function(q){q.target._m.forEach(function(x){q.isIntersecting?on.add(x):on.delete(x)})});ask()},{rootMargin:'20%'});
 d.querySelectorAll('.mv').forEach(function(m){var c=m.classList,b=m.parentNode;(b._m=b._m||[]).push({m:m,box:b,top:c.contains('lift'),a:0,b:1});io.observe(b)});
 addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask)
})(document)'''
# how these sections sit inside this website: rounded cards like the rest, and the real app on a phone beside the building
CSS+='''
.fx{margin:10px;padding:0;border-radius:var(--r)}.fx .btn{letter-spacing:-.01em}
.f-top .f-in{padding-top:clamp(112px,13vw,150px)}
.s-phone{position:absolute;right:clamp(28px,5cqw,90px);bottom:-7cqh;width:min(25cqw,42cqh);perspective:1500px;animation:rise .7s .1s var(--ease) both}.stage .lead{z-index:2;animation-delay:.1s}.s-phone img{width:100%;height:auto;filter:drop-shadow(0 26px 34px #0b122059)}
@media(min-width:901px){.stage>div{--nw:min(61cqw,150cqh)}.word{left:35.5%}}
@media(max-width:900px){.s-phone{right:auto;bottom:auto;left:50%;top:calc(var(--roof) + 3cqh);width:min(70cqw,50cqh);margin-left:max(-35cqw,-25cqh)}
/* on a phone the words sit in one small bar, so the app behind it can be seen */
.stage .lead{display:flex;align-items:center;justify-content:space-between;gap:12px;left:12px;right:12px;bottom:12px;width:auto;max-width:460px;margin-inline:auto;padding:7px 7px 7px 22px;border-radius:99px;background:#fff;box-shadow:0 14px 34px -10px #0b122066}.stage .lead h1{margin:0;font-size:clamp(16px,4.7vw,20px);line-height:1.15;letter-spacing:-.03em;max-width:9.5em}.stage .lead p,.lead .long{display:none}.stage .lead .btn{min-height:54px;padding:5px 5px 5px 18px;font-size:16px;gap:10px;flex:none}.stage .lead .btn i{width:44px;height:44px}.lead .short::first-letter{text-transform:uppercase}.lead .short{display:inline-block}}
'''
