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
      className="inline-flex items-center justify-center gap-2 rounded-full border border-accent text-accent hover:bg-accent hover:text-darkmode px-5 py-3.5 text-sm font-semibold transition-all duration-300"
    >
      {copied ? (
        <>
          <Check className="w-4 h-4" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
