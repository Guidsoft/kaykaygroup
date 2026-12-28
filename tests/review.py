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
        assert page.locator("video.welcome-film").count()==1
        assert page.locator(".door-portal,.stationary-guide").count()==0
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
        kayleo=page.get_by_role("link",name="Visit Kayleo Studio website (opens in a new tab)")
        assert kayleo.count()==1
        assert kayleo.locator(".kayleo-logo-crop img").get_attribute("src")=="/brands/kayleo-studio-poster.webp"
        kayleo.locator("img").evaluate("(i)=>{i.loading='eager';}")
        page.wait_for_function("document.querySelector('.kayleo-logo-crop img').complete && document.querySelector('.kayleo-logo-crop img').naturalWidth===2048")
        assert kayleo.locator("h3").inner_text()=="Kayleo Studio"
        page.wait_for_selector(".single-entrance.phase-opening")
        film=page.locator("video.welcome-film")
        page.wait_for_function("document.querySelector('.welcome-film').currentTime > 0.3")
        assert film.evaluate("(v)=>v.muted && v.playsInline && v.duration>3 && v.duration<5")
        assert page.locator("audio").count()==0
        assert film.evaluate("(v)=>v.muted")
        page.wait_for_selector(".single-entrance.phase-bridging")
        # No dual fade or prematurely cut-off welcome pose: the last video
        # frame stays opaque and no card animation has started yet.
        assert film.evaluate("(v)=>v.ended && v.currentTime>=v.duration-.05")
        assert page.locator(".opening-stage").evaluate("(el)=>getComputedStyle(el).opacity==='1' && getComputedStyle(el).visibility==='visible'")
        assert page.locator(".entity-logo-grid").get_attribute("inert") is not None
        assert page.locator(".entity-logo-grid[data-animate='true']").count()==0
        assert page.locator(".entity-logo-tile").evaluate_all("(cards)=>cards.every(c=>Number(getComputedStyle(c).opacity)===0)")
        page.wait_for_selector(".single-entrance.phase-presenting")
        assert page.locator(".welcome-view").evaluate("(el)=>getComputedStyle(el).opacity==='1'")
        assert page.locator(".entity-logo-grid[data-animate='true']").count()==1
        assert page.locator(".entity-logo-grid").get_attribute("inert") is not None
        timing=page.locator(".entity-logo-tile").evaluate_all("(cards)=>cards.map(c=>[c.dataset.effect,parseFloat(getComputedStyle(c).animationDelay)])")
        assert len({a[0] for a in timing})==len(expected),timing
        assert all(timing[i][1]<timing[i+1][1] for i in range(len(timing)-1)),timing
        page.wait_for_selector(".single-entrance.phase-open",timeout=12000)
        assert page.evaluate("location.hash")==""
        assert page.locator(".welcome-view").is_visible()
        assert page.locator("img[src='/experience/entity-welcome-guide.webp']").is_visible()
        assert page.locator(".entity-logo-tile").first.is_visible()
        if width>700:
            assert page.locator(".entity-logo-grid").bounding_box()["x"] < page.locator(".welcome-portrait").bounding_box()["x"]

        page.get_by_role("button",name="Replay entrance").click()
        page.wait_for_selector(".single-entrance.phase-opening")
        page.wait_for_selector(".single-entrance.phase-open",timeout=12000)
        page.get_by_role("button",name="Replay with sound",exact=True).click()
        page.wait_for_function("!document.querySelector('video').muted && !document.querySelector('video').paused && document.querySelector('video').currentTime>0.1")
        assert film.evaluate("(v)=>v.volume<=0.65 && v.duration>=3")
        page.wait_for_selector(".single-entrance.phase-open",timeout=12000)
        assert page.locator(".entity-logo-tile[data-chimed='true']").count()==len(expected)
        assert film.evaluate("(v)=>v.muted && v.paused")
        page.get_by_role("button",name="Replay with sound",exact=True).click()
        page.wait_for_function("!document.querySelector('video').muted && !document.querySelector('video').paused")
        page.get_by_role("button",name="Mute sound",exact=True).click()
        assert film.evaluate("(v)=>v.muted")
        page.wait_for_selector(".single-entrance.phase-open",timeout=12000)
        assert page.locator(".entity-logo-tile[data-chimed='true']").count()==0
        page.get_by_role("button",name="Replay with sound",exact=True).click()
        page.wait_for_function("!document.querySelector('video').muted && !document.querySelector('video').paused")
        page.get_by_role("button",name="Skip animation",exact=True).click()
        assert film.evaluate("(v)=>v.muted && v.paused")
        page.goto(BASE,wait_until="load")
        page.get_by_role("link",name="Our technology products",exact=True).click()
        page.wait_for_function("location.hash==='#products'")
        assert page.locator(".single-entrance.phase-open").count()==1
        page.goto(BASE,wait_until="load")
        page.get_by_role("button",name="Skip animation").click()
        page.wait_for_function("location.hash==='#entities'")
        assert page.locator(".welcome-view").is_visible()
        assert page.locator("img[src='/experience/entity-welcome-guide.webp']").is_visible()
        if width<900:
            page.locator(".mobile-nav summary").click()
            assert page.locator(".mobile-nav nav a").first.is_visible()
            page.locator(".mobile-nav nav a").first.click()
            page.wait_for_url("**/about/")
        page.goto(BASE,wait_until="load")
        page.locator("img").evaluate_all("(imgs)=>imgs.forEach(i=>i.loading='eager')")
        page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
        for img in page.locator("img").all(): img.evaluate("(i)=>i.decode()")
        page.wait_for_selector(".single-entrance.phase-open",timeout=12000)
        page.screenshot(path=f"/tmp/kkg-{width}.png",full_page=True)
        page.close()
        print(f"PASS: {width}px, 10 routes, no overflow, original images load, exact ordered external links, nav")
    page=browser.new_page(reduced_motion="reduce")
    page.goto(BASE,wait_until="load")
    page.wait_for_selector(".single-entrance.phase-open")
    assert not page.get_by_role("button",name="Replay entrance").is_visible()
    assert not page.get_by_role("button",name="Replay with sound").is_visible()
    assert page.locator("video").evaluate("(v)=>v.muted && v.paused")
    assert page.locator(".entity-logo-tile").first.is_visible()
    page.close()
    page=browser.new_page()
    for file in ("robots.txt","sitemap.xml"):
        assert page.goto(BASE+"/"+file).status==200
    browser.close()
print("All responsive and directory checks passed.")
