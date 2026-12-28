import subprocess,sys,time,os,re
from playwright.sync_api import sync_playwright
mode=sys.argv[1];port=8791 if mode=='real' else 8792;d='dist-test' if mode=='real' else 'dist'
if mode=='real': subprocess.run(['node','build.mjs'],env={**os.environ,'BACKEND':'/api','OUT':d},check=True,stdout=subprocess.DEVNULL)
sv=subprocess.Popen(['node','test/server.mjs',d,str(port)],stdout=subprocess.PIPE,text=True);pw=sv.stdout.readline().split()[1]
B=f'http://127.0.0.1:{port}/'
def ok(n,c): print(('PASS ' if c else 'FAIL ')+mode+': '+n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900},locale='ar-EG');cx.set_default_timeout(6000);pg=cx.new_page()
    pg.on('pageerror',lambda e:print('FAIL pageerror',e));pg.on('console',lambda m:print('FAIL console',m.text) if m.type=='error' else None)
    pg.goto(B);pg.click('.plan:nth-child(2) .btn');ok('group button picks group',pg.locator('[name=course]:checked').input_value()=='group')
    pg.wait_for_timeout(1700);pg.click('.form [type=submit]');ok('errors shown',pg.locator('#e-name').inner_text()!='' and pg.locator('#e-phone').inner_text()!='')
    pg.fill('[name=name]','سارة <b>أحمد</b>');pg.fill('[name=phone]','٠١٠ ١٢٣٤ ٥٦٧٨');pg.click('.chip:has([name=days]) >> nth=0');ok('day chip selected',pg.locator('[name=days]').nth(0).is_checked());pg.click('.form [type=submit]')
    pg.wait_for_selector('.done');h=pg.locator('.done a').get_attribute('href');ok('done state '+pg.locator('.done h3').inner_text(),h.startswith('https://wa.me/201154430545?text='))
    pg.screenshot(path=f'test/shots/{mode}-done.png')
    pg.goto(B+'dash/')
    if mode=='real':
        pg.fill('[name=pw]','wrong');pg.click('.b.p');pg.wait_for_function("document.querySelector('.err').textContent");ok('wrong password refused',True);pg.fill('[name=pw]',pw);pg.click('.b.p')
    pg.wait_for_selector('tbody tr');ok('lead in dashboard, escaped',pg.locator('.nameb').inner_text()=='سارة <b>أحمد</b>' and 'جروب' in pg.locator('tbody').inner_text())
    pg.click('.nameb');pg.fill('[name=paid]','400');pg.fill('[name=group]','جروب السبت');pg.screenshot(path=f'test/shots/{mode}-lead.png');pg.click('.dlg .b.p');pg.wait_for_selector('.dlg',state='detached')
    pg.click('.nameb');pg.click('[data-plan]');pg.fill('[name=date]','2027-01-02');pg.click('.dlg .b.p');pg.wait_for_selector('.week');ok('4 sessions planned',pg.locator('.ses').count()==1);pg.screenshot(path=f'test/shots/{mode}-cal.png')
    pg.click('[data-w="7"]');ok('next week too',pg.locator('.ses').count()==1);pg.click('.ses');ok('group reminder button','wa.me/201012345678' in pg.locator('.dlg .b.g').get_attribute('href'));pg.select_option('[name=status]','done');pg.click('.dlg .b.p');pg.wait_for_selector('.ses.done')
    pg.click('[data-tab=leads]');ok('status moved to confirmed',pg.locator('.st.confirmed').count()==1);pg.screenshot(path=f'test/shots/{mode}-leads.png')
    pg.click('[data-tab=content]');f=pg.frame_locator('iframe');f.locator('h1').wait_for();pg.wait_for_timeout(500)
    pg.click('.sec:first-child .t');pg.fill('.sec:first-child [data-g=ar]','عنوان جديد');pg.wait_for_timeout(600);ok('live preview',f.locator('h1').inner_text()=='عنوان جديد');pg.screenshot(path=f'test/shots/{mode}-content.png')
    pg.on('dialog',lambda x:x.accept());n=pg.locator('.sec').count();pg.locator('.sec').nth(4).locator('[data-x]').click();ok('delete section',pg.locator('.sec').count()==n-1)
    pg.click('#ed > .tools .b');ok('add section',pg.locator('.sec').count()==n)
    pg.click('[data-tab=courses]');pg.click('text=ضيف كورس');pg.locator('#ed .item').nth(2).locator('[data-g=ar]').first.fill('بيانو');pg.locator('#ed .item').nth(2).locator('input[type=number]').first.fill('1500');pg.wait_for_timeout(500);ok('course added in preview',pg.frame_locator('iframe').locator('.plan').count()==3);pg.screenshot(path=f'test/shots/{mode}-courses.png')
    pg.click('[data-tab=theme]');pg.fill('[data-h=primary]','#1D3B34');pg.press('[data-h=primary]','Tab');pg.wait_for_timeout(500);pg.screenshot(path=f'test/shots/{mode}-theme.png')
    pg.click('[data-pub]');pg.wait_for_selector('.save',state='detached');pg.click('[data-tab=settings]');pg.click('text=اعرض النسخ');pg.wait_for_selector('[data-r]');ok('version saved',pg.locator('[data-r]').count()==1);pg.screenshot(path=f'test/shots/{mode}-settings.png',full_page=True)
    if mode=='real':
        v=b.new_context(viewport={'width':390,'height':844}).new_page();v.set_default_timeout(6000);v.on('pageerror',lambda e:print('V ERR',e));v.goto(B+'en/');v.goto(B);v.wait_for_function("document.querySelector('h1').innerText=='عنوان جديد'");ok('published to other visitors',v.locator('.plan').count()==3 and v.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--wine')")=='#1D3B34')
    m=b.new_context(viewport={'width':390,'height':844},storage_state=cx.storage_state()).new_page();m.goto(B+'dash/')
    if mode=='real': m.fill('[name=pw]',pw);m.click('.b.p')
    m.wait_for_selector('tbody tr');ok('mobile dash no overflow',m.evaluate('document.documentElement.scrollWidth<=innerWidth'));m.screenshot(path=f'test/shots/{mode}-mob.png')
    b.close()
finally: sv.kill()
