# PageNotary

**What did this web page say, and when? GenLayer validators each read the page now and must agree on whether it makes
a statement. The record keeps the time, the outcome, a quote copied from the page and a hash of its text, and it never
changes: reading the page again adds a new record.**

**Try it:** [pagenotary-bars26.vercel.app](https://pagenotary-bars26.vercel.app) (GenLayer Studio, test GEN only) ·
**Demo video (47 s):** [youtu.be/dDGiQB5YPLQ](https://youtu.be/dDGiQB5YPLQ)

Prices, refund promises, delivery dates, terms and official statements live on web pages, and web pages change. When
people later disagree about what a page said, the usual proofs are a screenshot, which is easy to fake, or one archive
service, which is one party to trust and may never have visited that page. PageNotary asks the validators of a GenLayer
contract to read the page themselves, at the moment someone asks, and keeps what they agreed on.

Two kinds of statement:

- **Exact words** (`QUOTE`). Code alone decides whether the page contains them. Case, spacing, curly quotes and dashes
  are ignored; nothing else is. No model is asked.
- **A statement** (`CLAIM`), in the asker's own words, such as *"GitHub Team costs $4 per user per month"*. A model reads
  the page text and answers `SAYS`, `CONTRADICTS` or `DOES_NOT_SAY`, and for the first two it must copy the passage that
  shows it. Code checks that the passage really is on the page. An answer whose quote is not on the page is `UNCLEAR`,
  so a model cannot invent evidence and a page cannot talk it into a record.

It is **not a fact-check**. A record says what a page said, not whether the page was right.

## Live run

Contract on GenLayer Studio:
[`0x87efC4de2FEC4FE6f7d9221EaD2BBCb32f3710B3`](https://explorer-studio.genlayer.com/address/0x87efC4de2FEC4FE6f7d9221EaD2BBCb32f3710B3).
Its deployed code is identical to [`contracts/page_notary.py`](contracts/page_notary.py)
(`node scripts/verify-code.mjs 0x87efC4de2FEC4FE6f7d9221EaD2BBCb32f3710B3`). We ran it on 8 December 2026 against real
pages. Every call is in [docs/REPRODUCTION.md](docs/REPRODUCTION.md).

| # | Page | Asked | Record |
|---|---|---|---|
| 0 | github.com/pricing | statement: "GitHub Team costs $4 per user per month" | **Says it**, quote: "Team Advanced collaboration for individuals and organizations $ 4 USD per user / month" |
| 1 | vercel.com/pricing | statement: "Vercel Pro costs $10 a month" | **Says otherwise**, quote: "Pro Popular $20 /mo." |
| 2 | python.org/downloads | exact words: "Download Python 3.15.2" | **Says it** (code only, the page has 23,188 characters of text) |
| 3 | github.com/pricing | exact words: "Team $2 per user/month" | **Does not say it** |
| – | `http://github.com/pricing` | statement | Refused: not a plain https:// page |
| 4 | github.com/pricing, ten minutes later | `recheck(0)` | **Says it**, change: `unchanged: SAYS` |
| 5 | [demo shop](https://pagenotary-demo-bars26.vercel.app/offer.html) | statement: "Orders placed before 20 December arrive before Christmas" | **Says it**, quote: "Orders placed before 20 December arrive before Christmas." |
| 6 | the demo shop after it changed its page | `recheck(5)` | **Says otherwise**, change: `SAYS -> CONTRADICTS`, quote: "Because of a carrier strike, orders no longer arrive before Christmas." Record 5 still reads **Says it**. |
| 7 | vercel.com/pricing, from the site with MetaMask | statement: "Vercel Pro costs $20 a month" | **Says it**, quote: "Pro Popular $20 /mo. Everything you need to build and scale your app." ([tx](https://explorer-studio.genlayer.com/tx/0x0fae3a41e8a30507a5ed90b8ea99d285656fc2362df71362da5c0602b858311c), FINALIZED) |

The demo shop's page was changed between records 5 and 6 ([before](demo-site/offer.before.html) and
[after](demo-site/offer.html) differ in one sentence). That is the case PageNotary is for: the shop
can change its page, but not the record of what it said.

## Why GenLayer

The question is about a web page someone else hosts, at a moment in time. A normal contract cannot read it, and an
oracle or archive that reads it for you is the party you then have to trust. On GenLayer every validator renders the
page itself, and a record exists only if they agree:

- each validator must reach the leader's outcome (`SAYS`, `CONTRADICTS`, `DOES_NOT_SAY` or `UNCLEAR`);
- for `SAYS` and `CONTRADICTS`, the leader's quote must be on the page **that validator rendered itself**, so a leader
  cannot bring a quote from a page nobody else saw;
- there is no "cautious leader" shortcut. A record is the notary's word, so an `UNCLEAR` record needs the validators to
  agree on that too.

Page sizes, hashes and each model's own choice of quote may differ between renders (ads, counters, personalisation), so
they are not compared. The hash in a record is of the text the leader rendered; the quote is what all of them found.

### What the model is shown

For a `CLAIM`, the page's visible text (scripts, styles and SVG icons removed) up to 16,000 characters, marked as page
content, the statement and the three answer words. Two rules keep it honest:

- A page longer than that is read in part, so a `DOES_NOT_SAY` there would only mean "not in the part read": it becomes
  `UNCLEAR` instead. Use exact words for long pages; code searches the whole text.
- A `SAYS` or `CONTRADICTS` must come with a passage of 8 to 400 characters copied from the part the model read.

## Who can do what

| Call | Who | What happens |
|---|---|---|
| `notarize(page_url, kind, statement)` | anyone | Validators read the page now and add a record. `kind` is `QUOTE` or `CLAIM`; the statement is 8 to 280 characters; the page a plain `https://` address on a public domain. |
| `recheck(record_id)` | anyone | Reads the same page for the same statement again and adds a record that says what changed (`unchanged: SAYS`, `SAYS -> CONTRADICTS`). |

The same page and statement can be read at most once every ten minutes. Records are never edited or removed.

Views (lists return at most 25 records, newest first): `get_record(id)`, `outcome_of(id)` for other contracts,
`latest(page_url, kind, statement)`, `history(id, start, limit)`, `list_records(start, limit)`,
`records_of_host(host, start, limit)`, `stats()`.

### For other contracts

A contract that pays out on what a page says (a delivery promise, a published price, a release note) can ask for a
`notarize` and then read `outcome_of(id)`: one of four words, decided by validators that read the page.

## Run it

```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/genvm-lint check contracts/page_notary.py
.venv/bin/python -m pytest tests/direct -q        # 55 tests, mocked pages and model
cd frontend && npm ci && npm test && npm run build
```

Deploy and run the live demo against Studio:

```bash
npm ci
node scripts/deploy.mjs                       # prints the contract address
node scripts/demo.mjs <contract> real         # GitHub, Vercel, python.org, a refusal
node scripts/demo.mjs <contract> recheck      # GitHub again after ten minutes
node scripts/demo.mjs <contract> demo-before  # the demo shop's delivery promise
node scripts/demo.mjs <contract> demo-after   # after the demo page takes it back
node scripts/reproduction.mjs                 # writes docs/REPRODUCTION.md
```

The demo shop page is [pagenotary-demo-bars26.vercel.app/offer.html](https://pagenotary-demo-bars26.vercel.app/offer.html)
(source in [demo-site/](demo-site/)). The frontend reads `NEXT_PUBLIC_STUDIO_CONTRACT` (default: the contract above);
its `/api/records` route caches reads at the CDN so visitors do not use up Studio's request budget.

## Limits

- **Studio only.** Test GEN, no value.
- **What the validators can render.** Pages behind a login, a paywall or a bot wall cannot be read; such a reading is
  `UNCLEAR`. Pages that differ per visitor (location, A/B tests) may get no record if validators see different words.
- **The leader's hash.** Validators render the page separately, so the text hash is the leader's render. The quote is
  the part every validator confirmed.
- **Long pages** are read in part for `CLAIM` (see above).
- **Not a fact-check.** It records what the page says.

## Credits

Built with GenLayer Studio, genlayer-js and genlayer-testing-suite. MIT License.
