# Social images and icons, made from the real page.
import base64
from playwright.sync_api import sync_playwright
from PIL import Image
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
import re
L=open('public/js/logo.js',encoding='utf8').read();g=lambda n:re.search(n+r'="([^"]*)',L).group(1)
word=f'<svg viewBox="2 352 530 97" height="40" style="display:block"><path fill="#F4EFE9" stroke="#F4EFE9" stroke-width="3.6" d="{g("WORD")}"/></svg>'
badge=f'<svg viewBox="118.34 0 294.69 294.69" height="76"><defs><clipPath id="c"><path d="{g("BADGE")}"/></clipPath></defs><path fill="#F4EFE9" d="{g("BADGE")}"/><path clip-path="url(#c)" fill="#5B1E24" d="{g("CLEF")}"/></svg>'
T={'ar':('rtl','اتعلّم كمانجا،<br>وتر وتر.','برايفت 1200 ج، جروب 600 ج للطالب','Alexandria','alexandria-arabic-wght-normal'),'en':('ltr','Learn the violin,<br>string by string.','Private 1200 EGP, group 600 EGP','Poppins','poppins-latin-600-normal')}
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page(viewport={'width':1200,'height':630})
    for l,(d,h,s,f,ff) in T.items():
        lines=''.join(f'<line x1="{612+i*36}" y1="0" x2="{423+i*36}" y2="630" stroke="#F4EFE9" stroke-width="{w}"/>' for i,w in enumerate((5,3.6,2.6,1.7)))
        pg.set_content(f'''<style>@font-face{{font-family:F;src:url(data:font/woff2;base64,{b(f"public/fonts/{ff}.woff2")});font-weight:100 900}}@font-face{{font-family:G;src:url(data:font/woff2;base64,{b("public/fonts/alexandria-latin-wght-normal.woff2")});font-weight:100 900}}*{{margin:0}}body{{background:#5B1E24;color:#F4EFE9;font-family:F,G;width:1200px;height:630px;position:relative;overflow:hidden}}img{{position:absolute;left:0;top:0;width:600px;height:630px;object-fit:cover;object-position:50% 70%;clip-path:polygon(0 0,580px 0,391px 100%,0 100%)}}svg.l{{position:absolute;inset:0}}.t{{position:absolute;right:64px;top:0;height:630px;width:500px;display:flex;flex-direction:column;justify-content:center;gap:26px}}.b{{display:flex;gap:16px;align-items:center;direction:ltr;justify-content:flex-start}}[dir=rtl] .b{{justify-content:flex-end}}h1{{font-size:{62 if l=="ar" else 54}px;line-height:1.25;font-weight:600;white-space:nowrap}}p{{font-size:27px}}</style><body dir="{d}"><img src="data:image/webp;base64,{b("public/assets/hero.webp")}"><svg class="l" width="1200" height="630">{lines}</svg><div class="t"><div class="b">{badge}{word}</div><h1>{h}</h1><p>{s}</p></div>''')
        pg.wait_for_timeout(400);pg.evaluate('document.fonts.ready');pg.screenshot(path='test/shots/og.png');Image.open('test/shots/og.png').convert('RGB').save(f'public/assets/og-{l}.jpg',quality=86)
    pg.set_viewport_size({'width':512,'height':512});pg.set_content('<style>*{margin:0}</style>'+open('public/assets/icon.svg').read().replace('<svg ','<svg width="512" height="512" ',1));pg.screenshot(path='public/assets/icon-512.png')
    Image.open('public/assets/icon-512.png').resize((180,180),Image.LANCZOS).save('public/assets/icon-180.png');br.close()
