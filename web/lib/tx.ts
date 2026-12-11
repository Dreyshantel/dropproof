// Builds and sends realm calls through Adena, and turns failures into
// messages a person can act on.
import { getAdena, type AdenaResponse, type TxResult } from "./adena";
import { config } from "./config";

export type CallSpec = {
  func: string;
  args: (string | number)[];
  /** ugnot to send with the call (only FundMilestone uses this). */
  sendUgnot?: number;
};

export class TxError extends Error {
  constructor(
    message: string,
    public readonly kind: "rejected" | "failed" | "wallet" | "network",
  ) {
    super(message);
  }
}

/** Pulls the realm's own error ("dropproof: ...") out of a failure message. */
export function realmError(text: string): string | null {
  const m = text.match(/dropproof: ([^"\n\\]+)/);
  if (!m) return null;
  const s = m[1].trim();
  return s.charAt(0).toUpperCase() + s.slice(1) + (s.endsWith(".") ? "" : ".");
}

function explain(res: AdenaResponse<unknown>): TxError {
  const raw = `${res.message} ${JSON.stringify(res.data ?? "")}`;
  switch (res.type) {
    case "TRANSACTION_REJECTED":
      return new TxError("You cancelled the transaction in Adena. Nothing was sent.", "rejected");
    case "WALLET_LOCKED":
      return new TxError("Adena is locked. Unlock it and try again.", "wallet");
    case "NOT_CONNECTED":
      return new TxError("DropProof is not connected to Adena. Connect your wallet first.", "wallet");
    case "UNRESOLVED_TRANSACTION_EXISTS":
      return new TxError("Adena already has a request open. Finish or close it, then try again.", "wallet");
    case "ACCOUNT_MISMATCH":
      return new TxError("The active Adena account changed. Reconnect and try again.", "wallet");
    case "NETWORK_TIMEOUT":
      return new TxError(`The ${config.chainName} did not answer in time. Check the project before retrying.`, "network");
  }
  const fromRealm = realmError(raw);
  if (fromRealm) return new TxError(fromRealm, "failed");
  if (/insufficient/i.test(raw)) return new TxError("Not enough GNOT in this account for the transaction and its fee.", "failed");
  return new TxError(res.message || "The transaction failed.", "failed");
}

/** Sends one realm call and resolves only once the chain has executed it successfully. */
export async function callRealm(caller: string, spec: CallSpec): Promise<TxResult> {
  const adena = getAdena();
  if (!adena) throw new TxError("Adena is not installed in this browser.", "wallet");
  let res: AdenaResponse<TxResult>;
  try {
    res = await adena.DoContract(
      {
        messages: [
          {
            type: "/vm.m_call",
            value: {
              caller,
              send: spec.sendUgnot ? `${spec.sendUgnot}ugnot` : "",
              pkg_path: config.realmPath,
              func: spec.func,
              args: spec.args.map(String),
            },
          },
        ],
        memo: "DropProof",
      },
      { withNotification: false, isVisibleResult: false },
    );
  } catch (e) {
    throw new TxError(e instanceof Error ? e.message : "Adena returned an error.", "wallet");
  }
  if (res.status !== "success" || res.code !== 0) throw explain(res);
  return res.data;
}
