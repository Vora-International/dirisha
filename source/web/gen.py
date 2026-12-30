# Builds the site twice: site/ for the web (clean addresses), preview/ for the private preview (plain files)
import sys,re,os,shutil,json,html,urllib.parse
sys.path.insert(0,'..'); import logo2 as L
URL='https://dirisha.vorainternational.com'; TEL='0789 979 124'; DAY='30 December 2026'
MAIL='dirisha@vorainternational.com'
WA='https://wa.me/254789979124?text='+urllib.parse.quote('Hello, I would like early access to Dirisha. My building is in __ and has __ homes.')
LOGO=L.svg().replace('<svg','<svg aria-hidden="true"')
WORD=L.svg(ink='#fff').replace('<svg','<svg aria-hidden="true"')
AR='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 13 13 3M5 3h8v8"/></svg>'
def btn(t,h,c='',ext=False): return f'<a class="btn {c}" href="{h}"'+(' target="_blank" rel="noopener"' if ext else '')+f'>{t}<i>{AR}{AR}</i></a>'
NAV=[('Home','{/}'),('About','{/about}'),('Questions','{/questions}')]
LEGAL=[('Privacy','privacy'),('Terms','terms'),('Refunds','refunds'),('Cookies','cookies'),('Tenant information','tenant-information')]
def img(n,alt,w=1872,h=1248,extra=''): return f'<img class="p-{n}" src="{{img/{n}.webp}}" width="{w}" height="{h}" alt="{alt}" {extra or "loading=lazy decoding=async"}>'
def page(slug,title,desc,main,cur='',cls='',ld=None,search='',call=True,og='og.png'):
    path='/' if slug=='index' else '/'+slug
    act=lambda h:' aria-current="page"' if h==cur else ''
    links=''.join(f'<a href="{h}"{act(h)}>{t}</a>' for t,h in NAV)
    org={"@context":"https://schema.org","@type":"Organization","name":"Dirisha","url":URL+"/","logo":URL+"/icon-512.png","telephone":"+254789979124","email":MAIL,"areaServed":"KE","address":{"@type":"PostalAddress","addressLocality":"Nairobi","addressCountry":"KE"},"contactPoint":{"@type":"ContactPoint","contactType":"customer support","telephone":"+254789979124","areaServed":"KE"}}
    lds=[org,{"@context":"https://schema.org","@type":{'about':'AboutPage','contact':'ContactPage'}.get(slug,'WebPage'),"@id":URL+path+'#page',"url":URL+path,"name":html.unescape(title),"description":desc,"inLanguage":"en-KE","datePublished":"2026-12-30","dateModified":"2026-12-30","isPartOf":{"@type":"WebSite","name":"Dirisha","url":URL+'/'},"primaryImageOfPage":URL+'/og.png'}]+(ld or [])
    C='''<section class="call show" aria-labelledby="call"><div><h2 id="call">We are opening with a few landlords first.</h2><p>Tell us where your building is and how many homes it has. We will write back on WhatsApp.</p>'''+btn('Ask for early access','{/contact}')+'</div>'+(img('model','A small white model of an apartment block with warm yellow light in some windows') if slug=='index' else img('dusk','Balconies with plants and washing in the evening, warm light behind the curtains',1536,1024))+'</section>' if call else ''
    if slug!='index': C=C.replace('class="call show"','class="call eve show"')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
{f'<meta name="claude:search" content="{search}">' if search else ''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{desc}">
<link rel="canonical" href="{URL}{path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Dirisha"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{URL}{path}"><meta property="og:image" content="{URL}/{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="{{icon.svg}}" type="image/svg+xml"><link rel="apple-touch-icon" href="{{icon-180.png}}"><link rel="manifest" href="{{site.webmanifest}}">
<link rel="preload" href="{{instrument.woff2}}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{{site.css}}">
{''.join('<script type="application/ld+json">'+json.dumps(x,ensure_ascii=False)+'</script>' for x in lds)}
</head>
<body class="{cls}">
<a class="skip" href="#main">Go to the page</a>
<header class="nav"><div class="bar"><a class="logo" href="{{/}}" aria-label="Dirisha, home">{LOGO}</a>
<nav class="links" aria-label="Main"><i></i><span>{links}</span></nav>
{btn('Early access','{/contact}')}<button class="menu" type="button" aria-expanded="false" aria-controls="sheet">Menu<i></i></button></div>
<div class="sheet" id="sheet"><div><ul>{''.join(f'<li><a href="{h}"{act(h)}>{t}<img src="{{img/m-{m}.webp}}" width="176" height="124" alt="" loading="lazy" decoding="async"></a></li>' for (t,h),m in zip(NAV+[('Early access','{/contact}')],('home','about','questions','contact')))}</ul><p>WhatsApp <a href="{WA}" target="_blank" rel="noopener">{TEL}</a></p></div></div></header>
<main id="main" tabindex="-1">
{main}
{C}
</main>
<footer><div class="cols"><div><p>Rent software for landlords in Kenya. Dirisha means window in Swahili.</p></div>
<div><h2>Dirisha</h2><ul>{''.join(f'<li><a href="{h}">{t}</a></li>' for t,h in NAV)}</ul></div>
<div><h2>Legal</h2><ul>{''.join(f'<li><a href="{{/{h}}}">{t}</a></li>' for t,h in LEGAL)}<li><button type="button" data-ck>Cookie choice</button></li></ul></div>
<div><h2>Talk to us</h2><ul><li><a href="{{/contact}}">Early access</a></li><li><a href="{WA}" target="_blank" rel="noopener">WhatsApp</a></li><li><a href="tel:+254789979124">{TEL}</a></li><li><a href="mailto:{MAIL}">Email</a></li></ul></div></div>
<div class="base"><span>© 2026 Dirisha. <a href="https://vorainternational.com" target="_blank" rel="noopener">Made by Vora</a></span></div>
<a class="big" href="#main" aria-label="Back to the top" tabindex="-1">{LOGO}</a></footer>
<div class="ck away" hidden role="dialog" aria-labelledby="ckh"><h2 id="ckh">Cookies</h2>We save only this choice. May we count visits? <a href="{{/cookies}}">About cookies</a><div><button type="button" value="need">Only needed</button><button type="button" value="all">Allow counting</button></div></div>
<script src="{{site.js}}" defer></script>
</body>
</html>'''
# ------------------------------------------------------------------ words
QA=[('Does the rent pass through Dirisha?','The rent goes from the tenant to your own paybill, till or bank account, the same way as today. Dirisha keeps the record of it.'),
('What can I do when Dirisha opens?','Add your homes and tenants, enter the water and electricity readings, send one invoice for everything, mark it as paid and send the receipt. Matching payments, reminders, repairs and the tax figure come after that, one at a time.'),
('How are water and electricity worked out?','You or your caretaker enter the reading for each home, with a photo of the meter. Dirisha takes away last month’s reading and multiplies the units by the price you set.'),
('Do my tenants need an app?','Tenants get their invoice and receipt on WhatsApp. They have nothing to install.'),
('Does Dirisha send my figures to KRA?','Only if you ask for it. Dirisha shows the month’s figure, and you file it yourself. A link to eRITS, KRA’s system for landlords, is planned as an option that you switch on.'),
('How many homes do I need?','One is enough. The first version suits a landlord or caretaker with up to about a hundred homes.'),
('What will it cost?','The price is set before opening and will be on this page. Asking for early access is free.'),
('Who can see my list?','You, and the people you add, such as a caretaker. A tenant sees only their own home and receipts.'),
('Can I bring my list from a notebook or Excel?','Yes. Send us a photo or the file during early access and we will help you put it in.'),
('Can I take my records with me?','Yes. The list and the receipts are yours. You can ask for a copy as a spreadsheet at any time.')]
qa=lambda q:''.join(f'<details><summary>{a}</summary><p>{b}</p></details>' for a,b in q)
SZ={'pad':(1024,800),'homes':(1100,720)}
AL={'pad':'A rent receipt for KSh 18,500 on a pad of paper','homes':'The top floor of a cream apartment block in the morning sun','tag':'A brass door key with a yellow tag marked B2','receipt':'A rent receipt for KSh 18,500 on a pad of paper, beside two black pens','house':'A small white clay house with a yellow doorway','phone':'A phone showing the January rent list, beside a key with a yellow tag','key':'A brass door key with a yellow leather tag'}
P={}
ALT2={'water':'A brass water meter that reads 482','power':'An electricity meter that reads 1,936','b2':'The lit window of home B2 at night','window':'A lit window','january':'The building at night, twelve of fifteen windows lit'}
PIC=lambda n,w,h,c='':f'<img class="pic-in" src="{{img/{n}.webp}}" width="{w}" height="{h}" alt="{ALT2[n]}" loading="lazy" decoding="async">'
BEATS=[('Read the meter.','Enter the number for water and electricity. Add a photo, so nobody has to argue about it later.'),
('The bill writes itself.','Last month is taken away, your price is added, and rent joins them on one page.'),
('Send it once.','Rent, water and electricity reach the tenant in one message on WhatsApp.'),
('Paid. Receipt done.','The window lights up, the month adds up, and the receipt is on its way.')]
def meter(n,t,a,b,u): return f'<div class="mt"><div class="shot">{PIC(n,520,411)}</div><div class="mr"><p>{t}<small>Last month {a}</small></p><strong>{b}</strong></div><p class="mu">{u}</p></div>'
SCREENS=['<header><small>Home B2</small><p class="h4">Readings</p></header>'+meter('water','Water','476','482','6 units used')+meter('power','Electricity','1,894','1,936','42 units used')+'<span class="go">Make the bill</span>',
'<header><small>Home B2, January</small><p class="h4 sum">KSh <span id="run-n">20,576</span></p></header><dl><div><dt>Rent</dt><dd>18,500</dd></div><div><dt>Water<small>6 units at 150</small></dt><dd>900</dd></div><div><dt>Electricity<small>42 units at 28</small></dt><dd>1,176</dd></div><div class="tot"><dt>Total</dt><dd>20,576</dd></div></dl><div class="uses"><p>Water used<small>Units each month</small></p><div class="bars"><i class="u5">5<small>Oct</small></i><i class="u7">7<small>Nov</small></i><i class="u6">6<small>Dec</small></i><i class="u6 now">6<small>Jan</small></i></div></div><span class="go">Send to Mercy</span>',
'<header class="chat"><span class="face">MA</span><p class="h4">Mercy Achieng<small>Home B2</small></p></header><div class="talkbox"><div class="msg">Hello Mercy, your bill for January is ready. It is KSh 20,576 and is due on 5 January.<small>08:12</small></div><div class="msg file"><div class="mini">'+LOGO+'<strong>KSh 20,576</strong><span>Rent<em>18,500</em></span><span>Water<em>900</em></span><span>Electricity<em>1,176</em></span></div><p>Invoice B2 January<small>PDF</small></p></div><div class="msg in">Thank you, paying now.<small>08:20</small></div></div>',
'<div class="glow">'+"{PIC('b2',640,545)}"+'</div><header><small>Home B2</small><p class="h4">Paid</p></header><dl><div><dt>Amount</dt><dd>KSh 20,576</dd></div><div><dt>When</dt><dd>3 January, 08:24</dd></div><div><dt>How</dt><dd>M-Pesa</dd></div><div><dt>Receipt</dt><dd>0148, sent</dd></div></dl><div class="month2"><p>January<small>12 of 15 paid</small></p>'+PIC('january',720,405)+'</div>']
SCREENS[3]=SCREENS[3].replace("{PIC('b2',640,545)}",PIC('b2',640,545))
ONE='<section class="one" id="one-bill"><div class="hail show"><h2>Rent, water and electricity.<br><em>One bill.</em></h2><p>The caretaker reads the meters once. Every home gets one clear invoice, and one receipt when it is paid.</p></div><div class="run"><div class="stage2"><div class="beats">'+''.join(f'<button type="button" class="beat" aria-pressed="{"true" if i==0 else "false"}"><strong>{t}</strong><span>{d}</span></button>' for i,(t,d) in enumerate(BEATS))+'</div><div class="phone" data-s="0" aria-hidden="true"><i class="cast"></i>'+'<i class="rim"></i>'*12+'<div class="front"><div class="glass num"><div class="bar2"><span id="clock">08:10</span><i class="sig"><i></i><i></i><i></i><i></i></i></div>'+''.join(f'<div class="scr" data-i="{i}">{x}</div>' for i,x in enumerate(SCREENS))+'</div></div></div></div></div></section>'
LINES=[('Rent','January 2027','','','18,500'),('Water','476 to 482','6','150','900'),('Electricity','1,894 to 1,936','42','28','1,176')]
C39={'*':'nwnnwnwnn','R':'wnnnnnwwn','C':'wnwnnwnnn','T':'nnnnwnwwn','-':'nwnnnnwnw','0':'nnnwwnwnn','1':'wnnwnnnnw','4':'nnnwwnnnw','8':'wnnwnnwnn'}
def bar39(t):   # Code 39: any shop scanner reads the receipt number
    x=0; o=''
    for ch in '*'+t+'*':
        for i,k in enumerate(C39[ch]):
            w=3 if k=='w' else 1
            if i%2==0: o+=f'M{x} 0h{w}v24h-{w}z'
            x+=w
        x+=1
    return f'<svg class="bars39" viewBox="0 0 {x-1} 24" preserveAspectRatio="none" shape-rendering="crispEdges"><path d="{o}"/></svg>'
def paper(kind,facts,left,right,tail): return f'<div class="doc num{" till" if kind=="Receipt" else ""}" aria-hidden="true"><div class="dh">{LOGO}<p class="kind">{kind}</p></div><div class="facts">'+''.join(f'<p><small>{a}</small>{b}</p>' for a,b in facts)+f'</div><div class="who"><p><small>{left[0]}</small><strong>{left[1]}</strong>{left[2]}</p><p><small>{right[0]}</small><strong>{right[1]}</strong>{right[2]}</p></div><table><thead><tr><th>Item</th><th>Units</th><th>Price</th><th>KSh</th></tr></thead><tbody>'+''.join(f'<tr><td>{n}<small>{d}</small></td><td>{u}</td><td>{p}</td><td>{k}</td></tr>' for n,d,u,p,k in LINES)+f'</tbody></table>{tail}</div>'
OWNER='Jacaranda Court<br>Magadi Road, Ongata Rongai<br>0700 000 000'
DOCS='<div class="two docs"><div class="tile show"><div><h3>An invoice they can check</h3><p>Every reading and every price is on the page.</p></div>'+paper('Invoice',[('Number','INV-0148'),('Date','1 Jan 2027'),('Due','5 Jan 2027')],('From','Peter Njoroge',OWNER),('To','Mercy Achieng','Home B2, first floor<br>0700 000 000'),'<div class="sum"><p><span>This month</span>20,576</p><p><span>Brought forward</span>0</p><p class="all"><span>Total to pay</span>KSh 20,576</p></div><div class="pay"><p><small>Pay by M-Pesa</small>Paybill 000 000<br>Account B2</p><p><small>Or by bank</small>Account name Jacaranda Court<br>Reference B2</p></div><p class="thanks">Please pay by the 5th. Questions about a reading? The meter photos are attached.</p>')+'</div><div class="tile dark show"><div><h3>A receipt that ends the question</h3><p>Sent the moment you mark it as paid.</p></div>'+paper('Receipt',[('Number','RCT-0148'),('Date','3 Jan 2027'),('For invoice','INV-0148')],('Received by','Peter Njoroge',OWNER),('Received from','Mercy Achieng','Home B2, first floor<br>0700 000 000'),'<div class="sum"><p><span>Total</span>20,576</p><p><span>Paid</span>20,576</p><p class="all"><span>Balance</span>KSh 0</p><div class="stamp"><i>Paid</i><em>3 Jan 2027</em></div></div><div class="pay"><p><small>Amount in words</small>Twenty thousand, five hundred and seventy-six shillings</p><p><small>How it was paid</small>M-Pesa, code XXXXXXXXXX<br>3 January 2027, 08:24</p></div>'+bar39('RCT-0148')+'')+'</div></div>'
WIN='<img class="pic-in" src="{img/window.webp}" width="176" height="162" alt="A lit window" loading="lazy" decoding="async">'
TAP=img('tap','A dripping kitchen tap',900,675)
# Payment names. Put a company's own logo file in src/pay (mpesa.svg, airtel-money.svg, card.svg, bank.svg) and it is used here; no file, plain name.
PAY=[('mpesa','M-Pesa'),('airtel-money','Airtel Money'),('card','Card'),('bank','Bank')]
def payname(f,t):
    for e in('svg','png','webp'):
        if os.path.exists(f'src/pay/{f}.{e}'): shutil.copy(f'src/pay/{f}.{e}',f'img/pay-{f}.{e}'); return f'<li><img src="{{img/pay-{f}.{e}}}" alt="{t}" height="26"></li>'
    return f'<li>{t}</li>'
pays='<ul class="pays">'+''.join(payname(*x) for x in PAY)+'</ul>'
FOLD=[('Payments','Each payment finds the right home by its number. M-Pesa first, then Airtel Money, card and bank.','<div class="note"><small>Paybill payment</small><b class="num">KSh 18,500</b><dl class="num"><div><dt>Account</dt><dd>B3</dd></div><div><dt>From</dt><dd>0712 *** 480</dd></div></dl></div><div class="note lit">{WIN}<span>Home B3, Daniel Kiprop</span><b>Paid</b></div>'),
('Reminders','On the day you choose, the message is ready with the name and the balance. You read it, then send.','<div class="note says">Hello James, the January rent for home A4 is KSh 18,500. It is due on 5 January. Thank you.</div><div class="note row"><span>To James Kariuki</span><span class="go">Send</span></div>'),
('Repairs','Tenants send a photo. The cost stays with the home it belongs to.','{TAP}<div class="note"><small>Home C2</small><b>Kitchen tap</b><dl class="num"><div><dt>Reported</dt><dd>8 January</dd></div><div><dt>Repaired</dt><dd>9 January</dd></div><div><dt>Plumber</dt><dd>KSh 1,200</dd></div></dl></div>'),
('Rental tax','The month’s figure for KRA, worked out from what came in. Linking to KRA is your choice.','<div class="note"><small>January, for KRA</small><b class="num">KSh 17,213</b><dl class="num"><div><dt>Rent received</dt><dd>KSh 229,500</dd></div><div><dt>Rate</dt><dd>7.5%</dd></div><div><dt>Pay by</dt><dd>20 February</dd></div></dl></div>')]
folds='<div class="folds">'+''.join(f'<details name="next"{" open" if i==0 else ""}><summary>{t}</summary><div class="fold"><div><p>{d}</p>{pays if i==0 else ""}</div><div class="pane" aria-hidden="true">{v.replace("{WIN}",WIN).replace("{TAP}",TAP)}</div></div></details>' for i,(t,d,v) in enumerate(FOLD))+'</div>'
dots=''.join(f'<i{" class=on" if i not in(3,7,11) else ""}></i>' for i in range(15))
P['index']=page('index','Dirisha | Rent software for landlords in Kenya','Rent, water and electricity on one bill. See which homes have paid and send the receipt on WhatsApp. For landlords in Kenya.',f'''
<section class="stage" aria-label="Dirisha" style-pad><div>
<div class="word">{WORD}</div>
<picture><source type="image/avif" media="(max-width:700px)" srcset="{{img/block-m.avif}}"><source type="image/avif" srcset="{{img/block.avif}}"><source media="(max-width:700px)" srcset="{{img/block-m.webp}}"><img class="block" src="{{img/block.webp}}" width="1872" height="1018" alt="A cream apartment block with fifteen windows under a clear blue sky" fetchpriority="high"></picture>
<div class="card lead" data-lead><h1>Know who has paid the rent.</h1><p>Rent, water and electricity for every home, on one bill and in one list on your phone.</p>{btn('Ask for early access','{/contact}')}</div>
<div class="card month num" aria-hidden="true"><p><b>Home B2</b><span>Paid</span></p>{img('b2','The lit window of home B2 at night',640,545)}<dl><div><dt>Rent</dt><dd>18,500</dd></div><div><dt>Water, 6 units</dt><dd>900</dd></div><div><dt>Electricity, 42 units</dt><dd>1,176</dd></div><div><dt>January</dt><dd>KSh 20,576</dd></div></dl></div>
</div></section>
<section class="gap" id="what"><p class="say show">Dirisha is rent software for landlords in Kenya. <em class="br">It keeps every home in one list and works out rent, water, electricity or any other bill on one invoice. It sends the invoice and the receipt on WhatsApp, and shows who has paid and who is due.</em> <em class="br">The money goes straight to your own paybill, till or bank.</em></p></section>
<section class="night" id="january"><div class="head"><h2>Each window is a home.<br><em>Lit means the rent is in.</em></h2><p class="count num" aria-live="polite"><b id="n">12 of 15</b><span id="sum">homes paid</span></p></div>
<div class="see"><div class="pic"><div id="house">{img('night','The same apartment block at night',1752,986,'loading=lazy decoding=async srcset="{img/night-900.webp} 900w, {img/night.webp} 1752w" sizes="(max-width:700px) 178vw, 72vw"')}<img class="noon p-noon" src="{{img/noon.webp}}" srcset="{{img/noon-900.webp}} 900w, {{img/noon.webp}} 1752w" sizes="(max-width:700px) 178vw, 72vw" width="1752" height="986" alt="The apartment block by day" loading="lazy" decoding="async"></div></div>
<div class="slip" id="slip"><div class="sill" id="s-pic" aria-hidden="true"></div><small id="s-home">Home B2</small><strong class="num" id="s-sum">KSh 18,500</strong><dl class="num"><div><dt>Tenant</dt><dd id="s-who">Mercy Achieng</dd></div><div><dt>Rent for</dt><dd>January 2027</dd></div><div><dt>Due</dt><dd>5 January</dd></div><div><dt>Status</dt><dd id="s-state"><span>Paid 3 January</span></dd></div></dl><button type="button" id="s-go">Undo</button></div></div>
<p class="key"><span>Tap a window to see the home.</span></p></section>
{ONE}
<section class="gap papers">{DOCS}
<div class="next"><h3>And then,<br><em>one step at a time</em></h3>{folds}</div></section>
<section class="tax" id="tax-tool"><form id="tax"><h2>What will KRA ask for?</h2><label for="amt">Rent you collect in a month</label><div class="amt num"><span>KSh</span><input id="amt" type="text" inputmode="numeric" autocomplete="off" maxlength="11" value="153,000" aria-describedby="hint"></div><p class="hint" id="hint">Type the amount, or slide.</p><input id="rent" type="range" aria-label="Rent you collect in a month, slider" min="10000" max="1400000" step="1000" value="153000">
<div class="res num"><span id="t1">KRA, 7.5%<b>KSh 11,475</b></span><span id="t2">Stays with you<b>KSh 141,525</b></span></div><p class="fine">For homes let by a person or company resident in Kenya. <a href="https://www.kra.go.ke/images/publications/MRI-Brochure-2026_compressed.pdf" target="_blank" rel="noopener">KRA brochure for 2026</a></p><div class="link"><p><strong>Connect to KRA, if you want to.</strong> KRA has its own system for landlords, called eRITS. Software can be linked to it. Dirisha will offer that link, and it stays off until you switch it on. Without it, you see the figure and file it yourself.</p></div></form><div>{img('house',AL['house'])}</div></section>
<section class="gap qa"><h2>Questions<br><em>landlords ask</em></h2><div>{qa(QA[:5])}<a class="more" href="{{/questions}}">All questions</a></div></section>''','{/}','',[{"@context":"https://schema.org","@type":"WebSite","name":"Dirisha","url":URL+"/","inLanguage":"en-KE"},{"@context":"https://schema.org","@type":"SoftwareApplication","name":"Dirisha","applicationCategory":"BusinessApplication","operatingSystem":"Web","description":"Rent, water and electricity on one bill for landlords in Kenya, with invoices and receipts on WhatsApp.","url":URL+"/"}],
'Website for Dirisha, rent software for landlords in Kenya. The name stands behind a cream apartment block under a blue sky. Below, the same block at night, where each window is a home and lights up when its rent is paid, a phone that turns meter readings into one bill, an invoice and a receipt, a rental tax slider and questions.')
P['about']=page('about','About Dirisha | Rent software made in Nairobi','Dirisha is rent software for landlords in Kenya. Why it is called window, and how we work.',f'''
<section class="top"><h1>Dirisha means window.</h1><p>You look through it and see your building as it is today: which homes have paid, and which are due.</p></section>
<section class="wide">{img('view','An open window with a white curtain, and jacaranda trees, roofs and water tanks outside',1536,1024,'fetchpriority=high srcset="{img/view-900.webp} 900w, {img/view.webp} 1536w" sizes="100vw"')}</section>
<section class="gap"><p class="say">A landlord with twenty homes gets twenty payments, on twenty different days, from numbers that do not match the names. <em>By the tenth it is hard to say who is left. That is the job Dirisha takes over.</em></p></section>
<section class="ways" aria-label="How we work">
<div class="way w1">{img('table','A notebook, a cup of tea, glasses and door keys on a sunny wooden table',1536,1024)}<div><h2>Your money stays yours.</h2><p>Rent goes straight to your own paybill, till or bank. It does not pass through us.</p></div></div>
<div class="way w2">{img('drawers','An old wooden cabinet with a key in one drawer',1536,1024)}<div><h2>Your tenants’ details stay in one drawer.</h2><p>They run the bills and the receipts. We do not sell them or use them for advertising.</p></div></div>
<div class="way w3">{img('gate','A green gate standing half open in the morning sun, with bougainvillea on the wall',1536,1024)}<div><h2>We open one gate at a time.</h2><p>A few landlords first, on real buildings. A new part is added when the one before it works.</p></div></div>
</section><section class="air"></section>''','{/about}','plain')
P['questions']=page('questions','Rent software questions from landlords | Dirisha','Where the rent goes, how water and electricity are billed, what works at opening, what tenants need, and who can see your list.',f'''
<section class="ask"><div class="side"><h1>Questions</h1><p>If yours is not here, write to us on WhatsApp at <a href="{WA}" target="_blank" rel="noopener">{TEL}</a>.</p>{img('walk','A sunlit walkway with a row of wooden doors in a cream apartment block',1536,1024,'fetchpriority=high srcset="{img/walk-900.webp} 900w, {img/walk.webp} 1536w" sizes="(max-width:860px) 100vw, 40vw"')}</div><div>{qa(QA)}</div></section>''','{/questions}','plain',[{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":a,"acceptedAnswer":{"@type":"Answer","text":b}} for a,b in QA]}])
P['contact']=page('contact','Early access | Dirisha','Ask for early access to Dirisha. Tell us where your building is and how many homes it has.',f'''
<section class="talk"><div><h1>Ask for early access</h1><p>Four short answers. We write back on WhatsApp.</p><form class="f" id="talk" novalidate>
<div class="fld"><label for="name">Your name</label><input id="name" name="name" maxlength="80" autocomplete="name" placeholder="Grace Wanjiku" required aria-describedby="e-name"><p class="bad" id="e-name"></p></div><div class="fld"><label for="phone">Your WhatsApp number</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="0712 345 678" required aria-describedby="e-phone"><p class="bad" id="e-phone"></p></div><div class="fld"><label for="where">Where is the building?</label><input id="where" name="where" maxlength="120" autocomplete="address-level2" placeholder="Ongata Rongai" required aria-describedby="e-where"><p class="bad" id="e-where"></p></div><div class="fld"><label for="homes">How many homes?</label><input id="homes" name="homes" inputmode="numeric" type="number" min="1" max="5000" placeholder="15" required aria-describedby="e-homes"><p class="bad" id="e-homes"></p></div>
<div class="fld yes"><input id="yes" name="yes" type="checkbox" required aria-describedby="e-yes"><label for="yes">Dirisha may use these details to answer me.</label><a href="{{/privacy}}">Privacy</a><p class="bad" id="e-yes"></p></div>
<div class="hp" aria-hidden="true"><label for="website">Leave this empty</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div><button class="btn" type="submit"><span>Send</span><i>{AR}{AR}</i></button><p class="failed" id="failed" role="alert" hidden><span></span> <a class="btn white" id="send" target="_blank" rel="noopener" href="{WA}">Send it on WhatsApp<i>{AR}{AR}</i></a></p><p>Or write to <a href="mailto:{MAIL}">{MAIL}</a>, or call <a href="tel:+254789979124">{TEL}</a>.</p></form></div><div class="tile">{img('keys','Brass door keys on a wooden board in the afternoon sun, three hooks empty',1024,1536,'fetchpriority=high')}</div></section>
<section class="lost sent" id="done" tabindex="-1" aria-label="Your message is sent" hidden><div class="txt"><h2></h2><p></p>{btn('See the questions','{/questions}','white')}</div><div class="pic"><div id="lit">{img('night','An apartment block at night with its windows lighting up',1752,986,'loading=lazy decoding=async')}</div></div></section>''','{/contact}','plain',call=False)
# ------------------------------------------------------------------ legal
LT={'privacy':'Privacy and your details','terms':'Terms of use','refunds':'Refunds and wrong charges','cookies':'Cookies on this website','tenant-information':'Tenant information'}
def legal(slug,title,desc,intro,parts):
    ids=[re.sub(r'[^a-z]+','-',t.lower()).strip('-') for t,_ in parts]
    return page(slug,LT[slug]+' | Dirisha',desc,f'''<section class="top"><h1>{title}</h1><p>{intro}</p><nav class="tabs" aria-label="Legal pages">{''.join(f'<a href="{{/{h}}}"{" aria-current=page" if h==slug else ""}>{t}</a>' for t,h in LEGAL)}</nav></section>
<section class="legal"><nav class="toc" aria-label="On this page"><ul>{''.join(f'<li><a href="#{i}">{t}</a></li>' for i,(t,_) in zip(ids,parts))}</ul></nav><div class="prose">{''.join(f'<h2 id="{i}">{t}</h2>{b}' for i,(t,b) in zip(ids,parts))}</div></section>''','','plain',call=False)
CONT=f'<p>Write to <a href="mailto:{MAIL}">{MAIL}</a>, or write or call on <a href="{WA}" target="_blank" rel="noopener">{TEL}</a>. Dirisha is made by Vora International, Nairobi, Kenya.</p>'
P['privacy']=legal('privacy','Privacy','What Dirisha collects from landlords and visitors, why, how long it is kept, and your rights under Kenyan law.','What we hold about you, why we hold it, and what you can ask us to do with it.',[
('In short','<ul><li>The early access form sends us what you type by email or WhatsApp. The website itself keeps no copy.</li><li>We do not sell personal details.</li><li>You can ask to see, correct or delete what we hold.</li></ul>'),
('Who is responsible','<p>For this website and for landlord accounts, Vora International decides how details are used. In the words of the Data Protection Act, 2019, we are the data controller.</p><p>For the tenants on a landlord’s list, the landlord decides and we work on the landlord’s instructions. That is explained under <a href="{/tenant-information}">Tenant information</a>.</p>'),
('What we collect','<ul><li><b>When you ask for early access:</b> your name, phone number, the area of your building and the number of homes, as you send them with the form, by email or on WhatsApp.</li><li><b>When you have an account:</b> your sign-in details, your homes, tenants, rents, payments and receipts.</li><li><b>When you visit the site:</b> our hosting company records basic technical details, such as the address of your connection and the time, to keep the site running and safe.</li></ul>'),
('Why we use it','<ul><li>To answer you and set up your account.</li><li>To run the rent list and make receipts.</li><li>To keep the service safe and fix faults.</li><li>To keep records the law asks us to keep.</li></ul><p>We use your details because you asked for the service, because the law requires it, or because you said yes. Where you said yes, you can change your mind.</p>'),
('Who else handles it','<p>We use other companies to run the service: Vercel for the website, Supabase for the database, Zoho for email, and WhatsApp for messages. They may keep details outside Kenya. We choose them for their safeguards and share only what the work needs.</p>'),
('How long we keep it','<ul><li>Early access messages: up to 12 months, unless you become a customer.</li><li>Account records: while your account is open, and after that for as long as tax and business law asks.</li></ul>'),
('How we protect it','<p>Details travel over an encrypted connection. Each landlord sees only their own buildings. Only the people who need access to run the service have it. If a leak puts people at risk, we tell the Office of the Data Protection Commissioner within 72 hours and the people affected as soon as we reasonably can.</p>'),
('Your rights','<p>You can ask us to show you what we hold, correct it, delete it, stop using it, or give you a copy to take elsewhere. We answer without charge.</p><p>If you are unhappy with our answer, you can complain to the <a href="https://www.odpc.go.ke/" target="_blank" rel="noopener">Office of the Data Protection Commissioner</a>.</p>'),
('Contact',CONT)])
P['terms']=legal('terms','Terms','The agreement between you and Dirisha: what we provide, what we ask of you, and how either side can end it.','The agreement between you and us. It starts when you open an account.',[
('What Dirisha is','<p>Dirisha is software for keeping a rent list, recording water and electricity, and making invoices and receipts. We are not your agent, your bank or your advocate, and we are not part of the agreement between you and your tenant.</p>'),
('Your account','<p>You must be 18 or older and have the right to manage the homes you add. Keep your sign-in details to yourself. If you add a caretaker or agent, you are responsible for what they do in your account.</p>'),
('Rent money','<p>Rent is paid straight to your own paybill, till or bank account. It does not pass through Dirisha and we never hold it. Your list shows what you mark, or what your payment provider tells us. Check it against your statement.</p>'),
('Your tenants','<p>Add only the details you need to manage the home. Tell your tenants that you use Dirisha. Use reminders and records fairly and within the law.</p>'),
('Water and electricity','<p>Dirisha works out each bill from the readings and the price you enter. You set the price, and you make sure it follows the rules that apply to you. Check a reading before you send the bill.</p>'),
('Tax figures','<p>Tax figures in Dirisha and on this website are worked out from the amounts you enter. They help you prepare. You remain responsible for what you file with KRA.</p>'),
('Price and payment','<p>Prices are shown before you pay. If a price changes, we tell you at least 30 days before, and you can leave before it starts. Wrong charges are explained under <a href="{/refunds}">Refunds</a>.</p>'),
('Early access','<p>During early access some parts are new and may change. Keep your own copy of important records in that time. We tell you before early access ends.</p>'),
('This website','<p>The pictures on this website are made with AI. The homes, names and amounts in them are examples.</p>'),
('Your records','<p>Your list, receipts and documents belong to you. You can ask for a copy at any time. The software, name and design belong to Vora International.</p>'),
('Fair use','<p>Do not use Dirisha to break the law, to harass anyone, to look into other people’s accounts, or to damage the service.</p>'),
('Ending the agreement','<p>You can close your account at any time. We can close it with 30 days’ notice, or at once if it is used to break the law or to harm others. After closing, you have 30 days to take a copy of your records.</p>'),
('Our responsibility','<p>We take care to keep Dirisha running and correct, but no software is free of faults. If something goes wrong on our side, tell us and we put it right as soon as we reasonably can. Nothing here removes rights you have under Kenyan law.</p>'),
('Law and disputes','<p>Kenyan law applies. If there is a problem, tell us first and we will try to settle it with you. If that does not work, the Kenyan courts decide.</p>'),
('Contact',CONT)])
P['refunds']=legal('refunds','Refunds','What happens with money you pay for Dirisha: free early access, wrong charges, and leaving part way through a month.','What happens with money you pay for Dirisha. Rent is not part of this, because it never passes through us.',[
('Today','<p>Early access is free. There is nothing to pay, so there is nothing to refund.</p>'),
('When paid plans open','<p>You see the price, what it covers and the refund rule on one page, before you pay. Your first payment is made only after you agree to them.</p>'),
('A wrong charge','<p>If you are charged twice, or charged the wrong amount, we return the difference to the number or account that paid. Write to us with the M-Pesa code or the receipt number.</p>'),
('If you leave','<p>You can stop at any time and you are not charged again. Whether an unused part of a month is returned will be written here before the first plan is sold.</p>'),
('Rent paid by tenants','<p>Rent goes straight to the landlord’s own paybill, till or bank account. A tenant who paid the wrong amount or the wrong landlord should speak to the landlord, or to Safaricom or the bank, because we never hold that money.</p>'),
('Contact',CONT)])
P['cookies']=legal('cookies','Cookies','What this website saves on your phone or computer, why it does so, and how to change your choice at any time.','What this website saves on your phone or computer, and how to change it.',[
('What we save today','<p>One thing: your choice in the cookie box. It is saved in your browser under the name “dirisha-cookies”. It stays until you clear it and is not sent to us.</p>'),
('Counting visits','<p>We may later count visits, to learn which pages help. It is not switched on today. When it is, it runs only for people who allowed it. We do not use advertising cookies.</p>'),
('Your choice','<p data-ck-now>You have not chosen yet.</p><p><button class="btn" type="button" data-ck>Change my choice<i>'+AR+AR+'</i></button></p>'),
('Links to other sites','<p>WhatsApp, KRA, Safaricom and other sites we link to have their own rules on cookies.</p>'),('Contact',CONT)])
P['tenant-information']=legal('tenant-information','Tenant information','How tenants’ details are handled in Dirisha, for landlords and for tenants.','How the details of tenants are handled. For landlords, and for the tenants themselves.',[
('Who decides','<p>The landlord decides which tenants are on the list and why. Dirisha keeps the list on the landlord’s instructions. In the Data Protection Act, 2019, the landlord is the data controller and we are the data processor.</p>'),
('What is kept','<ul><li>Name and phone number.</li><li>The home, the rent and the dates of the tenancy.</li><li>Payments, balances and receipts.</li><li>Repair requests and photos, once that part opens.</li></ul><p>We ask landlords not to add details the rent list does not need, such as health or religion.</p>'),
('What we promise the landlord','<ul><li>We use tenants’ details only to provide Dirisha.</li><li>People who work on the service keep them confidential.</li><li>If there is a leak, we tell the landlord within 48 hours of learning of it.</li><li>We help the landlord answer tenants who ask about their details.</li><li>When the account closes, we return a copy and then delete the details, except what the law tells us to keep.</li></ul>'),
('What the landlord promises','<ul><li>To have a proper reason for keeping the details.</li><li>To tell tenants that Dirisha is used.</li><li>To keep the list correct, and remove people who have left when their details are no longer needed.</li></ul>'),
('If you are a tenant','<p>You can ask your landlord to show you, correct or delete what is kept about you. If you do not get an answer, write to us and we will pass your request on. You can also complain to the <a href="https://www.odpc.go.ke/" target="_blank" rel="noopener">Office of the Data Protection Commissioner</a>.</p>'),
('Other companies','<p>Supabase keeps the database and Vercel runs the website. Receipts are sent through WhatsApp by the landlord. We tell landlords before we add another company that handles tenants’ details.</p>'),
('Contact',CONT)])
def quiet(slug,head,text,link,label,desc): return page(slug,head+' | Dirisha',desc,f'''<section class="lost quiet"><div class="txt"><h1 class="word2">{head}</h1><p>{text}</p>{btn(label,link,'white')}</div><div class="pic"><div>{img('night','An apartment block at night',1752,986,'fetchpriority=high')}</div></div></section>''','','dark',call=False)
P['offline']=quiet('offline','No connection','The building is still there, only the line is down. This page comes back by itself when you are online.','{/}','Try again','You are offline.')
P['500']=quiet('500','One moment','Something went wrong on our side. Your building is fine. Please try again.','{/}','Try again','Something went wrong on our side.')
P['404']=page('404','404 | Dirisha','This page has moved.',f'''<section class="lost"><div class="txt"><h1>404</h1><p>This page has moved. The way home is below, or light every window first.</p>{btn('Go to the home page','{/}','white')}<p class="num lit-n" id="lost-n" role="status"></p></div><div class="pic"><div id="lost">{img('night','An apartment block at night',1752,986,'fetchpriority=high')}<img class="noon p-noon" src="{{img/noon.webp}}" width="1752" height="986" alt="" loading="lazy" decoding="async"></div></div></section>''','','dark',call=False)
# ------------------------------------------------------------------ write
FIX={' style-pad':'',' style-foot':' id="end"',' style-mid':' id="mid"',' style-flat':' id="flat"'}
EXTRA='''
#end{padding-bottom:clamp(84px,10.5vw,176px)}#mid{max-width:900px}#flat{padding:0;margin:0;max-width:34em}
'''+'\n'
from PIL import Image
def tint(f):
    i=Image.open('img/'+f+'.webp').convert('RGB').resize((1,4),Image.BOX); return 'linear-gradient('+','.join('#%02x%02x%02x'%i.getpixel((0,y)) for y in range(4))+')'
EXTRA+=''.join(f'.p-{f[:-5]}{{background:{tint(f[:-5])}}}' for f in sorted(os.listdir('img')) if f.endswith('.webp') and not f.endswith('-m.webp') and not f.startswith(('pay-','m-')) and f not in('pad.webp','tag.webp','key.webp','homes.webp','phone.webp','receipt.webp','january.webp','water.webp','power.webp','b2.webp','block.webp','lit.webp','dawn.webp','window.webp'))+'\n'
V=str(abs(hash(open('src/site.css').read()+open('src/site.js').read()))%10**6) if False else ''
import subprocess
def small(t,kind):   # same code without the spaces; needs `npm i esbuild` once, see README
    return subprocess.run([os.environ.get('ESBUILD','/tmp/lh/node_modules/.bin/esbuild'),'--minify','--loader='+kind,'--log-level=error','--target=es2021' if kind=='js' else '--target=esnext'],input=t,capture_output=True,text=True,check=True).stdout
import hashlib; H=hashlib.md5((open('src/site.css').read()+EXTRA+open('src/site.js').read()).encode()).hexdigest()[:8]
def build(out,live):
    shutil.rmtree(out,ignore_errors=True); os.makedirs(out+'/img')
    for f in os.listdir('img'):
        if f not in('night-m.webp','lit-m.webp','pad.webp','tag.webp','key.webp','homes.webp','phone.webp','receipt.webp'): shutil.copy('img/'+f,out+'/img/'+f)
    shutil.copy('src/instrument.woff2',out+'/instrument.woff2')
    open(out+'/site.js','w').write(small(open('src/site.js').read(),'js')); open(out+'/site.css','w').write(small(open('src/site.css').read()+EXTRA,'css'))
    def link(m):
        t=m.group(1)
        if t.startswith('/'): return t if live else ('index.html' if t=='/' else t[1:]+'.html')
        return ('/' if live else '')+t+(f'?v={H}' if live and t in('site.css','site.js') else '')
    for k,v in P.items():
        for a,b in FIX.items(): v=v.replace(a,b)
        v=re.sub(r'\{(/[a-z\-]*|[\w/\-]+\.(?:avif|webp|png|svg|css|js|woff2|webmanifest))\}',link,v)
        if not live or k in('404','500','offline'): v=v.replace('<meta name="viewport"','<meta name="robots" content="noindex"><meta name="viewport"')
        assert '{/' not in v and ' style-' not in v,k; open(f'{out}/{k}.html','w').write(v)
    open(out+'/icon.svg','w').write(L.icon(bg='#ffffff',ink='#111111',lamp='#FFC533'))
    for f in('icon-180.png','icon-512.png','og.png'):
        if os.path.exists('src/'+f): shutil.copy('src/'+f,out+'/'+f)
    json.dump({"name":"Dirisha","short_name":"Dirisha","start_url":"/" if live else "index.html","display":"browser","background_color":"#ffffff","theme_color":"#ffffff","icons":[{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]},open(out+'/site.webmanifest','w'))
    if live:
        # opens without internet: keeps only the page that says so, and what it needs to look right
        open(out+'/sw.js','w').write(small('''const V='d-%s',A=['/offline','/site.css?v=%s','/site.js?v=%s','/instrument.woff2','/img/night.webp','/img/night-900.webp','/icon.svg'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(A)))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match('/offline')));
else if(A.includes(u.pathname+u.search))e.respondWith(fetch(r).catch(()=>caches.match(r)))});'''%(H,H,H),'js'))
        pages=[k for k in P if k not in('404','500','offline')]
        open(out+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{URL}/{"" if k=="index" else k}</loc><lastmod>2026-12-30</lastmod></url>' for k in pages)+'</urlset>')
        open(out+'/robots.txt','w').write(f'User-agent: *\nAllow: /\nSitemap: {URL}/sitemap.xml\n')
        open(out+'/llms.txt','w').write(f"""# Dirisha

> Dirisha is rent software for landlords in Kenya. It keeps every home in one list and works out rent, water, electricity or any other bill on one invoice. It sends the invoice and the receipt on WhatsApp, and shows who has paid and who is due. The money goes straight to the landlord's own paybill, till or bank.

Dirisha means window in Swahili. It is opening with a few landlords first. It is made by Vora International, Nairobi.

- [Home]({URL}/)
- [Questions]({URL}/questions): how payments, readings, receipts and rental tax work
- [About]({URL}/about)
- [Early access]({URL}/contact)
- [Privacy]({URL}/privacy)
- [Tenant information]({URL}/tenant-information)

Contact: {MAIL}, WhatsApp +254789979124
""")
        csp="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; manifest-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
        json.dump({"cleanUrls":True,"trailingSlash":False,"headers":[{"source":"/(.*)","headers":[{"key":"Content-Security-Policy","value":csp},{"key":"Cross-Origin-Opener-Policy","value":"same-origin"},{"key":"X-Content-Type-Options","value":"nosniff"},{"key":"Referrer-Policy","value":"strict-origin-when-cross-origin"},{"key":"Permissions-Policy","value":"camera=(), microphone=(), geolocation=()"},{"key":"Strict-Transport-Security","value":"max-age=31536000"}]},{"source":"/(img/.*|instrument.woff2)","headers":[{"key":"Cache-Control","value":"public, max-age=2592000"}]}]},open(out+'/vercel.json','w'),indent=1)
build('site',True); build('preview',False); print(len(P),'pages')
