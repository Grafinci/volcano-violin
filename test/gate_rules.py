# python test/gate_rules.py   who sees the ribbon and who does not
import sys
from playwright.sync_api import sync_playwright
B=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8799/';ok=lambda n,c:print('PASS' if c else 'FAIL',n)
with sync_playwright() as p:
    b=p.chromium.launch();S=lambda g:g.locator('.gate').count();shut=lambda g:g.evaluate("/shut|gated/.test(document.documentElement.className)||!!document.getElementById('app')?.inert")
    def new(path='',date=None,**k):
        g=b.new_context(viewport={'width':1200,'height':800},**k).new_page();g.on('pageerror',lambda e:print('FAIL pageerror',e))
        if date:g.clock.set_fixed_time(date)
        g.goto(B+path);g.wait_for_timeout(700);return g
    A=new();ok('gate on first visit',S(A)==1)
    g=new();g.keyboard.press('Enter');g.wait_for_timeout(4200);ok('keyboard cuts it',S(g)==0 and not shut(g));g.click('a[hreflang=en],a[href$="en/"]');g.wait_for_timeout(1500);ok('not again when moving inside the site',S(g)==0 and '/en/' in g.url);g.go_back();g.wait_for_timeout(1000);ok('not on back',S(g)==0);g=g.context.new_page();g.goto(B);g.wait_for_timeout(900);ok('again when opened again',S(g)==1);g.reload();g.wait_for_timeout(900);ok('again on refresh',S(g)==1)
    g=new();g.keyboard.press('Escape');g.wait_for_timeout(500);ok('escape goes straight in',S(g)==0 and not shut(g))
    g=new();g.click('.g-skip');g.wait_for_timeout(500);ok('skip button',S(g)==0 and not shut(g))
    g=new('blog/violin-size-guide/');ok('articles: snow, no gate',S(g)==0 and g.locator('.snow').count()==1 and not shut(g))
    g=new('',reduced_motion='reduce');ok('reduced motion: neither',S(g)==0 and g.locator('.snow').count()==0 and not shut(g))
    g=new('','2027-01-15T20:00:00');ok('last day on',S(g)==1)
    g=new('','2027-01-16T08:00:00');ok('off after the date',S(g)==0 and g.locator('.snow').count()==0 and not shut(g))
    g=new('#booking');ok('deep link goes straight there',S(g)==0)
    c=b.new_context();c.route('**/season.js',lambda r:r.abort());g=c.new_page();g.goto(B);g.wait_for_timeout(4300);ok('door opens if the script fails',not shut(g))
    A.wait_for_timeout(3500);ok('opens by itself',S(A)==0 and not shut(A));b.close()
