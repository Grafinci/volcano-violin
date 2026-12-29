# Volcano's own pictures (posters and charts), 1080x1350, Arabic and English. No prices on them, so they never go out of date.
# python test/posters.py  ->  public/assets/<name>-ar.webp / -en.webp, and JPG copies for social posts in the client folder.
import base64,re,os
from playwright.sync_api import sync_playwright
from PIL import Image
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
img=lambda n:f'data:image/webp;base64,{b("public/assets/"+n+".webp")}'
L=open('public/js/logo.js',encoding='utf8').read();g=lambda n:re.search(n+r'="([^"]*)',L).group(1)
def logo(c,k): return f'<div class="logo"><svg viewBox="118.34 0 294.69 294.69" height="60"><defs><clipPath id="c"><path d="{g("BADGE")}"/></clipPath></defs><path fill="{c}" d="{g("BADGE")}"/><path clip-path="url(#c)" fill="{k}" d="{g("CLEF")}"/></svg><svg viewBox="2 352 530 97" height="29"><path fill="{c}" stroke="{c}" stroke-width="3.6" d="{g("WORD")}"/></svg></div>'
W,P,D='#5B1E24','#F5F1EB','#160c0b'
SITE='<bdi class="url">volcano-academy.com</bdi>'
def course(a):
    t=('كورس كمانجا<br>للمبتدئين','أول لحن ليك بعد 4 حصص.','عملي من أول يوم','برايفت أو جروب من 4') if a else ('Violin course<br>for beginners','Your first tune after 4 lessons.','Hands-on from day one','Private, or a group of 4')
    side='left' if a else 'right'
    return f'<style>body{{background:{P};color:#24100f}}.v{{position:absolute;{side}:-70px;top:-330px;width:540px;rotate:{9 if a else -9}deg;filter:drop-shadow(30px 38px 30px rgb(70 30 20/.34))}}.t{{position:absolute;inset-inline-start:76px;top:470px;width:560px}}h1{{font-size:{84 if a else 74}px;font-weight:300;line-height:1.3}}.l{{font-size:34px;margin-top:26px}}.m{{position:absolute;inset-inline-start:76px;bottom:76px;font-size:27px;line-height:1.9;color:#6d5650}}{'.logo{left:auto!important;right:76px}' if a else ''}</style><img class="v" src="{img("day")}">{logo(W,P)}<div class="t"><h1>{t[0]}</h1><p class="l">{t[1]}</p></div><div class="m">{t[2]}<br>{t[3]}<br>{SITE}</div>'
def kids(a):
    t=('كورس كمان<br>للأطفال','من 5 أو 6 سنين، بكمان على مقاسه.') if a else ('Violin lessons<br>for kids','From age 5 or 6, on a violin their size.')
    return f'<style>body{{background:#efeeec;color:#24100f}}.v{{position:absolute;inset:auto 0 0 0;width:1080px;height:1350px;object-fit:cover;object-position:{"70% 100%"}}}h1{{position:absolute;top:190px;left:76px;width:480px;font-size:{78 if a else 72}px;font-weight:300;line-height:1.3}}.l{{position:absolute;top:{430 if a else 410}px;left:76px;font-size:31px;width:480px;line-height:1.7}}.url{{position:absolute;bottom:60px;left:76px;font-size:25px;background:rgb(245 241 235/.8);padding:8px 18px;border-radius:30px}}</style><img class="v" src="{img("end-day")}">{logo(W,P)}<h1>{t[0]}</h1><p class="l">{t[1]}</p>{SITE}'
def plan(a):
    h='كورس الكمان<br>في 4 حصص' if a else 'The violin course<br>in 4 lessons'
    r=[('تمسكها صح','الكمانجا على كتفك، وأول صوت يطلع منك.'),('الصوت ينضف','القوس يمشي مستقيم على كل وتر لوحده.'),('صوابعك تعرف مكانها','النوتات اللي أول لحن محتاجها.'),('تعزف','لحن بسيط من أوله لآخره.')] if a else [('Hold it right','The violin on your shoulder, and your first sound.'),('The sound clears','The bow runs straight, one string at a time.'),('Fingers find their place','The few notes the first tune needs.'),('You play','A simple tune from start to finish.')]
    f='كل حصة ساعة ونص، وربع ساعة تمرين في البيت كل يوم.' if a else 'Each lesson is 90 minutes, plus 15 minutes at home every day.'
    return f'<style>body{{background:{D};color:{P}}}.v{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;opacity:.42}}.sh{{position:absolute;inset:0;background:linear-gradient(#160c0b66,#160c0be0 45%,#160c0b)}}h1{{position:absolute;top:210px;inset-inline-start:76px;font-size:{74 if a else 66}px;font-weight:300;line-height:1.35}}ol{{position:absolute;inset-inline:76px;top:500px;list-style:none}}li{{display:grid;grid-template-columns:110px 1fr;padding:27px 0;border-top:1px solid #f5f1eb33;align-items:center}}li>b{{font-weight:200;font-size:66px;color:#d79a8c}}h2{{font-weight:400;font-size:35px}}li p{{font-size:26px;color:#d8ccc4;margin-top:4px}}.f{{position:absolute;inset-inline:76px;bottom:70px;display:flex;justify-content:space-between;font-size:{23 if a else 21}px;color:#d8ccc4}}</style><img class="v" src="{img("b-routine")}"><div class="sh"></div>{logo(P,W)}<h1>{h}</h1><ol>'+''.join(f'<li><b>{i+1}</b><div><h2>{x}</h2><p>{y}</p></div></li>' for i,(x,y) in enumerate(r))+f'</ol><div class="f"><span>{f}</span>{SITE}</div>'
def notes(a):
    S=[('صول',['لا','سي','دو','ري']),('ري',['مي','فا#','صول','لا']),('لا',['سي','دو#','ري','مي']),('مي',['فا#','صول#','لا','سي'])] if a else [('G',['A','B','C','D']),('D',['E','F#','G','A']),('A',['B','C#','D','E']),('E',['F#','G#','A','B'])]
    F=['الأول','التاني','التالت','الرابع'] if a else ['1st','2nd','3rd','4th']; cm=[3.6,6.8,8.2,10.9]; y0,k=455,64
    X=[355,478,602,725]; w=[7,5.5,4,2.6]; s=f'<svg width="1080" height="1350" style="position:absolute;inset:0" font-family="F"><path d="M300 {y0}H780L806 1290H274Z" fill="#1d1210"/><rect x="296" y="{y0-9}" width="488" height="14" rx="3" fill="#e9dccb"/>'
    for i,x in enumerate(X):
        o=(x-540)*.055; s+=f'<path d="M{x} {y0}L{x+o} 1290" stroke="#cbb9a6" stroke-width="{w[i]}"/><text x="{x}" y="{y0-34}" text-anchor="middle" font-size="35" fill="{W}">{S[i][0]}</text>'
        for j,c in enumerate(cm):
            y=y0+c*k; q=x+o*(y-y0)/(1290-y0); s+=f'<circle cx="{q}" cy="{y}" r="41" fill="{W if j%2==0 else "#8d3a37"}"/><text x="{q}" y="{y+10}" text-anchor="middle" direction="ltr" unicode-bidi="plaintext" font-size="{25 if a else 29}" fill="{P}">{S[i][1][j]}</text>'
    for j,c in enumerate(cm): s+=f'<text x="{925}" y="{y0+c*k+2}" text-anchor="middle" font-size="30" fill="#24100f">{F[j]}</text><text x="925" y="{y0+c*k+36}" text-anchor="middle" font-size="22" fill="#6d5650">{str(c)+(" سم" if a else " cm")}</text>'
    h='أماكن النغمات على الكمان' if a else 'Violin finger positions'; l='أول وضع على كمان 4/4، والمسافة من الأنف تقريبية.' if a else 'First position on a 4/4 violin. Distances from the nut are approximate.'
    return f'<style>body{{background:{P};color:#24100f}}h1{{position:absolute;top:172px;inset-inline:76px;font-size:56px;font-weight:300}}.l{{position:absolute;top:268px;inset-inline:76px;font-size:25px;color:#6d5650}}.url{{position:absolute;left:46px;bottom:60px;font-size:20px;color:#6d5650;writing-mode:vertical-rl}}</style>{logo(W,P)}<h1>{h}</h1><p class="l">{l}</p>{s}</svg>{SITE}'
def sizes(a):
    R=[('1/16','35-38','3-5',37),('1/8','39-43','4-6',42),('1/4','44-48','5-7',47),('1/2','49-53','7-9',52),('3/4','54-58','9-11',56),('4/4','59+','11+',59)]
    h='مقاسات الكمان<br>حسب طول الدراع' if a else 'Violin sizes<br>by arm length'; l='قيس من الرقبة لنص كف الإيد الشمال والدراع مفرود.' if a else 'Measure from the neck to the middle of the left palm, arm straight.'
    f='السن تقريبي. طول الدراع أدق.' if a else 'Ages are approximate. Arm length is the better guide.'; cm,yr=('سم','سنة') if a else ('cm','years')
    return f'<style>body{{background:#e9e1d6;color:#24100f}}h1{{position:absolute;top:172px;inset-inline-start:76px;font-size:62px;font-weight:300;line-height:1.35}}.l{{position:absolute;top:362px;inset-inline-start:76px;font-size:27px;color:#5d4842}}.r{{position:absolute;inset-inline:56px;bottom:150px;display:grid;grid-template-columns:repeat(6,1fr);align-items:end;direction:ltr;text-align:center}}.r img{{display:block;margin:0 auto 26px;filter:drop-shadow(8px 10px 9px rgb(70 30 20/.28))}}.r b{{display:block;font-weight:400;font-size:38px}}.r span{{display:block;font-size:24px;margin-top:8px}}.r i{{display:block;font-style:normal;font-size:21px;color:#6d5650;margin-top:4px}}.f{{position:absolute;inset-inline:76px;bottom:60px;display:flex;justify-content:space-between;font-size:22px;color:#5d4842}}</style>{logo(W,"#e9e1d6")}<h1>{h}</h1><p class="l">{l}</p><div class="r">'+''.join(f'<div><img src="{img("day-s")}" style="height:{x[3]*8.4:.0f}px"><b>{x[0]}</b><span dir="{"rtl" if a else "ltr"}"><bdi>{x[1]}</bdi> {cm}</span><i dir="{"rtl" if a else "ltr"}"><bdi>{x[2]}</bdi> {"سنين" if a and x[3]<56 else yr}</i></div>' for x in R)+f'</div><div class="f"><span>{f}</span>{SITE}</div>'
OUT={'violin-course-egypt':course,'violin-lessons-for-kids-egypt':kids,'violin-course-4-lessons':plan,'violin-finger-chart':notes,'violin-size-chart':sizes}
SOC='../../Social/Violin Posters'; os.makedirs(SOC,exist_ok=True); os.makedirs('test/shots',exist_ok=True)
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page(viewport={'width':1080,'height':1350})
    sh=Image.new('RGB',(5*436,2*546),'white')
    for i,(n,f) in enumerate(OUT.items()):
        for j,l in enumerate(('ar','en')):
            pg.set_content(f'''<style>@font-face{{font-family:F;src:url(data:font/woff2;base64,{b("public/fonts/alexandria-arabic-wght-normal.woff2")});font-weight:100 900;unicode-range:U+0600-06FF}}@font-face{{font-family:F;src:url(data:font/woff2;base64,{b("public/fonts/alexandria-latin-wght-normal.woff2")});font-weight:100 900;unicode-range:U+0000-00FF}}*{{margin:0;padding:0;box-sizing:border-box}}html{{overflow:hidden;width:1080px}}body{{font:300 27px F;width:1080px;height:1350px;position:relative;overflow:hidden}}.logo{{position:absolute;top:70px;inset-inline-start:76px;display:flex;gap:16px;align-items:center;direction:ltr;z-index:2}}h1{{z-index:2}}</style><body dir="{'rtl' if l=='ar' else 'ltr'}">{f(l=="ar")}''')
            pg.evaluate('document.fonts.ready');pg.wait_for_timeout(250);pg.screenshot(path='test/shots/_x.png');im=Image.open('test/shots/_x.png').convert('RGB')
            im.save(f'public/assets/{n}-{l}.webp',quality=84,method=6);im.save(f'{SOC}/{n}-{l}.jpg',quality=93);sh.paste(im.resize((432,540)),(i*436,j*546))
    sh.save('test/shots/_posters.png');br.close()
