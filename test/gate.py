# python test/gate.py   the New Year ribbon and snow, frame by frame (local dev server on 8799)
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
B=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8799/'
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,path,w,h,mode in [('gd','',1440,900,'day'),('gn','en/',1440,900,'night'),('gm','',390,844,'day')]:
        g=b.new_page(viewport={'width':w,'height':h});g.on('pageerror',lambda e:print(n,'ERR',e));g.on('console',lambda m:print(n,m.text[:200]) if m.type=='error' else None)
        g.add_init_script(f"localStorage.setItem('vlc-mode','{mode}')");g.goto(B+path);F=[]
        def s():
            f=f'test/shots/{n}-{len(F)}.png';g.screenshot(path=f);F.append(Image.open(f))
        g.wait_for_timeout(1500);s();g.mouse.click(w*.3,h*.5);t0=g.evaluate('performance.now()')
        for ms in (300,620,1150,1500,4200):
            g.wait_for_timeout(max(1,ms-(g.evaluate('performance.now()')-t0)));s()
        print(n,'gate left',g.locator('.gate').count(),'inert',g.evaluate("document.getElementById('app').inert"),'class',g.evaluate('document.documentElement.className'))
        g.reload();g.wait_for_timeout(900);print(n,'again on reload',g.locator('.gate').count(),'snow',g.locator('.snow').count())
        k=720/w if w>900 else .62;S=[f.resize((int(w*k),int(h*k))) for f in F];c=2 if w>900 else 6;W=Image.new('RGB',(c*(S[0].width+5),((len(S)+c-1)//c)*(S[0].height+5)),(90,90,90))
        for i,f in enumerate(S): W.paste(f,(i%c*(f.width+5),i//c*(f.height+5)))
        W.save(f'test/shots/_{n}.png');g.close()
    b.close()
