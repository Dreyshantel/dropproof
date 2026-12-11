// Read-only access to the realm through the chain's JSON-RPC, straight from
// the browser. Reads are free and need no wallet.
import { config } from "./config";
import type { Project, Stats } from "./types";

type AbciResponse = {
  result?: { response?: { ResponseBase?: { Error: unknown; Data: string | null; Log: string } } };
  error?: { message?: string };
};

function toBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function fromBase64(s: string): string {
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export class RpcError extends Error {}

/** Runs an abci_query against the configured RPC and returns the decoded data. */
export async function abciQuery(path: string, data: string): Promise<string> {
  let resp: Response;
  try {
    resp = await fetch(config.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path, data: toBase64(data) } }),
      cache: "no-store",
    });
  } catch {
    throw new RpcError(`Cannot reach the ${config.chainName} RPC. Check your connection and try again.`);
  }
  if (!resp.ok) throw new RpcError(`The RPC answered ${resp.status}. Try again in a moment.`);
  const body = (await resp.json()) as AbciResponse;
  const base = body.result?.response?.ResponseBase;
  if (!base) throw new RpcError(body.error?.message || "Unexpected RPC reply.");
  if (base.Error) throw new RpcError(base.Log || "The query failed.");
  return base.Data ? fromBase64(base.Data) : "";
}

/** Evaluates an expression in the realm, e.g. "GetProjectJSON(3)", and returns the printed result. */
export function qeval(expr: string): Promise<string> {
  return abciQuery("vm/qeval", `${config.realmPath}.${expr}`);
}

/** Unwraps a qeval string result: ("..." string) -> the string's contents. */
export function unwrapString(out: string): string {
  const m = out.trim().match(/^\("([\s\S]*)" string\)$/);
  if (!m) throw new RpcError("Unexpected result format from the realm.");
  // qeval prints Go-quoted strings; for our ASCII-escaped JSON this is valid JSON quoting.
  return JSON.parse(`"${m[1]}"`) as string;
}

async function qevalJSON<T>(expr: string): Promise<T> {
  return JSON.parse(unwrapString(await qeval(expr))) as T;
}

export function getProject(id: number): Promise<Project | null> {
  return qevalJSON<Project | null>(`GetProjectJSON(${Math.trunc(id)})`);
}

export function listProjects(address: string): Promise<Project[]> {
  if (!/^g1[0-9a-z]{38}$/.test(address)) return Promise.resolve([]);
  return qevalJSON<Project[]>(`ListProjectsJSON("${address}")`);
}

export function getStats(): Promise<Stats> {
  return qevalJSON<Stats>("StatsJSON()");
}

/** Balance of an address in ugnot. */
export async function getBalance(address: string): Promise<number> {
  const out = await abciQuery(`bank/balances/${address}`, "");
  const m = out.match(/"?(\d+)ugnot"?/);
  return m ? Number(m[1]) : 0;
}
