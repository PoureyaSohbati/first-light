# Opens First Light in headless Chrome and takes screenshots.
# Usage: python3 tests/browser/run.py '<json list of steps>' [width height]
# Steps: "wait:ms", "shot:name", "js:code", "eval:code", "bot:" (start the autopilot), "click:selector", "tap:selector",
#        "swipe:dx,dy", "press:Key", "until:js-expression:ms"
# Env: LITE=1 lighter render, MOBILE=1 touch phone, THREE_DIR=path to three@0.180.0, SHOTS=screenshot folder
import asyncio, sys, json, threading, functools, http.server, socketserver, os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
NM = os.environ.get("THREE_DIR", "/home/claude/seedtest/node_modules/three")
SHOTS = os.environ.get("SHOTS", "/tmp/rifthub-shots")

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
h = functools.partial(Q, directory=ROOT); socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8793), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
from playwright.async_api import async_playwright

async def main(steps):
    os.makedirs(SHOTS, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1440, 900)
        mob = bool(os.environ.get("MOBILE"))
        ctx = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2 if mob else 1, has_touch=mob, is_mobile=mob)
        pg = await ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append("PAGEERROR: " + str(e)))
        async def cdn(route):
            path = route.request.url.split("three@0.180.0/")[1]
            await route.fulfill(path=os.path.join(NM, path), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
        await pg.route("**/cdn.jsdelivr.net/npm/three@0.180.0/**", cdn)
        await pg.route("**/fonts.googleapis.com/**", lambda r: r.abort()); await pg.route("**/fonts.gstatic.com/**", lambda r: r.abort())
        await pg.goto("http://127.0.0.1:8793/index.html?test" + ("&lite" if os.environ.get("LITE") else "")); await pg.wait_for_timeout(2500)
        for s in steps:
            k, _, v = s.partition(":")
            if k == "wait": await pg.wait_for_timeout(int(v))
            elif k == "shot": await pg.screenshot(path=f"{SHOTS}/{v}.png")
            elif k == "js": await pg.evaluate(v)
            elif k == "bot": await pg.evaluate(open(os.path.join(HERE, "bot.js")).read())
            elif k == "eval": print("EVAL", await pg.evaluate(v))
            elif k == "press": await pg.keyboard.press(v)
            elif k == "click": await pg.click(v)
            elif k == "tap": await pg.tap(v)
            elif k == "swipe":
                dx, dy = [int(n) for n in v.split(",")]
                await pg.mouse.move(W / 2, H / 2); await pg.mouse.down(); await pg.mouse.move(W / 2 + dx, H / 2 + dy, steps=4); await pg.mouse.up()
            elif k == "until":
                expr, ms = v.rsplit(":", 1)
                await pg.wait_for_function(expr, timeout=int(ms))
        print("\n".join(e for e in errs if "favicon" not in e and "GPU stall" not in e) or "no errors")
        await b.close()

asyncio.run(main(json.loads(sys.argv[1])))
