# python test/tune.py   the tune plays, the same button stops it, and the opening stays smooth
import sys
from playwright.sync_api import sync_playwright
B=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8799/';ok=lambda n,c:print('PASS' if c else 'FAIL',n)
SPY="""(()=>{window.__live=0;const s=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(t){window.__live++;this.addEventListener('ended',()=>window.__live--);return s.call(this,t)};
window.__f=[];let l=0;const r=t=>{if(l)window.__f.push(t-l);l=t;requestAnimationFrame(r)};requestAnimationFrame(r)})()"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    for path,a,z in [('','اسمع','وقّف اللحن'),('en/','Hear','Stop the tune')]:
        g=b.new_context(viewport={'width':1200,'height':800}).new_page();g.on('pageerror',lambda e:print('FAIL pageerror',e));g.add_init_script(SPY);g.goto(B+path);g.wait_for_selector('.gate');g.keyboard.press('Escape');g.wait_for_timeout(900)
        P=g.locator('[data-play]').first;t0=P.inner_text();ok('starts as play',a in t0);P.click();g.wait_for_timeout(600);ok('turns into stop',P.inner_text()==z);ok('sound is on',g.evaluate('__live')>4)
        P.click();g.wait_for_timeout(600);ok('stops at once',g.evaluate('__live')==0 and P.inner_text()==t0);P.click();g.wait_for_timeout(500);ok('plays again',P.inner_text()==z)
        if path: g.wait_for_timeout(8600);ok('goes back by itself at the end',P.inner_text()==t0)
    for n,w,h in [('desktop',1440,900),('phone',390,844)]:
        g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1 if w>900 else 2).new_page();g.add_init_script(SPY);g.goto(B);g.wait_for_selector('.gate');g.wait_for_timeout(900);g.evaluate('__f.length=0');g.wait_for_timeout(700);i=g.evaluate('__f.slice()');g.mouse.click(w*.3,h*.5);g.evaluate('__f.length=0');g.wait_for_timeout(2600);f=g.evaluate('__f.slice()');g.reload();g.wait_for_selector('.gate');g.wait_for_timeout(900);g.mouse.click(w*.3,h*.5);g.wait_for_timeout(430);g.screenshot(path=f'test/shots/blur-{n}-1.png');g.wait_for_timeout(500);g.screenshot(path=f'test/shots/blur-{n}-2.png')
        q=lambda f:f"avg {sum(f)/len(f):.0f}ms worst {max(f):.0f}ms";print(n,'idle',q(i),'| cutting',q(f))
    print(g.evaluate("(()=>{const c=document.createElement('canvas').getContext('webgl'),e=c&&c.getExtension('WEBGL_debug_renderer_info');return e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):'none'})()"));b.close()
