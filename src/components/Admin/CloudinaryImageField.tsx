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

const LINE = "border-secondary dark:border-[#3b4551]";
const LINE_INK = "border-secondary dark:border-[#05080d]";

const INPUT = `w-full rounded-xl border-2 ${LINE} bg-white px-3 py-2 text-sm font-semibold text-secondary outline-none transition placeholder:text-slate-400 focus:bg-[#FFF4E3] focus:ring-4 focus:ring-[#FEAF00]/60 dark:bg-darkmode dark:text-white dark:placeholder:text-darksubtle dark:focus:border-[#FEAF00] dark:focus:bg-darklight dark:focus:ring-[#FEAF00]/30`;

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
        className={INPUT}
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
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 ${LINE_INK} bg-[#8FD1C9] px-3.5 py-2 text-xs font-black text-[#00303A] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-60 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary`}
      >
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        <span>{uploading ? "..." : t("cms.common.upload")}</span>
      </button>
    </div>
  );
}