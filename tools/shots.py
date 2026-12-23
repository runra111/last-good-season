"""Take the screenshots in submission/shots from the real pages (3:2, 2400 x 1600).

    node tools/build.mjs && node tools/serve.mjs      (in another terminal)
    python tools/shots.py

With --live it uses the published sites instead, and needs no local server.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

LIVE = "--live" in sys.argv
HOME = "https://runra111.github.io/pellworth-seed-library/" if LIVE else "http://localhost:8120/"
GARDEN = "https://runra111.github.io/quillon-street-garden/" if LIVE else "http://localhost:8123/"
OUT = Path(__file__).resolve().parents[1] / "submission/shots"


def top(page, selector, offset=0):
    page.evaluate("([s, o]) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY + o); }", [selector, offset])
    page.wait_for_timeout(500)


def allow(page, holder, times):
    for _ in range(times):
        page.locator(f"{holder} .consent").get_by_role("button", name="Allow once").click()
        page.wait_for_timeout(500)


with sync_playwright() as play:
    OUT.mkdir(parents=True, exist_ok=True)
    browser = play.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width": 1500, "height": 1000}, device_scale_factor=1.6)

    def shot(name):
        page.screenshot(path=OUT / f"{name}.png")

    page.goto(HOME)
    page.locator("#garden-note").wait_for(state="visible")
    page.wait_for_timeout(600)
    shot("1-seed-trays-2027")
    page.click("#run-round")
    page.locator("#consent .consent").wait_for()
    top(page, "#season", -10)
    shot("2-approval-before-contact")
    allow(page, "#consent", 2)
    page.locator("#outcome .tally").first.wait_for()
    page.mouse.move(5, 5)
    top(page, "#fields", -20)
    shot("3-agreed-season-plan")
    page.locator("#recorded-list button").nth(2).click()
    page.click("#suggestions button:nth-child(2)")
    allow(page, "#chat-consent", 1)
    page.mouse.move(5, 5)
    top(page, "#assistant", 0)
    shot("4-agents-ask-another-library")
    page.goto(HOME + "start.html")
    page.wait_for_selector("#partners input")
    page.click("#example")
    page.click("#check button")
    page.locator("#check-report li").nth(11).wait_for()
    page.mouse.move(5, 5)
    top(page, "body")
    shot("5-start-a-library")
    page.goto(GARDEN)
    page.locator("#suggestions button").first.wait_for()
    page.click("#find")
    allow(page, "#consent", 3)
    page.locator("#found .big").wait_for()
    page.mouse.move(5, 5)
    top(page, "body")
    shot("6-garden-calls-from-outside")
    browser.close()
