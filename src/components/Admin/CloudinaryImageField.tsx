"use client";

import React, { useRef, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

interface CloudinaryImageFieldProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
}

export default function CloudinaryImageField({
  value,
  onChange,
  folder = "codeschool-cms",
  placeholder,
}: CloudinaryImageFieldProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);

      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (json.success && json.imageUrl) {
        onChange(json.imageUrl);
      }
    } catch (err) {
      console.error("Cloudinary upload failed:", err);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || t("cms.common.upload")}
        className="w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-3 py-2 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none"
      />
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-ElectricAqua hover:bg-ElectricAqua/90 text-white px-3.5 py-2 text-xs font-semibold transition-all disabled:opacity-50"
      >
        {uploading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Upload className="w-3.5 h-3.5" />
        )}
        <span>{uploading ? "..." : t("cms.common.upload")}</span>
      </button>
    </div>
  );
}
