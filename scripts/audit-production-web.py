"""Production SPA boot check, without entering or injecting credentials."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.environ.get('HTTPS_PROXY') else None
    browser=p.chromium.launch(headless=True,executable_path=r'C:\Users\Atul\AppData\Local\ms-playwright\chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe',proxy=proxy,args=['--disable-background-networking','--disable-sync','--disable-features=AutofillServerCommunication'])
    context=browser.new_context(viewport={'width':1440,'height':1000})
    context.route('**/*',lambda route:route.continue_() if route.request.url.startswith(('http://localhost:8092/','https://ubrabvsbvtkwktegbvhd.supabase.co/','data:','blob:')) else route.abort())
    page=context.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto('http://localhost:8092/',wait_until='networkidle')
    page.get_by_label('Registration number',exact=True).wait_for(timeout=30000)
    page.get_by_role('button',name='Log in',exact=True).wait_for()
    page.get_by_label('Campus Connect is opening',exact=True).wait_for(state='detached')
    assert not errors,errors
    page.screenshot(path='private/audit/production-web-login.png',full_page=True)
    result={'passed':True,'url':page.url,'errors':errors}
    Path('private/audit/production-web.json').write_text(json.dumps(result,indent=2))
    print(json.dumps(result))
    browser.close()
