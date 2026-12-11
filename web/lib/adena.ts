// Thin typed wrapper over the Adena extension's injected API (window.adena),
// following https://docs.adena.app/integrations. No SDK: the injected API is
// documented, small, and avoids extra dependencies.

export type AdenaResponse<T = unknown> = {
  code: number;
  status: "success" | "failure";
  type: string;
  message: string;
  data: T;
};

export type AdenaAccount = {
  address: string;
  chainId: string;
  coins?: string;
  status?: string;
};

export type AdenaNetwork = { chainId: string; networkName?: string; rpcUrl?: string };

export type TxResult = {
  hash: string;
  height: string;
  deliverTx?: { ResponseBase?: { Data?: string; Log?: string; Error?: unknown } };
};

export type CallMessage = {
  type: "/vm.m_call";
  value: { caller: string; send: string; pkg_path: string; func: string; args: string[] };
};

interface Adena {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<AdenaAccount>>;
  GetNetwork(): Promise<AdenaResponse<AdenaNetwork>>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse<{ chainId: string }>>;
  AddNetwork(n: { chainId: string; rpcUrl: string; chainName: string }): Promise<AdenaResponse>;
  DoContract(
    tx: { messages: CallMessage[]; memo?: string },
    options?: { withNotification?: boolean; isVisibleResult?: boolean },
  ): Promise<AdenaResponse<TxResult>>;
  On(event: "changedAccount", cb: (address: string) => void): void;
  On(event: "changedNetwork", cb: (network: unknown) => void): void;
}

declare global {
  interface Window {
    adena?: Adena;
  }
}

export function getAdena(): Adena | null {
  return typeof window !== "undefined" && window.adena ? window.adena : null;
}

/** Waits briefly for the extension to inject itself after page load. */
export async function waitForAdena(ms = 1500): Promise<Adena | null> {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const a = getAdena();
    if (a) return a;
    await new Promise((r) => setTimeout(r, 100));
  }
  return getAdena();
}

export const ADENA_INSTALL_URL = "https://www.adena.app/";
