import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const wallet = new URL(req.url).searchParams.get('wallet')?.trim();
  if (!wallet) {
    return NextResponse.json({ error: 'Ilagay ang Solana wallet address.' }, { status: 400 });
  }

  const cKey = process.env.COINGECKO_API_KEY?.trim() || '';
  if (!cKey) {
    return NextResponse.json({ error: 'Missing COINGECKO_API_KEY sa .env.local.' }, { status: 500 });
  }

  const proHost = ['pro-api', 'coingecko', 'com'].join('.');
  const pubHost = ['api', 'coingecko', 'com'].join('.');
  const solRpc = `https://${['api', 'mainnet-beta', 'solana', 'com'].join('.')}`;

  async function cgFetch(path: string) {
    const r1 = await fetch(`https://${proHost}/api/v3${path}`, {
      headers: { 'x-cg-pro-api-key': cKey },
      cache: 'no-store',
    });
    if (r1.ok) return r1.json();
    const r2 = await fetch(`https://${pubHost}/api/v3${path}`, {
      headers: { 'x-cg-demo-api-key': cKey },
      cache: 'no-store',
    });
    if (r2.ok) return r2.json();
    return null;
  }

  async function rpc(method: string, params: any[]) {
    const res = await fetch(solRpc, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      cache: 'no-store',
    });
    return res.json();
  }

  try {
    // 1. Kunin ang live SOL price (USD & PHP) at 24h change mula sa CoinGecko API
    const priceData = await cgFetch(
      '/simple/price?ids=solana&vs_currencies=usd,php&include_24hr_change=true'
    );
    const solPriceUsd = Number(priceData?.solana?.usd || 0);
    const solPricePhp = Number(priceData?.solana?.php || 0);
    const solChange24h = Number(priceData?.solana?.usd_24h_change || 0);
    const usdToPhp = solPriceUsd > 0 && solPricePhp > 0 ? solPricePhp / solPriceUsd : 58.5;

    // 2. Kunin ang SOL Balance ng wallet
    const balJson = await rpc('getBalance', [wallet]);
    if (balJson.error) {
      return NextResponse.json({ error: 'Invalid Solana wallet address.' }, { status: 400 });
    }
    const solBalance = Number(balJson.result?.value || 0) / 1e9;
    const solValueUsd = solBalance * solPriceUsd;

    // 3. Kunin ang SPL Tokens sa wallet at presyo nila sa CoinGecko Onchain API
    const tokJson = await rpc('getTokenAccountsByOwner', [
      wallet,
      { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
      { encoding: 'jsonParsed' },
    ]);

    const accounts = tokJson.result?.value || [];
    const tokens = [];
    let totalTokensUsd = 0;

    for (const acc of accounts.slice(0, 8)) {
      const info = acc.account?.data?.parsed?.info;
      const amt = Number(info?.tokenAmount?.uiAmount || 0);
      const mint = info?.mint;
      if (!mint || amt <= 0) continue;

      const cgTok = await cgFetch(`/onchain/networks/solana/tokens/${mint}`);
      const attrs = cgTok?.data?.attributes;
      const priceUsd = parseFloat(attrs?.price_usd || '0');
      const valueUsd = amt * priceUsd;
      totalTokensUsd += valueUsd;

      tokens.push({
        mint,
        name: attrs?.name || 'SPL Token',
        symbol: (attrs?.symbol || mint.slice(0, 4)).toUpperCase(),
        amount: amt,
        priceUsd,
        valueUsd,
      });
    }

    // 4. Kunin ang pinakabagong transaction count / latest signature
    const sigJson = await rpc('getSignaturesForAddress', [wallet, { limit: 5 }]);
    const recentTxs = (sigJson.result || []).map((s: any) => ({
      signature: s.signature,
      blockTime: s.blockTime || null,
      status: s.err ? 'Failed' : 'Confirmed',
    }));

    return NextResponse.json({
      wallet,
      timestamp: Math.floor(Date.now() / 1000),
      solBalance,
      solPriceUsd,
      solChange24h,
      solValueUsd,
      tokens,
      totalPortfolioUsd: solValueUsd + totalTokensUsd,
      usdToPhp,
      recentTxs,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Server error.' }, { status: 500 });
  }
}

