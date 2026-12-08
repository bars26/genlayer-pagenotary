"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import PageNotary, { type TxProgress, type TxResult } from "../contracts/PageNotary";
import { readRecord, readRecords, type RecordView, type RecordsView, type ReadFn } from "../contracts/read";
import { OUTCOME, type NotaryRecord } from "../contracts/types";
import { isOnGenLayerNetwork, switchToGenLayerNetwork } from "../genlayer/client";
import { useWallet } from "../genlayer/wallet";
import { currentNetwork, hasContract } from "../network";
import { TxError, classifyError } from "../utils/errors";
import { error, success } from "../utils/toast";
import { startTx, updateTx, type TxKind } from "./useTxLog";

export function usePageNotary(): PageNotary | null {
  const { address } = useWallet();
  return useMemo(() => (hasContract() ? new PageNotary(currentNetwork(), address) : null), [address]);
}

// --- reads -----------------------------------------------------------------------------------------------------

/** For a minute after a write, read the contract directly: the cached route may still show the state before it. */
let directUntil = 0;

async function viaRoute<T>(params: Record<string, string>): Promise<T> {
  const res = await fetch(`/api/records?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(60_000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
  return body as T;
}

function useView<T>(key: unknown[], params: Record<string, string> | null, direct: (read: ReadFn) => Promise<T>) {
  const contract = usePageNotary();
  return useQuery<T, Error>({
    queryKey: ["view", ...key],
    enabled: !!params && !!contract,
    queryFn: async () => {
      if (Date.now() >= directUntil) {
        try {
          return await viaRoute<T>(params!);
        } catch {
          // The server's own budget may be used up; try with this browser's.
        }
      }
      return direct(contract!.read);
    },
    staleTime: 20_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export const useRecords = (start: number) =>
  useView<RecordsView>(["records", start], { start: String(start) }, (read) => readRecords(read, start));

export const useRecord = (id: number | null, start: number) =>
  useView<RecordView>(["record", id, start], id === null ? null : { id: String(id), start: String(start) }, (read) => readRecord(read, id!, start));

// --- writes ----------------------------------------------------------------------------------------------------

export type WriteVars = { kind: "notarize"; pageUrl: string; type: string; statement: string } | { kind: "recheck"; id: number };

export const WRITE_LABEL: Record<TxKind, string> = {
  notarize: "Notarize a page",
  recheck: "Read the page again",
};

function recordOf(result: TxResult): NotaryRecord {
  try {
    const out = typeof result.returned === "string" ? JSON.parse(result.returned) : result.returned;
    if (out && typeof out === "object" && "outcome" in out && "id" in out) return out as NotaryRecord;
  } catch {
    // handled below
  }
  throw new TxError({
    kind: "accepted_no_effect",
    phase: "verify",
    txHash: result.txHash,
    message: "The transaction finished, but its result could not be read here.",
    hint: "Refresh the page to see the new record before you send anything again.",
    detail: String(result.returned),
  });
}

export function useWrite() {
  const contract = usePageNotary();
  const { address } = useWallet();
  const qc = useQueryClient();
  const [pending, setPending] = useState<TxKind | null>(null);

  const mutation = useMutation({
    mutationFn: async (vars: WriteVars) => {
      const logId = startTx(vars.kind, vars.kind === "notarize" ? vars.pageUrl : `record ${vars.id}`);
      setPending(vars.kind);
      const on = (p: TxProgress) =>
        updateTx(logId, {
          state: p.step === "awaiting_wallet" ? "awaiting_wallet" : "confirming",
          txHash: p.txHash,
          progress: p.message,
        });
      try {
        if (!contract) throw new TxError({ kind: "unknown", phase: "send", message: "The contract address is not configured." });
        if (!address) throw new TxError({ kind: "wallet_missing", phase: "send", message: "No wallet is connected." });
        if (!(await isOnGenLayerNetwork())) {
          try {
            await switchToGenLayerNetwork();
          } catch (err) {
            throw classifyError(err, "send");
          }
        }
        const result =
          vars.kind === "notarize" ? await contract.notarize(vars.pageUrl, vars.type, vars.statement, on) : await contract.recheck(vars.id, on);
        const r = recordOf(result);
        const note = `Record ${r.id}: ${OUTCOME[r.outcome].label}. ${r.reason.replace(/^./, (c) => c.toUpperCase())}.${
          r.change && r.change !== "first reading" ? ` Since the last reading: ${r.change}.` : ""
        }`;
        updateTx(logId, { state: "accepted", txHash: result.txHash, status: result.status, executionResult: result.executionResult, progress: note });
        return { kind: vars.kind, txHash: result.txHash, note, id: r.id };
      } catch (err) {
        const e = classifyError(err, "send");
        updateTx(logId, { state: "failed", txHash: e.txHash, error: { kind: e.kind, message: e.message, hint: e.hint, detail: e.detail, phase: e.phase } });
        error(`${WRITE_LABEL[vars.kind]}: not done`, { description: [e.message, e.hint].filter(Boolean).join(" "), duration: 12000 });
        throw e;
      } finally {
        setPending(null);
        directUntil = Date.now() + 60_000;
        for (const queryKey of [["view"], ["genBalance"]]) qc.invalidateQueries({ queryKey });
      }
    },
    onSuccess: ({ kind, note, id }) => {
      success(WRITE_LABEL[kind], { description: note, duration: 12000 });
      window.location.hash = `#/r/${id}`;
    },
  });

  return { write: mutation.mutateAsync, pending };
}
