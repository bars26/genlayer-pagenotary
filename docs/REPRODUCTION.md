# Live run

Run by `scripts/demo.mjs` on GenLayer Studio with a throwaway account, **notary**, that asks for every reading.
PageNotary: [`0x87efC4de2FEC4FE6f7d9221EaD2BBCb32f3710B3`](https://explorer-studio.genlayer.com/address/0x87efC4de2FEC4FE6f7d9221EaD2BBCb32f3710B3).
To compare its code with this repository: `node scripts/verify-code.mjs 0x87efC4de2FEC4FE6f7d9221EaD2BBCb32f3710B3`. The run comes from [`demo-run.json`](demo-run.json).

## github: a price the page states

2026-12-08 13:31 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `notarize("https://github.com/pricing", "CLAIM", "GitHub Team costs $4 per user per month")` | ACCEPTED / SUCCESS | {"id": 0, "series": "73e730f35f03f499d966e7a90351df01", "url": "https://github.com/pricing", "host": "github.com", "kind": "CLAIM", "statement": "GitHub Team costs $4 per user per month", "outcome": "SAYS", "reason": "th… | [0x57f1f931…](https://explorer-studio.genlayer.com/tx/0x57f1f931df09fcb68835a265ad21670dc8acf6b649b281d502763808b034a8ec) |

## vercel: a price the page states differently

2026-12-08 13:31 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `notarize("https://vercel.com/pricing", "CLAIM", "Vercel Pro costs $10 a month")` | ACCEPTED / SUCCESS | {"id": 1, "series": "3932a21cf305cfab33def56b5dcc9900", "url": "https://vercel.com/pricing", "host": "vercel.com", "kind": "CLAIM", "statement": "Vercel Pro costs $10 a month", "outcome": "CONTRADICTS", "reason": "the pa… | [0xa51f3012…](https://explorer-studio.genlayer.com/tx/0xa51f3012fad47a17c730adc0159d10352c0aea12e08e44ad1df8db173d9e2575) |

## python.org: exact words, decided by code

2026-12-08 13:32 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `notarize("https://www.python.org/downloads/", "QUOTE", "Download Python 3.15.2")` | ACCEPTED / SUCCESS | {"id": 2, "series": "a19793b587aaf2151016cccb872cc13f", "url": "https://www.python.org/downloads/", "host": "www.python.org", "kind": "QUOTE", "statement": "Download Python 3.15.2", "outcome": "SAYS", "reason": "the page… | [0x0183ab0a…](https://explorer-studio.genlayer.com/tx/0x0183ab0afb260926bf1dfd45dc1cae19e10a4ebe4d9f48aed6c6457051c012e6) |

## github: exact words the page does not contain

2026-12-08 13:32 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `notarize("https://github.com/pricing", "QUOTE", "Team $2 per user/month")` | ACCEPTED / SUCCESS | {"id": 3, "series": "b17ed117d59de8496cec49faa63de8b3", "url": "https://github.com/pricing", "host": "github.com", "kind": "QUOTE", "statement": "Team $2 per user/month", "outcome": "DOES_NOT_SAY", "reason": "the page do… | [0x8b308ee4…](https://explorer-studio.genlayer.com/tx/0x8b308ee42449408610765e6c86b52947d1a47d5898dc5e0e6a4bcf7f4dea8007) |

## refused: a page that is not https

2026-12-08 13:32 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `notarize("http://github.com/pricing", "CLAIM", "GitHub Team costs $4 per user per month")` | ACCEPTED / ERROR | the page needs a plain https:// address on a public domain, up to 400 characters | [0x876eb1e8…](https://explorer-studio.genlayer.com/tx/0x876eb1e82d1f722db57f70169db8f979d14637ae4417d94dc2c7dc1ad5626c9f) |

## github: the same page and statement read again

2026-12-08 13:41 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `recheck(0)` | ACCEPTED / SUCCESS | {"id": 4, "series": "73e730f35f03f499d966e7a90351df01", "url": "https://github.com/pricing", "host": "github.com", "kind": "CLAIM", "statement": "GitHub Team costs $4 per user per month", "outcome": "SAYS", "reason": "th… | [0x07df47f7…](https://explorer-studio.genlayer.com/tx/0x07df47f708417e5c779f58b7464da99038fbba3b520a9e85d8d4fe5e170c4d4f) |

## demo shop: the page makes a delivery promise

2026-12-08 13:42 UTC. 

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `notarize("https://pagenotary-demo-bars26.vercel.app/offer.html", "CLAIM", "Orders placed before 20 December arrive befor…` | ACCEPTED / SUCCESS | {"id": 5, "series": "0cfda02398ca043fcc3c582c0a5268ba", "url": "https://pagenotary-demo-bars26.vercel.app/offer.html", "host": "pagenotary-demo-bars26.vercel.app", "kind": "CLAIM", "statement": "Orders placed before 20 D… | [0xabf0f79a…](https://explorer-studio.genlayer.com/tx/0xabf0f79a1e745b575ea338c1aa6dba4822d716f8f383c397e14f50e6dc4be90e) |

## demo shop: the promise is taken back, the earlier record stays

2026-12-08 13:52 UTC. record 5 still reads SAYS

| Who | Call | Status | Result | Transaction |
|---|---|---|---|---|
| notary | `recheck(5)` | ACCEPTED / SUCCESS | {"id": 6, "series": "0cfda02398ca043fcc3c582c0a5268ba", "url": "https://pagenotary-demo-bars26.vercel.app/offer.html", "host": "pagenotary-demo-bars26.vercel.app", "kind": "CLAIM", "statement": "Orders placed before 20 D… | [0x41595d5e…](https://explorer-studio.genlayer.com/tx/0x41595d5ec2f1fffaf6f3bfff41439946a629f8b1566d25a5590d24a8706ad248) |

## Totals

`stats()` after the run: records 7, pages 5, SAYS 4, CONTRADICTS 2, DOES_NOT_SAY 1, UNCLEAR 0.
