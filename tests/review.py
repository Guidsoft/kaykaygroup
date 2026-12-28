"""Review exported website on a running local HTTP server. Requires Python playwright."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os

BASE="http://127.0.0.1:8766"
routes=["/","/about/","/chairman/","/businesses/","/technology/","/social-impact/","/careers/","/contact/","/privacy/","/terms/"]
expected=[
    "https://inviktus.in","https://kaykayconsulting.in","https://kaykayenterprises.com","https://kaykayblogs.com","https://kaykayinfraas.com","https://kaykaystudios.com","https://guidsoft.in","https://srijyothirvaasthu.in","https://guru-foundation.org/"
]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
    for width,height in [(1440,1000),(768,1024),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        for route in routes:
            response=page.goto(BASE+route,wait_until="load")
            assert response.status==200,(route,response.status)
            assert page.locator("h1").count()==1,route
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),(route,width,"overflow")
            page.locator("img").evaluate_all("(imgs)=>imgs.forEach(i=>i.loading='eager')")
            page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
            assert not errors,(route,errors)
        page.goto(BASE,wait_until="load")
        assert page.locator(".door-portal .door-leaf").count()==1
        assert page.locator("img.stationary-guide").count()==1
        assert page.locator(".guide-walk-pose,.guide-step-pose,.guide-turn-pose").count()==0
        assert page.locator(".entity-logo-tile").count()==len(expected)
        links=page.locator(".entity-logo-tile").evaluate_all("(links)=>links.map(a=>({href:a.getAttribute('href'),target:a.target,rel:a.rel}))")
        assert [a["href"] for a in links]==expected,links
        assert all(a["target"]=="_blank" and "noopener" in a["rel"] for a in links)
        assert page.locator("a[href='#entities']").count()==1
        assert page.locator("a[href='#products']").count()==1
        products=page.locator(".product-card").evaluate_all("(links)=>links.map(a=>({href:a.getAttribute('href'),target:a.target,rel:a.rel}))")
        assert [a["href"] for a in products]==["https://kaynest.in","https://kaycraft.in","https://kayleo.in"]
        assert all(a["target"]=="_blank" and "noopener" in a["rel"] for a in products)
        page.wait_for_selector(".single-entrance.phase-opening")
        guide=page.locator(".stationary-guide")
        original=guide.bounding_box()
        door=page.locator(".single-door")
        closed=door.bounding_box()
        page.wait_for_timeout(1900)
        later=guide.bounding_box()
        assert all(abs(original[k]-later[k])<1 for k in ("x","y","width","height")),(original,later)
        swung=door.bounding_box()
        assert swung["width"]<closed["width"],(closed,swung)
        page.wait_for_selector(".single-entrance.phase-open",timeout=8000)
        assert page.evaluate("location.hash")==""
        assert page.locator(".welcome-view").is_visible()
        assert page.locator(".entity-logo-tile").first.is_visible()
        page.get_by_role("button",name="Replay entrance").click()
        page.wait_for_selector(".single-entrance.phase-opening")
        page.wait_for_selector(".single-entrance.phase-open",timeout=8000)
        page.goto(BASE,wait_until="load")
        page.get_by_role("link",name="Our technology products",exact=True).click()
        page.wait_for_function("location.hash==='#products'")
        assert page.locator(".single-entrance.phase-open").count()==1
        page.goto(BASE,wait_until="load")
        page.get_by_role("button",name="Skip animation").click()
        page.wait_for_function("location.hash==='#entities'")
        assert page.locator(".welcome-view").is_visible()
        if width<900:
            page.locator(".mobile-nav summary").click()
            assert page.locator(".mobile-nav nav a").first.is_visible()
            page.locator(".mobile-nav nav a").first.click()
            page.wait_for_url("**/about/")
        page.goto(BASE,wait_until="load")
        page.locator("img").evaluate_all("(imgs)=>imgs.forEach(i=>i.loading='eager')")
        page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
        for img in page.locator("img").all(): img.evaluate("(i)=>i.decode()")
        page.wait_for_selector(".single-entrance.phase-open",timeout=8000)
        page.screenshot(path=f"/tmp/kkg-{width}.png",full_page=True)
        page.close()
        print(f"PASS: {width}px, 10 routes, no overflow, original images load, exact ordered external links, nav")
    page=browser.new_page(reduced_motion="reduce")
    page.goto(BASE,wait_until="load")
    page.wait_for_selector(".single-entrance.phase-open")
    assert not page.get_by_role("button",name="Replay entrance").is_visible()
    assert page.locator(".entity-logo-tile").first.is_visible()
    page.close()
    page=browser.new_page()
    for file in ("robots.txt","sitemap.xml"):
        assert page.goto(BASE+"/"+file).status==200
    browser.close()
print("All responsive and directory checks passed.")
