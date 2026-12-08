"""Shared helpers for the direct-mode tests: pages are mocked, and the model answers what each test says."""

import json
import re
import sys

PATH = "contracts/page_notary.py"
NOW = "2026-12-09T12:00:00Z"
LATER = "2026-12-09T12:11:00Z"  # past the ten-minute gap
PAGE = "https://shop.example.org/pricing"
OTHER = "https://docs.example.net/terms"

FILLER = "<p>Teams use us to plan gardens, share tools and keep track of every bed across the city.</p>" * 3


def page(body, title="Lumen Pricing"):
    return (f"<html><head><title>{title}</title><script>var plan='Pro costs $99';</script><style>p{{}}</style></head>"
            f"<body><h1>Pricing</h1>{body}{FILLER}</body></html>")


PRICE_20 = page("<p>The Pro plan costs $20 a month, billed yearly.</p><p>Refunds within 30 days, no questions asked.</p>")
PRICE_25 = page("<p>The Pro plan costs $25 a month, billed yearly.</p><p>Refunds within 14 days.</p>")
NO_PRICE = page("<p>Contact sales for a quote.</p>")
EMPTY = "<html><body><div id='app'></div></body></html>"

CLAIM_20 = "The Pro plan costs $20 a month"
SAYS_20 = json.dumps({"verdict": "SAYS", "quote": "The Pro plan costs $20 a month, billed yearly."})
CONTRA_25 = json.dumps({"verdict": "CONTRADICTS", "quote": "The Pro plan costs $25 a month, billed yearly."})
SILENT = json.dumps({"verdict": "DOES_NOT_SAY", "quote": ""})


def at(vm, ts):
    vm.warp(ts)
    raw = getattr(sys.modules.get("genlayer.gl"), "message_raw", None)
    if isinstance(raw, dict):
        raw["datetime"] = ts


def serve(vm, html=PRICE_20, answer=SAYS_20, pages=(PAGE, OTHER), extra=()):
    """Mock the pages and the model. `extra` is a list of (prompt regex, answer) tried before `answer`."""
    vm.clear_mocks()
    if html is not None:
        for p in pages:
            vm.mock_web("^" + re.escape(p) + "$", {"method": "GET", "response": {"status": 200, "headers": {}, "body": html.encode()}})
    for pattern, a in extra:
        vm.mock_llm(pattern, a)
    vm.mock_llm(r"(?s).*", answer)


class Notary:
    """A deployed PageNotary. notarize() and recheck() mock the page first and return the parsed result."""

    def __init__(self, vm, deploy, who):
        self.vm, self.who = vm, who
        at(vm, NOW)
        vm.sender = who
        self.c = deploy(PATH)

    def notarize(self, url=PAGE, kind="CLAIM", statement=CLAIM_20, **serve_args):
        serve(self.vm, **serve_args)
        self.vm.sender = self.who
        return json.loads(self.c.notarize(url, kind, statement))

    def recheck(self, rid, **serve_args):
        serve(self.vm, **serve_args)
        self.vm.sender = self.who
        return json.loads(self.c.recheck(rid))

    def record(self, rid):
        return json.loads(self.c.get_record(rid))

    def history(self, rid, start=0, limit=25):
        return json.loads(self.c.history(rid, start, limit))

    def stats(self):
        return json.loads(self.c.stats())
