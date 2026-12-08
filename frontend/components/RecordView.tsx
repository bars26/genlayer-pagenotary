"use client";

import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { KIND, OUTCOME, formatTime, nextReading, short, type NotaryRecord } from "@/lib/contracts/types";
import { useWallet } from "@/lib/genlayer/wallet";
import { useNow } from "@/lib/hooks/useNow";
import { useRecord, useWrite } from "@/lib/hooks/usePageNotary";
import { addressUrl } from "@/lib/network";
import { Notice, StateTag } from "./Field";
import { Pager } from "./Pager";
import { Button } from "./ui/button";

function Quote({ r }: { r: NotaryRecord }) {
  if (!r.quote) return null;
  return (
    <figure className="space-y-2">
      <blockquote className="display border-l-4 border-accent pl-4 text-lg">“{r.quote}”</blockquote>
      {r.context && (
        <figcaption className="text-xs text-muted-foreground">
          Around it, as the leader read the page (lower case): <span className="italic">…{r.context}…</span>
        </figcaption>
      )}
    </figure>
  );
}

export function RecordView({ id }: { id: number }) {
  const [start, setStart] = useState(0);
  const { data, error, isLoading, refetch } = useRecord(id, start);
  const { address } = useWallet();
  const { write, pending } = useWrite();
  const now = useNow(30_000);

  if (isLoading) return <p className="text-sm text-muted-foreground">Reading record {id}…</p>;
  if (error) return <Notice retry={() => refetch()}>Could not read the contract: {error.message}</Notice>;
  const r = data?.record;
  if (!r) return <Notice>There is no record {id}. <a className="underline" href="#/">Back to all records</a></Notice>;
  const o = OUTCOME[r.outcome];
  const newest = data!.history[0];
  const wait = newest ? nextReading(newest.at, now) : "";

  return (
    <article className="space-y-8">
      <a href="#/" className="text-sm text-accent underline">← All records</a>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <StateTag tone={o.tone}>{o.label}</StateTag>
          <span className="text-sm text-muted-foreground">Record #{r.id} · {KIND[r.kind].label.toLowerCase()} · {formatTime(r.at)}</span>
        </div>
        <h1 className="display text-3xl leading-tight">“{r.statement}”</h1>
        <p>
          <a className="inline-flex items-center gap-1 break-all text-accent underline" href={r.url} target="_blank" rel="noopener noreferrer nofollow">
            {r.url} <ExternalLink className="size-3.5 shrink-0" />
          </a>
        </p>
        <p className="text-sm">
          {o.blurb} <span className="text-muted-foreground">Reason: {r.reason}.</span>
        </p>
      </header>

      <Quote r={r} />

      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
        <dt className="text-muted-foreground">Read at</dt>
        <dd>{formatTime(r.at)}</dd>
        <dt className="text-muted-foreground">Title or first heading</dt>
        <dd>{r.title || "none"}</dd>
        <dt className="text-muted-foreground">Page text</dt>
        <dd>{r.text_chars ? `${r.text_chars.toLocaleString("en-US")} characters` : "none"}</dd>
        <dt className="text-muted-foreground">Text hash (sha256)</dt>
        <dd className="mono break-all text-xs">{r.text_sha256 || "none"}</dd>
        <dt className="text-muted-foreground">Asked by</dt>
        <dd>
          <a className="mono underline" href={addressUrl(r.by)} target="_blank" rel="noopener noreferrer">{short(r.by)}</a>
        </dd>
        <dt className="text-muted-foreground">Since the last reading</dt>
        <dd>{r.change}</dd>
      </dl>

      <section className="brand-card space-y-3 p-5">
        <h2 className="text-lg font-semibold">Does the page still say it?</h2>
        <p className="text-sm text-muted-foreground">
          Validators read the same page for the same statement again and add a new record. This one stays exactly as it is.
        </p>
        <Button
          disabled={!address || !!pending || !!wait}
          onClick={() => write({ kind: "recheck", id: r.id }).catch(() => {})}
        >
          {pending === "recheck" ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          {!address ? "Connect a wallet to read it again" : wait ? `Can be read again in ${wait}` : "Read the page again"}
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Every reading of this page and statement</h2>
        <ol className="space-y-2">
          {data!.history.map((h) => (
            <li key={h.id}>
              <a
                href={`#/r/${h.id}`}
                className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border bg-card p-3 text-sm ${h.id === r.id ? "border-accent" : "border-border hover:border-accent"}`}
              >
                <StateTag tone={OUTCOME[h.outcome].tone}>{OUTCOME[h.outcome].label}</StateTag>
                <span>#{h.id}</span>
                <span className="text-muted-foreground">{formatTime(h.at)}</span>
                <span className="text-muted-foreground">{h.change}</span>
              </a>
            </li>
          ))}
        </ol>
        <Pager start={start} total={data!.total} onStart={setStart} />
      </section>
    </article>
  );
}
