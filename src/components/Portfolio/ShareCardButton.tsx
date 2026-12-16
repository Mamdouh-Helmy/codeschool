"use client";

import React, { useState } from "react";
import { Share2, Check } from "lucide-react";

export default function ShareCardButton({
  title,
  url,
}: {
  title: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore user cancel
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      title="Share Card"
      className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 px-4 py-3.5 text-sm font-semibold text-slate-100 transition-all active:scale-95"
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 text-emerald-400" />
          <span className="text-emerald-300">Copied</span>
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4 text-amber-300" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
