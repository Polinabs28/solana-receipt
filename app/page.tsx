import React from 'react';
import { headers } from 'next/headers';import DownloadButton from './DownloadButton';
export const dynamic = 'force-dynamic';
async function loadWallet(wallet: string): Promise<any> {
  const cKey = process.env.COINGECKO_API_KEY?.trim() || '';
  if (!cKey) return { error: 'Missing COINGECKO_API_KEY sa .env.local' };

  const cgHost = ['pro-api', 'coingecko', 'com'].join('.');
  const solRpc = `https://${['api', 'mainnet-beta', 'solana', 'com'].join('.')}`;

  try {
    const pRes = await fetch(`https://${cgHost}/api/v3/simple/price?ids=solana&vs_currencies=usd,php`, {
      headers: { 'x-cg-pro-api-key': cKey },
      cache: 'no-store',
    });
    const pJson = pRes.ok ? await pRes.json() : null;
    const solUsd = Number(pJson?.solana?.usd || 0);
    const solPhp = Number(pJson?.solana?.php || 0);
    const rate = solUsd > 0 && solPhp > 0 ? solPhp / solUsd : 58.5;

    const bRes = await fetch(solRpc, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [wallet] }),
      cache: 'no-store',
    });
    const bJson = await bRes.json();
    if (bJson.error) return { error: 'Invalid Solana wallet address.' };

    const solBal = Number(bJson.result?.value || 0) / 1e9;
    const totalUsd = solBal * solUsd;

    return { wallet, solBal, solUsd, totalUsd, rate, time: new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" }) };
  } catch (e: any) {
    return { error: e?.message || 'Error fetching data' };
  }
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ wallet?: string; cur?: string }>;
}) {
  const sp = await searchParams;
  const wallet = (sp?.wallet || '').trim();
  const cur = sp?.cur === 'PHP' ? 'PHP' : 'USD';
  const data: any = wallet ? await loadWallet(wallet) : null;

  const mult = data && !data.error && cur === 'PHP' ? data.rate : 1;
  const sym = cur === 'PHP' ? '₱' : '$';
  const fmt = (n: number) => `${sym}${(n * mult).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

  const hdrs = await headers();
  const host = hdrs.get('host') || 'localhost:3000';
  const proto = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https';
  const verifyUrl = data && !data.error
    ? `${proto}://${host}/?wallet=${encodeURIComponent(data.wallet)}&cur=${cur}`
    : '';

  const qrHost = ['api', 'qrserver', 'com'].join('.');
  const qrImg = verifyUrl
    ? `https://${qrHost}/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(verifyUrl)}`
    : '';

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center p-6">
      <div className="max-w-md w-full space-y-4">
        <h1 className="text-2xl font-bold text-emerald-400 text-center">Solana Wallet Receipt</h1>

        <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-3">
          <form action="/" method="GET" className="flex gap-2">
            <input type="hidden" name="cur" value={cur} />
            <input
              type="text"
              name="wallet"
              defaultValue={wallet}
              placeholder="Paste Solana wallet address..."
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white"
              required
            />
            <button type="submit" className="bg-emerald-500 text-black font-bold px-4 py-2 rounded-lg text-sm">
              Generate
            </button>
          </form>

          <div className="flex justify-between text-xs">
            <a href={`/?wallet=8zFZHuSRuDpuAR7J6FzwyF3vKNx4CVW3DFHJerQhc7Zd&cur=${cur}`} className="bg-zinc-800 px-2.5 py-1 rounded text-zinc-300">
              Try Sample Wallet
            </a>
            <div className="flex gap-2">
              <a href={`/?wallet=${encodeURIComponent(wallet)}&cur=USD`} className={cur === 'USD' ? 'text-emerald-400 font-bold' : 'text-zinc-400'}>USD</a>
              <a href={`/?wallet=${encodeURIComponent(wallet)}&cur=PHP`} className={cur === 'PHP' ? 'text-emerald-400 font-bold' : 'text-zinc-400'}>PHP</a>
            </div>
          </div>
        </div>

        {data?.error && <p className="text-red-400 text-xs text-center bg-red-950/40 p-3 rounded-lg">{data.error}</p>}

               {data?.wallet && !data.error && (
          <>
            <div id="receipt-card" className="bg-white text-black p-5 rounded-xl font-mono text-xs space-y-2 border-t-8 border-emerald-500 shadow-xl">
              <p className="text-center font-bold text-sm">SOLANA WALLET RECEIPT</p>
              <p className="text-center text-[10px] text-zinc-500 border-b border-dashed border-zinc-400 pb-2">{data.time}</p>

              <div className="flex justify-between"><span>WALLET:</span><span>{data.wallet.slice(0, 8)}...{data.wallet.slice(-6)}</span></div>
              <div className="flex justify-between"><span>SOL BALANCE:</span><span className="font-bold">{data.solBal.toFixed(4)} SOL</span></div>
              <div className="flex justify-between"><span>SOL PRICE:</span><span>{fmt(data.solUsd)}</span></div>

              <div className="flex justify-between font-bold text-sm border-t border-dashed border-zinc-400 pt-2">
                <span>TOTAL VALUE:</span>
                <span className="text-emerald-700">{fmt(data.totalUsd)}</span>
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-dashed border-zinc-400">
                <img src={qrImg} alt="Verify Receipt QR" width={88} height={88} className="rounded shrink-0" />
                <div className="text-left space-y-1">
                  <p className="text-[11px] font-bold text-zinc-900">SCAN TO VERIFY</p>
                  <p className="text-[10px] text-zinc-600 leading-tight">
                    Live on-chain balance &amp; market valuation receipt.
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-700">Data by CoinGecko API</p>
                </div>
              </div>
            </div>
            <DownloadButton wallet={data.wallet} />
          </>
        )}



        <p className="text-center text-[11px] text-zinc-500">Data by CoinGecko API</p>
      </div>
    </main>
  );
}

