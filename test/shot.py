import sys,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
os.makedirs('test/shots',exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map={**H.extensions_map,'.js':'text/javascript','.webp':'image/webp'}
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='dist'));threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_port}/'
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,path,w,h in [('ar','',1440,900),('en','en/',1440,900),('ar-m','',390,844),('en-m','en/',390,844)]:
        if len(sys.argv)>1 and n not in sys.argv[1:]: continue
        pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
        pg.on('console',lambda m,n=n:print(n,m.type,m.text) if m.type in('error','warning') else None);pg.on('pageerror',lambda e,n=n:print(n,'ERR',e))
        pg.goto(B+path);pg.wait_for_timeout(2600)
        print(n,'overflow',pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
        pg.screenshot(path=f'test/shots/{n}-top.png')
        ht=pg.evaluate('document.body.scrollHeight')
        for y in range(0,ht,500): pg.evaluate(f'scrollTo({{top:{y},behavior:"instant"}})');pg.wait_for_timeout(50)
        pg.evaluate('document.querySelector(".wa").style.position="absolute"')
        pg.screenshot(path=f'test/shots/{n}-full.png',full_page=True)
    b.close()
