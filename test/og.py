# Social images and icons. Run after changing the headline or prices: python test/og.py
import base64,re,os
from playwright.sync_api import sync_playwright
from PIL import Image
os.makedirs('test/shots',exist_ok=True)
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
L=open('public/js/logo.js',encoding='utf8').read();g=lambda n:re.search(n+r'="([^"]*)',L).group(1)
logo=f'<svg viewBox="118.34 0 294.69 294.69" height="58"><defs><clipPath id="c"><path d="{g("BADGE")}"/></clipPath></defs><path fill="#5B1E24" d="{g("BADGE")}"/><path clip-path="url(#c)" fill="#F5F1EB" d="{g("CLEF")}"/></svg><svg viewBox="2 352 530 97" height="29"><path fill="#5B1E24" stroke="#5B1E24" stroke-width="3.6" d="{g("WORD")}"/></svg>'
T={'ar':('rtl','أول لحن ليك،<br>بعد 6 ساعات.','تعليم الكمان في مصر. برايفت 1200 ج، جروب 600 ج','arabic'),'en':('ltr','Your first tune,<br>after 6 hours.','Violin lessons in Egypt. Private 1200, group 600 EGP','latin')}
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page(viewport={'width':1200,'height':630})
    for l,(d,h,s,f) in T.items():
        pg.set_content(f'''<style>@font-face{{font-family:F;src:url(data:font/woff2;base64,{b("public/fonts/alexandria-arabic-wght-normal.woff2")});font-weight:100 900;unicode-range:U+0600-06FF}}@font-face{{font-family:F;src:url(data:font/woff2;base64,{b("public/fonts/alexandria-latin-wght-normal.woff2")});font-weight:100 900;unicode-range:U+0000-00FF}}*{{margin:0;box-sizing:border-box}}body{{background:#F5F1EB;color:#24100f;font:300 27px F;width:1200px;height:630px;position:relative;overflow:hidden}}.v{{position:absolute;width:520px;left:30px;top:-560px;rotate:9deg;filter:drop-shadow(26px 32px 28px rgb(70 30 20/.35))}}.w{{position:absolute;inset:-200px;mix-blend-mode:multiply;filter:blur(12px);transform:rotate(-24deg);background:repeating-linear-gradient(90deg,rgb(120 88 72/.24) 0 60px,transparent 60px 250px,rgb(120 88 72/.28) 250px 264px,transparent 264px 450px)}}.t{{position:absolute;right:64px;top:0;height:630px;width:530px;display:flex;flex-direction:column;justify-content:center;gap:26px}}.b{{display:flex;gap:14px;align-items:center;direction:ltr}}[dir=rtl] .b{{justify-content:flex-end}}h1{{font-size:{66 if l=="ar" else 62}px;font-weight:300;line-height:1.35;white-space:nowrap}}</style><body dir="{d}"><img class="v" src="data:image/webp;base64,{b("public/assets/day.webp")}"><div class="w"></div><div class="t"><div class="b">{logo}</div><h1>{h}</h1><p>{s}</p></div>''')
        pg.evaluate('document.fonts.ready');pg.wait_for_timeout(400);pg.screenshot(path='test/shots/og.png');Image.open('test/shots/og.png').convert('RGB').save(f'public/assets/og-{l}.jpg',quality=86)
    br.close()
