"""Ask the page's agents with a local language model and save what happened.

Runs the real page in headless Edge against a model served by Ollama on this computer,
presses "Allow once" on each approval card, and keeps the steps and the answer the page
showed. Nothing is edited afterwards.

    node tools/build.mjs && node tools/serve.mjs      (in another terminal)
    python eval/record.py --model qwen3-vl:4b-instruct
"""
import argparse
import json
import time
from datetime import date
from pathlib import Path

from playwright.sync_api import sync_playwright

QUESTIONS = [
    "Which varieties must be regrown this season, and why?",
    "Until which year can Red Quill onion wait?",
    "Ask Orrin Fell Seed Library if it could grow pel-flour-dusk (Zea mays, last-chance).",
    "Could Dusk Flour maize grow in plot P3? Have it checked.",
    "Agree a season plan with the other libraries.",
]


def ask(page, question, limit=150):
    page.fill("#ask", question)
    page.click("#chat-form button")
    asked, start = [], time.time()
    while time.time() - start < limit:
        page.wait_for_timeout(250)
        for box in ("#chat-consent .consent", "#consent .consent"):
            if page.locator(box).count():
                asked.append(page.locator(f"{box} h3").inner_text())
                page.click(f"{box} button.primary")
        if page.locator("dialog").count():
            asked.append(page.locator("dialog h2").inner_text())
            page.locator("dialog button").last.click()
        if not page.evaluate("lastGoodSeason.chat.busy"):
            break
    return {**page.evaluate("lastGoodSeason.chat.last"), "asked_visitor": asked}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="qwen3-vl:4b-instruct")
    parser.add_argument("--router", default="http://localhost:11434/v1")
    parser.add_argument("--site", default="http://localhost:8120/")
    parser.add_argument("--out", default="eval/results/conversations.json")
    parser.add_argument("--publish", help="also write the steps and answers for the page to play")
    args = parser.parse_args()
    done = []
    with sync_playwright() as play:
        browser = play.chromium.launch(channel="msedge", headless=True)
        for question in QUESTIONS:
            page = browser.new_page()
            page.goto(args.site)
            page.wait_for_selector("html[data-ready=yes]")
            page.click("#settings summary")
            page.fill("#set-router", args.router)
            page.fill("#set-model", args.model)
            page.click("#model-form button[type=submit]")
            page.locator("#set-clear").wait_for(state="visible")
            result = ask(page, question)
            done.append(result)
            print(f"\n> {question}\n  {[s['text'] for s in result.get('steps', [])]}\n  {result.get('answer') or result.get('error')}")
            page.close()
        browser.close()
    file = {"recorded": date.today().isoformat(), "model": args.model, "conversations": done}
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(file, indent=1), encoding="utf-8")
    if args.publish:
        keys = ("question", "seconds", "steps", "answer")
        file["conversations"] = [{key: item[key] for key in keys} for item in done if item.get("answer")]
        Path(args.publish).write_text(json.dumps(file, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


main()
