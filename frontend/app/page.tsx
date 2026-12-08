"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Notice } from "@/components/Field";
import { Navbar } from "@/components/Navbar";
import { NotarizeForm, RecordList } from "@/components/RecordList";
import { RecordView } from "@/components/RecordView";
import { TransactionPanel } from "@/components/TransactionPanel";
import { addressUrl, currentNetwork, hasContract } from "@/lib/network";

const STEPS = [
  ["You name a page and a statement", "Exact words, or a statement in your own words such as “the Pro plan costs $20 a month”."],
  ["Validators each read the page", "Every validator opens the page itself. For exact words, code decides. For a statement, a model answers and must quote the page; code checks the quote is really there."],
  ["They must agree", "Each validator must reach the same outcome, and find the quote on the page it rendered itself. A page that changes mid-read gets no record."],
  ["The record stays", "Time, outcome, quote and a hash of the page text are kept on chain. Reading the page again adds a new record; old ones never change."],
];

function useHash(): string {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => window.location.hash,
    () => ""
  );
}

function Intro() {
  return (
    <section className="max-w-3xl space-y-4">
      <h1 className="display text-4xl leading-tight md:text-5xl">What did this page say, and when?</h1>
      <p className="text-lg">
        Prices, refund promises, release dates and terms live on web pages, and web pages change. A screenshot is easy to fake, and an archive is one party
        to trust. PageNotary asks GenLayer validators to read the page now, each on its own, and keeps what they agreed it says.
      </p>
      <p className="text-sm text-muted-foreground">It records what a page says, not whether the page is right.</p>
    </section>
  );
}

function Steps() {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">How it works</h2>
      <ol className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="border-t border-border pt-3">
            <h3 className="font-semibold">{i + 1}. {title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function HomePage() {
  const m = /^#\/r\/(\d{1,9})$/.exec(useHash());
  const id = m ? Number(m[1]) : null;
  // Braces matter: newer browsers return a promise from scrollTo, which React would take for a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-grow space-y-10 px-4 py-10">
        {!hasContract() && <Notice>This copy of the app has no contract address, so it cannot show or change anything yet.</Notice>}
        {id !== null && hasContract() ? (
          <RecordView key={id} id={id} />
        ) : (
          <>
            <Intro />
            {hasContract() && <NotarizeForm />}
            {hasContract() && <RecordList />}
            <Steps />
          </>
        )}
        <TransactionPanel />
      </main>
      <footer className="border-t border-border px-4 py-5 text-center text-sm text-muted-foreground">
        Runs on GenLayer Studio with test GEN. A record says what a page said, not whether it is true.
        {hasContract() && (
          <>
            {" "}
            <a className="underline" href={addressUrl(currentNetwork().contract)} target="_blank" rel="noopener noreferrer">
              View the contract
            </a>
          </>
        )}
      </footer>
    </div>
  );
}
