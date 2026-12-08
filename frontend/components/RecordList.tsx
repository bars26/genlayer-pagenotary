"use client";

import { Loader2, Stamp } from "lucide-react";
import { useState } from "react";
import { KIND, MAX_STATEMENT, OUTCOME, cleanStatement, formatTime, pageUrlOk, statementProblem, type Kind, type NotaryRecord } from "@/lib/contracts/types";
import { useWallet } from "@/lib/genlayer/wallet";
import { useRecords, useWrite } from "@/lib/hooks/usePageNotary";
import { Field, Notice, StateTag } from "./Field";
import { Pager } from "./Pager";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function RecordRow({ r }: { r: NotaryRecord }) {
  const o = OUTCOME[r.outcome];
  return (
    <li>
      <a href={`#/r/${r.id}`} className="block rounded-lg border border-border bg-card p-4 hover:border-accent">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StateTag tone={o.tone}>{o.label}</StateTag>
          <span className="text-sm font-medium">{r.host}</span>
          <span className="text-xs text-muted-foreground">{KIND[r.kind].label.toLowerCase()}</span>
          <span className="ml-auto text-xs text-muted-foreground">
            #{r.id} · {formatTime(r.at)}
          </span>
        </div>
        <p className="mt-2 text-sm">“{r.statement}”</p>
        {r.change && r.change !== "first reading" && <p className="mt-1 text-xs text-muted-foreground">Since the last reading: {r.change}</p>}
      </a>
    </li>
  );
}

export function RecordList() {
  const [start, setStart] = useState(0);
  const { data, error, isLoading, refetch } = useRecords(start);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-semibold">Records</h2>
        {data && (
          <p className="text-sm text-muted-foreground">
            {data.stats.records} records of {data.stats.pages} page and statement pairs · {data.stats.SAYS} say it · {data.stats.CONTRADICTS} say otherwise
          </p>
        )}
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Reading the contract…</p>}
      {error && <Notice retry={() => refetch()}>Could not read the contract: {error.message}</Notice>}
      {data && data.total === 0 && <Notice>No page has been notarized yet.</Notice>}
      <ul className="space-y-2">{data?.records.map((r) => <RecordRow key={r.id} r={r} />)}</ul>
      {data && <Pager start={start} total={data.total} onStart={setStart} />}
    </section>
  );
}

/** Ask validators to read a page now and record whether it makes a statement. */
export function NotarizeForm() {
  const { address } = useWallet();
  const { write, pending } = useWrite();
  const [page, setPage] = useState("");
  const [kind, setKind] = useState<Kind>("CLAIM");
  const [statement, setStatement] = useState("");
  const [problem, setProblem] = useState<string>();

  const submit = () => {
    setProblem(undefined);
    if (!pageUrlOk(page)) return setProblem("The page needs a plain https:// address on a public domain, up to 400 characters.");
    const s = statementProblem(statement);
    if (s) return setProblem(s);
    write({ kind: "notarize", pageUrl: page.trim(), type: kind, statement: cleanStatement(statement) }).catch(() => {});
  };

  return (
    <section id="notarize" className="brand-card space-y-4 p-5">
      <h2 className="text-xl font-semibold">Notarize a page</h2>
      <p className="text-sm text-muted-foreground">
        Validators each open the page now and must agree on what it says. The record keeps the time, the outcome, a quote copied from the page and a hash
        of its text. The same page and statement can be read again every ten minutes; earlier records never change.
      </p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Page">
          <Input value={page} onChange={(e) => setPage(e.target.value.trim())} placeholder="https://example.com/pricing" />
        </Field>
        <fieldset className="space-y-2 text-sm">
          <legend className="mb-1 font-medium">What to check</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(KIND) as Kind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-md border px-3 py-1.5 ${kind === k ? "border-accent bg-accent text-white" : "border-border bg-card"}`}
              >
                {KIND[k].label}
              </button>
            ))}
          </div>
          <p className="text-muted-foreground">{KIND[kind].hint}</p>
        </fieldset>
        <Field label={kind === "CLAIM" ? "Statement" : "Exact words"} hint={`${cleanStatement(statement).length}/${MAX_STATEMENT}`}>
          <textarea
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            rows={2}
            maxLength={MAX_STATEMENT + 40}
            placeholder={kind === "CLAIM" ? "The Pro plan costs $20 a month" : "Refunds within 30 days"}
            className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm"
          />
        </Field>
        {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
        <Button type="submit" disabled={!address || !!pending}>
          {pending === "notarize" ? <Loader2 className="animate-spin" /> : <Stamp />}
          {address ? "Ask validators to read it" : "Connect a wallet to notarize"}
        </Button>
      </form>
    </section>
  );
}
