# python test/look.py <name> <path> <w> <h> <mode>   screenshots from the local dev server
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
n,path,w,h,mode=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':w,'height':h});g.on('pageerror',lambda e:print(n,'ERR',e));g.on('console',lambda m:print(n,m.text[:150]) if m.type=='error' else None);g.on('response',lambda r:print(n,r.status,r.url) if r.status>=400 else None)
    g.add_init_script(f"localStorage.setItem('vlc-mode','{mode}')");g.goto('http://localhost:8799/'+path);g.wait_for_timeout(2300)
    T=g.evaluate('document.body.scrollHeight');Y=[0];step=int(h*.85)
    while Y[-1]+step<T-h: Y.append(Y[-1]+step)
    if T>h: Y.append(T-h)
    F=[]
    for k,y in enumerate(Y[:18]): g.evaluate(f'scrollTo({{top:{y},behavior:"instant"}})');g.wait_for_timeout(500 if k else 30);g.screenshot(path=f'test/shots/{n}-{k}.png');F.append(Image.open(f'test/shots/{n}-{k}.png'))
    print(n,len(Y),'overflow',g.evaluate('document.documentElement.scrollWidth-innerWidth'));b.close()
c,s=(3,.44) if w>900 else (9,.5);W0,H0=int(w*s),int(h*s);W=Image.new('RGB',(c*(W0+5),((len(F)+c-1)//c)*(H0+5)),(90,90,90))
for i,f in enumerate(F): W.paste(f.resize((W0,H0)),(i%c*(W0+5),i//c*(H0+5)))
W.save(f'test/shots/_{n}.png')
