'use client';

import { useState } from 'react';
import { toPng } from 'html-to-image';

export default function DownloadButton({ wallet }: { wallet: string }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    const node = document.getElementById('receipt-card');
    if (!node) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(node, { pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `solana-receipt-${wallet.slice(0, 6)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to download receipt', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={downloading}
      className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer disabled:opacity-50"
    >
      {downloading ? 'Saving PNG...' : 'Download Receipt (PNG)'}
    </button>
  );
}

