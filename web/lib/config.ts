// Network and realm settings. All public. Defaults point at the live
// deployment on the Onyx testnet; override with NEXT_PUBLIC_* variables.
export const config = {
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID || "onyx-1",
  chainName: process.env.NEXT_PUBLIC_CHAIN_NAME || "Gno.land Onyx testnet",
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || "https://rpc.onyx.testnets.gno.land:443",
  realmPath:
    process.env.NEXT_PUBLIC_REALM_PATH ||
    "gno.land/r/g19wzjfk7e7xm8sl5k4qrtsv2hhzfljmu9jyukrr/dropproof",
  gnowebUrl: process.env.NEXT_PUBLIC_GNOWEB_URL || "https://onyx.testnets.gno.land",
};

/** Link to the realm's own page on gnoweb, optionally a sub-path like "p/3". */
export function gnowebLink(sub = ""): string {
  const base = config.gnowebUrl + config.realmPath.replace(/^gno\.land/, "");
  return sub ? `${base}:${sub}` : base;
}

/** Link to the realm's source code on gnoweb. */
export function sourceLink(): string {
  return config.gnowebUrl + config.realmPath.replace(/^gno\.land/, "") + "$source";
}
