# Local check of the dashboard and publishing. Needs: npx cf dev --port 8799, and a local password "local-test-only".
import sys
from playwright.sync_api import sync_playwright
B='http://localhost:8799/';ok=lambda n,c:print('PASS' if c else 'FAIL',n)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_context(viewport={'width':1440,'height':900}).new_page();g.set_default_timeout(8000)
    g.on('pageerror',lambda e:print('FAIL pageerror',e));g.on('console',lambda m:print('FAIL console',m.text[:200]) if m.type=='error' and 'vite' not in m.text.lower() else None);g.on('dialog',lambda d:d.accept())
    api=lambda d,o=B[:-1]:g.request.post(B+'api',data=d,headers={'Origin':o}).json()
    ok('needs login',api({'a':'all'}).get('error')=='auth');ok('other sites refused',api({'a':'login','pw':'x'},'https://x.example').get('error')=='origin')
    g.goto(B+'dash/');g.fill('[name=pw]','wrong');g.click('.b.p');g.wait_for_function("document.querySelector('.err').textContent");ok('wrong password refused',g.locator('.login').count()==1)
    g.fill('[name=pw]','local-test-only');g.click('.b.p');g.wait_for_selector('.app');ok('not in demo mode',g.locator('.demo').count()==0)
    g.locator('[data-add]').first.click();g.fill('.dlg [name=name]','طالب <i>تجربة</i>');g.fill('.dlg [name=phone]','01012345678');g.click('.dlg .b.p');g.wait_for_selector('.nameb');ok('booking saved',g.locator('.nameb').first.inner_text()=='طالب <i>تجربة</i>')
    g.locator('.nameb').first.click();g.click('[data-plan]');g.fill('[name=date]','2027-01-02');g.click('.dlg .b.p');g.wait_for_selector('.ses');g.reload();g.wait_for_selector('.st.confirmed');ok('survives reload, confirmed',True)
    g.click('[data-tab=articles]');g.get_by_text('ضيف',exact=True).first.click();g.frame_locator('iframe').locator('h1').wait_for();it=g.locator('#ed .item').last;it.locator('input[dir=ltr]').first.fill('my-new-post');it.locator('[data-v]').click();g.wait_for_timeout(400)
    png='test/shots/up.png';g.screenshot(path=png);g.locator('#ed .item').last.locator('input[type=file]').set_input_files(png);g.wait_for_selector('#ed .item .imgf img[src*="img/"]');ok('image upload',True)
    g.click('[data-tab=content]');g.frame_locator('iframe').locator('h1').wait_for();g.wait_for_timeout(500);g.click('.sec:first-child .t');g.locator('.sec:first-child [data-g=ar]').first.fill('عنوان');g.wait_for_timeout(500);ok('live preview',g.frame_locator('iframe').locator('h1').inner_text()=='عنوان');ok('day and night photo fields',g.locator('.sec:first-child .imgf').count()==2);g.locator('.sec:first-child [data-g=ar]').first.fill('أول لحن ليك');g.click('[data-tab=courses]');g.locator('#ed .item .t').nth(1).click();g.locator('#ed .item').nth(1).locator('input[type=number]').first.fill('650');g.click('[data-pub]');g.wait_for_selector('.save',state='detached')
    r=g.request.get(B).text();ok('price live at once','650<small>' in r and '"price":650' in r);n=g.request.get(B+'blog/my-new-post/');ok('new article page live',n.status==200 and 'my-new-post' in g.request.get(B+'sitemap.xml').text())
    import re;im=re.search(r'img/[a-f0-9]{24}',n.text()).group(0);ok('image served',g.request.get(B+im).headers['content-type'].startswith('image/'))
    g.click('[data-tab=settings]');g.click('text=اعرض النسخ');g.wait_for_selector('[data-r]');ok('version kept',True)
    v=b.new_context(viewport={'width':390,'height':844}).new_page();v.on('console',lambda m:print('FAIL visitor',m.text[:160]) if m.type=='error' else None);v.goto(B);v.wait_for_timeout(800);ok('page scripts run',v.locator('[data-say] i').count()>20 and v.locator('.wa').is_visible())
    b.close()
