"""Optional Chromium checks. Run from the project root after setup."""
import os, subprocess, time, uuid
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

output = Path("browser-results")
output.mkdir(exist_ok=True)
config = dict(line.split("=", 1) for line in Path(".env").read_text().splitlines() if "=" in line)
password = os.getenv("MARTIN_PASSWORD", config["MARTIN_PASSWORD"])
database = "sada_browser_" + uuid.uuid4().hex
env = dict(os.environ, PORT="0", DB_NAME=database, SESSION_SECONDS="10")
node = ["node", "--env-file=.env"]
server = subprocess.Popen(node + ["src/server.js"], env=env, stdout=subprocess.PIPE, text=True)
try:
    line = server.stdout.readline().strip()
    assert line.startswith("SADA ready on http://127.0.0.1:")
    url = line.split()[-1]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        print("Chromium", browser.version)
        page = browser.new_page(viewport={"width":1280,"height":920}, device_scale_factor=1.5)
        page.set_default_timeout(6000)
        def snap(name, selector=None):
            target = page.locator(selector).first if selector else page
            target.screenshot(path=output / (name+".png"))
        def login():
            page.fill("#password", password)
            with page.expect_response("**/api/session") as reply:
                page.click("#login button:first-of-type")
            assert reply.value.status == 200
            page.wait_for_selector("#workspace")
        def fill(instrument, note, action):
            page.select_option("#instrument",instrument)
            page.fill("#date","2026-12-29")
            page.fill("#note",note)
            page.fill("#action",action)
        def save(method,status):
            with page.expect_response(lambda r: r.request.method==method and "/api/observations" in r.url) as reply:
                page.click("#save")
            assert reply.value.status==status
            print(method,reply.value.request.url.removeprefix(url),status)
            return reply.value.json()
        page.goto(url)
        login()
        page.wait_for_selector(".empty")
        print("PASS empty list")
        fill("Oud","The low strings buzz in my monitor.","Move the mic away from the bridge.")
        item=save("POST",201)["item"]
        page.wait_for_selector("article")
        with page.expect_response("**/api/observations") as reply:
            page.reload()
        assert reply.value.status==200 and reply.value.json()["items"]==[item]
        print("PASS reload GET 200",item["_id"])
        snap("before","article")
        page.click(".edit")
        page.select_option("#status","Resolved")
        page.fill("#action","Moved the mic back. The buzz is gone.")
        changed=save("PATCH",200)["item"]
        assert changed["_id"]==item["_id"] and changed["status"]=="Resolved"
        expect(page.locator(".badge")).to_have_text("Resolved")
        expect(page.locator("#notice")).to_have_text("Oud observation updated.")
        snap("desktop")
        snap("after","article")
        page.set_viewport_size({"width":360,"height":845})
        page.locator("#logout").focus()
        page.keyboard.press("Tab")
        expect(page.locator("#new")).to_be_focused()
        outline=page.eval_on_selector("#new","e=>getComputedStyle(e).outline")
        assert "solid" in outline and "3px" in outline
        print("PASS Tab from Sign out to Add observation",outline)
        snap("focus",".intro")
        page.keyboard.press("Enter")
        expect(page.locator("#instrument")).to_be_focused()
        arabic="صوت الناي ضعيف"
        fill("Nay",arabic,"Check the monitor level.")
        page.route("**/api/observations",lambda route: route.abort("internetdisconnected"),times=1)
        page.click("#save")
        page.wait_for_selector("#issue:not(:empty)")
        assert page.input_value("#note")==arabic
        snap("failed","#editor")
        print("PASS interrupted request kept draft")
        time.sleep(10.5)
        assert save("POST",401)["error"]["code"]=="SESSION"
        page.wait_for_selector("#authError:not(:empty)")
        snap("expired","#login")
        login()
        assert page.input_value("#note")==arabic
        assert save("POST",201)["item"]["note"]==arabic
        expect(page.locator("article")).to_have_count(2)
        expect(page.locator("#notice")).to_have_text("Nay observation saved.")
        rtl=page.locator(".sound[lang=ar]")
        expect(rtl).to_have_text(arabic)
        assert rtl.evaluate("e=>getComputedStyle(e).direction")=="rtl"
        assert page.evaluate("document.documentElement.scrollWidth<=360 && innerWidth===360")
        page.evaluate("scrollTo(0,0)")
        snap("phone")
        snap("arabic","article")
        print("PASS expiry, sign-in and retry. RTL note, 360px without horizontal overflow")
        page.once("dialog",lambda dialog:dialog.accept())
        with page.expect_response(lambda r:r.request.method=="DELETE") as reply:
            page.locator(".remove").first.click()
        assert reply.value.status==204
        expect(page.locator("article")).to_have_count(1)
        expect(page.locator("article h3")).to_have_text("Oud")
        page.click("#logout")
        page.wait_for_selector("#login")
        assert page.request.get(url+"/api/observations").status==401
        print("PASS delete 204, Oud retained, logout followed by GET 401")
        browser.close()
finally:
    if server.poll() is None:
        server.terminate()
    server.wait(timeout=10)
    subprocess.run(node+["--input-type=module","-e","""
      import { MongoClient } from 'mongodb';
      const db = process.env.DB_NAME;
      if (!/^sada_browser_[0-9a-f]{32}$/.test(db)) throw Error('Unexpected database');
      const client = new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});
      try { await client.db(db).dropDatabase(); } finally { await client.close(); }
    """],env=env,check=True)
