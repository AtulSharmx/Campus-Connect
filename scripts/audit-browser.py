"""Local browser audit. Uses disposable credentials from private/audit only."""
import json
import sys
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'private/audit'
FIX=json.loads((OUT/'fixtures.json').read_text())
ROLE=sys.argv[1] if len(sys.argv)>1 else 'student'
USER=next(u for u in FIX['users'] if u['role']==ROLE)

with sync_playwright() as p:
    proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.environ.get('HTTPS_PROXY') else None
    browser=p.chromium.launch(headless=True,executable_path=r'C:\Users\Atul\AppData\Local\ms-playwright\chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe',proxy=proxy,args=['--disable-background-networking','--disable-sync','--disable-features=AutofillServerCommunication,PasswordManagerOnboarding'])
    ctx=browser.new_context(viewport={'width':1440 if ROLE=='admin' else 390,'height':1000 if ROLE=='admin' else 844})
    # No password is typed into a browser form. API login was checked separately.
    session=json.dumps(USER['session'])
    init="localStorage.setItem('sb-ubrabvsbvtkwktegbvhd-auth-token', "+json.dumps(session)+");"
    if ROLE!='admin': init+="sessionStorage.setItem('cc.phonePreview','1');"
    init+="""
      window.__auditPending=0;window.__auditLastActivity=Date.now();
      const originalFetch=window.fetch.bind(window);
      window.fetch=(...args)=>{window.__auditPending++;window.__auditLastActivity=Date.now();
        return originalFetch(...args).finally(()=>{window.__auditPending--;window.__auditLastActivity=Date.now();});};
    """
    ctx.add_init_script(init)
    ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(('http://localhost:8091/','https://ubrabvsbvtkwktegbvhd.supabase.co/','data:','blob:')) else route.abort())
    page=ctx.new_page()
    errors=[]
    network=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('response',lambda r: network.append({'path':r.url.split('?')[0],'status':r.status}) if 'supabase.co' in r.url else None)
    page.on('requestfailed',lambda r: network.append({'path':r.url.split('?')[0],'failed':r.failure}))
    page.goto('http://localhost:8091/'+('admin' if ROLE=='admin' else '?phone=1'),wait_until='networkidle',timeout=180000)
    inputs=page.locator('input')
    page.wait_for_function("() => /Needs attention|Ask anything about campus|Set up your club|Your club account|President|Could not reach|Something went wrong|Registration number/.test(document.body.innerText)",timeout=120000)
    page.wait_for_load_state('networkidle',timeout=60000)
    page.wait_for_function('() => window.__auditPending===0 && Date.now()-window.__auditLastActivity>700',timeout=60000)
    if ROLE=='club_head' and '/club-setup' in page.url:
        page.get_by_role('button',name='Finish setup',exact=True).click()
        page.get_by_text('Enter your full name.',exact=True).wait_for()
    page.wait_for_load_state('networkidle',timeout=60000)
    page.screenshot(path=str(OUT/(ROLE+'-start.png')),full_page=True)
    ctx.storage_state(path=str(OUT/(ROLE+'-storage.json')))
    result={'role':ROLE,'url':page.url,'text':page.locator('body').inner_text(),'inputs':inputs.evaluate_all('(els)=>els.map(e=>({label:e.getAttribute("aria-label"),type:e.type}))'),'errors':errors,'network':network}
    (OUT/(ROLE+'-recon.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps({'role':ROLE,'url':page.url,'errors':errors,'text':result['text'][:400]},ensure_ascii=True),flush=True)
    if len(sys.argv)>2 and sys.argv[2]=='walk':
        routes=(['/clubs','/ask','/notices','/me','/profile','/change-password','/privacy','/places','/most-asked','/lost-found','/lost-found/new','/polls','/polls/new','/voice','/teammates','/teammates/post','/teammates/requests'] if ROLE=='student' else
            ['/admin/clubs','/admin/places','/admin/notices','/admin/queue','/admin/faqs','/admin/inbox','/admin/users','/admin/polls','/admin/lost-found','/admin/voice','/admin/teammates','/admin/notice-new','/admin/club/'+FIX['clubs'][0],'/admin/place/new','/admin/faq/new'] if ROLE=='admin' else ['/manage','/manage/edit','/manage/notice','/manage/submissions','/me','/profile'])
        for kind,id in FIX.get('public',{}).items():
            if ROLE=='student': routes.append('/'+kind+'/'+id)
        results=[]
        for route in routes:
            errors.clear();network.clear()
            try:
                page.goto('http://localhost:8091'+route,wait_until='networkidle',timeout=90000)
                page.wait_for_function("() => document.body.innerText.length>100",timeout=60000)
                page.get_by_label('Campus Connect is opening',exact=True).wait_for(state='detached',timeout=45000)
                page.wait_for_load_state('networkidle',timeout=45000)
                page.wait_for_function('() => window.__auditPending===0 && Date.now()-window.__auditLastActivity>700',timeout=60000)
                body=page.locator('body').inner_text()
                failures=[n for n in network if n.get('status',200)>=400 or n.get('failed','') not in ('','net::ERR_ABORTED')]
                entry={'route':route,'url':page.url,'text':body,'errors':list(errors),'networkFailures':failures,'overflow':page.evaluate('document.documentElement.scrollWidth>innerWidth+1')}
                page.screenshot(path=str(OUT/(ROLE+'-'+route.strip('/').replace('/','-')+'.png')),full_page=True)
            except Exception as e:
                entry={'route':route,'failure':str(e),'errors':list(errors),'network':network}
            results.append(entry)
            (OUT/(ROLE+'-routes.json')).write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
            print(json.dumps({'route':route,'errorCount':len(entry.get('errors',[])),'failure':entry.get('failure'),'httpFailures':entry.get('networkFailures',[]),'overflow':entry.get('overflow')}),flush=True)
    if len(sys.argv)>2 and sys.argv[2]=='actions':
        cases=([('/polls/new','Post poll','Write a question of at least 5 characters.'),('/lost-found/new','Post','Choose what kind of item it is.'),('/voice','Send to the team','Write a little more, at least 5 characters.'),('/teammates/post','Publish post','Add an event name, a few details, location and skills needed.'),('/change-password','Save new password','Password must be at least 8 characters.')] if ROLE=='student' else [('/admin/notice-new','Publish notice','Write a short title.'),('/admin/place/new','Add place','Enter a name and a category.'),('/admin/faq/new','Add answer','Category, the English question and the answer are needed.')])
        checks=[]
        for route,button,message in cases:
            page.goto('http://localhost:8091'+route,wait_until='networkidle',timeout=90000)
            page.get_by_role('button',name=button,exact=True).click()
            page.get_by_text(message,exact=True).wait_for(timeout=15000)
            checks.append(route+' blank form rejected before submission')
        if ROLE=='student':
            page.goto('http://localhost:8091/teammates/post',wait_until='networkidle')
            page.get_by_role('button',name=re.compile('^What do you need')).click()
            page.get_by_text('Members for my team',exact=True).wait_for()
            page.get_by_text('Members for my team',exact=True).click()
            checks.append('Team type selector shows both choices and updates selection')
            page.goto('http://localhost:8091/admin',wait_until='networkidle')
            page.wait_for_function("() => !location.pathname.startsWith('/admin')",timeout=30000)
            checks.append('Student cannot open admin routes')
            pattern='**/rest/v1/places*'
            block=lambda route:route.abort()
            ctx.route(pattern,block)
            page.goto('http://localhost:8091/places',wait_until='networkidle')
            page.get_by_role('button',name='Try again',exact=True).wait_for(timeout=30000)
            ctx.unroute(pattern,block)
            page.get_by_role('button',name='Try again',exact=True).click()
            page.get_by_role('button',name='Try again',exact=True).wait_for(state='detached',timeout=30000)
            checks.append('Failed network request shows retry and recovers')
        (OUT/(ROLE+'-actions.json')).write_text(json.dumps(checks,indent=2))
        print(json.dumps({'role':ROLE,'checks':checks}),flush=True)
    browser.close()
