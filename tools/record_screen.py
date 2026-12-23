"""Record submission/video-screen.mp4: the real pages, driven at a calm pace, without sound.

    node tools/build.mjs && node tools/serve.mjs      (in another terminal)
    python tools/record_screen.py

With --live it records the published sites instead, and needs no local server.

The times match submission/script.md. A drawn pointer shows where the clicks happen; nothing
else is added to the picture. Needs Edge, Playwright and imageio-ffmpeg.
"""
import base64
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://runra111.github.io/pellworth-seed-library/" if "--live" in sys.argv else "http://localhost:8120/"
LENGTH = 103.0
POINTER = """() => {
  const dot = document.createElement('div');
  dot.id = 'recording-pointer';
  dot.style.cssText = 'position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px;border-radius:50%;background:rgb(255 255 255 / .55);border:3px solid #2b0f1e;pointer-events:none;z-index:2147483647;transform:translate(1500px,700px)';
  document.body.append(dot);
  addEventListener('mousemove', (e) => { (document.querySelector('dialog[open]') || document.body).append(dot); dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
}"""
SCROLL = """([top, ms]) => new Promise((done) => {
  document.documentElement.style.scrollBehavior = 'auto';
  const from = scrollY, start = performance.now();
  const step = (now) => { const t = Math.min(1, (now - start) / ms), e = t * t * (3 - 2 * t); scrollTo(0, from + (top - from) * e); t < 1 ? requestAnimationFrame(step) : done(); };
  requestAnimationFrame(step);
})"""


class Recorder:
    def __init__(self, page, folder):
        self.page, self.folder, self.frames, self.mouse = page, folder, [], (1500, 700)
        self.cdp = page.context.new_cdp_session(page)
        self.cdp.on("Page.screencastFrame", self.frame)

    def frame(self, event):
        path = self.folder / f"{len(self.frames):05d}.jpg"
        path.write_bytes(base64.b64decode(event["data"]))
        self.frames.append((event["metadata"]["timestamp"], path))
        self.cdp.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})

    def begin(self):
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": 1920, "maxHeight": 1080, "everyNthFrame": 1})
        self.start = time.time()

    def at(self, second):
        late = time.time() - self.start - second
        if late > 0.4:
            print(f"  {late:.1f} s late at {second}")
        while time.time() - self.start < second:
            self.page.wait_for_timeout(min(50, max(1, 1000 * (self.start + second - time.time()))))

    def move(self, locator, steps=26):
        locator.first.wait_for()
        box = locator.first.bounding_box()
        x, y = box["x"] + min(box["width"] / 2, 150), box["y"] + box["height"] / 2
        x0, y0 = self.mouse
        for i in range(1, steps + 1):
            t = i / steps
            e = t * t * (3 - 2 * t)
            self.page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e)
            self.page.wait_for_timeout(16)
        self.mouse = (x, y)

    def click(self, locator):
        self.move(locator)
        self.page.wait_for_timeout(250)
        locator.first.click()

    def scroll(self, selector, offset=0, ms=1400):
        top = self.page.evaluate("([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY + o", [selector, offset])
        self.page.evaluate(SCROLL, [top, ms])

    def save(self, out):
        self.cdp.send("Page.stopScreencast")
        first = self.frames[0][0]
        lines = []
        for (stamp, path), after in zip(self.frames, self.frames[1:] + [(first + LENGTH, None)]):
            lines += [f"file '{path.name}'", f"duration {max(0.001, after[0] - stamp):.4f}"]
        lines.append(f"file '{self.frames[-1][1].name}'")
        (self.folder / "list.txt").write_text("\n".join(lines), encoding="utf-8")
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-f", "concat", "-i", "list.txt", "-vf", "fps=30,scale=1920:1080:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p", "-t", str(LENGTH), "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-an", "-movflags", "+faststart", str(out)], check=True, cwd=self.folder)


def main():
    with sync_playwright() as play, tempfile.TemporaryDirectory() as folder:
        browser = play.chromium.launch(channel="msedge", headless=True, args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page.goto(SITE + "start.html")  # warm the cache, so the last page opens at once
        page.goto(SITE)
        page.locator("#garden-note").wait_for(state="visible")
        page.wait_for_timeout(800)
        page.evaluate(POINTER)
        r = Recorder(page, Path(folder))
        r.begin()

        # 0:00 the trays
        r.at(8)
        r.move(page.locator(".tray svg").nth(4))
        # 0:13 the year ruler
        r.at(13)
        page.focus("#year")
        for second in range(9):
            r.at(13.6 + second * 0.75)
            page.keyboard.press("ArrowRight")
        r.at(23)
        page.locator("#year").fill("2027")
        # 0:25 our plots
        r.at(25)
        r.scroll("#season", -10)
        r.at(29)
        r.move(page.locator(".field .ground").first)
        # 0:37 ask, and the approval cards
        r.at(37)
        r.click(page.locator("#run-round"))
        r.at(43.5)
        r.click(page.locator("#consent").get_by_role("button", name="Allow once"))
        r.at(47.5)
        r.click(page.locator("#consent").get_by_role("button", name="Allow once"))
        # 0:50 the plan
        r.at(50)
        r.scroll("#fields", -70)
        r.at(58)
        r.move(page.locator(".tally").nth(1))
        # 1:04 what was said
        r.at(64)
        r.scroll("#outcome", -40)
        r.at(66)
        r.click(page.locator("#calls-box summary").first)
        r.at(67.4)
        r.scroll("#calls-box", -330, 900)
        # 1:11 a bad planting
        r.at(71)
        page.select_option("#try-lot", "pel-flour-dusk")
        page.select_option("#try-plot", "P3")
        r.at(72.5)
        r.click(page.locator("#try button"))
        # 1:19 the assistant
        r.at(79)
        r.scroll("#assistant", 0)
        r.at(81.5)
        r.click(page.locator("#suggestions button").nth(1))
        r.at(84.5)
        r.click(page.locator("#chat-consent").get_by_role("button", name="Allow once"))
        # 1:32 the starter kit
        r.at(92)
        page.goto(SITE + "start.html")
        page.wait_for_selector("#partners input")
        page.evaluate(POINTER)
        r.at(93.5)
        r.click(page.locator("#example"))
        r.at(95.5)
        r.scroll("#make", -760, 1500)
        r.at(98)
        with page.expect_download():
            r.click(page.locator("#make"))
        r.at(LENGTH + 0.3)
        out = ROOT / "submission/video-screen.mp4"
        out.parent.mkdir(exist_ok=True)
        r.save(out)
        print(f"Saved {out}, {len(r.frames)} pictures")
        browser.close()


main()
