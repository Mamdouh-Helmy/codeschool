import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPortfolio } from "@/lib/fetchPortfolio";
import {
  Mail,
  Phone,
  Download,
  ExternalLink,
  Globe,
  Github,
  Linkedin,
  Twitter,
  Instagram,
  Youtube,
  Facebook,
  Sparkles,
  UserPlus,
  ArrowUpRight,
} from "lucide-react";

const SOCIAL_META: Record<
  string,
  { label: string; icon: typeof Globe; accent: string }
> = {
  linkedin: {
    label: "LinkedIn",
    icon: Linkedin,
    accent: "from-sky-500/20 to-blue-600/10 border-sky-500/30 hover:border-sky-400/60",
  },
  github: {
    label: "GitHub",
    icon: Github,
    accent: "from-slate-500/20 to-zinc-700/10 border-slate-500/30 hover:border-slate-300/60",
  },
  instagram: {
    label: "Instagram",
    icon: Instagram,
    accent: "from-pink-500/20 to-amber-500/10 border-pink-500/30 hover:border-pink-400/60",
  },
  twitter: {
    label: "Twitter / X",
    icon: Twitter,
    accent: "from-cyan-500/20 to-slate-700/10 border-cyan-500/30 hover:border-cyan-400/60",
  },
  youtube: {
    label: "YouTube",
    icon: Youtube,
    accent: "from-red-500/20 to-rose-600/10 border-red-500/30 hover:border-red-400/60",
  },
  facebook: {
    label: "Facebook",
    icon: Facebook,
    accent: "from-blue-500/20 to-indigo-600/10 border-blue-500/30 hover:border-blue-400/60",
  },
  website: {
    label: "Website",
    icon: Globe,
    accent: "from-emerald-500/20 to-teal-600/10 border-emerald-500/30 hover:border-emerald-400/60",
  },
  behance: {
    label: "Behance",
    icon: Globe,
    accent: "from-blue-500/20 to-cyan-600/10 border-blue-500/30 hover:border-blue-400/60",
  },
  dribbble: {
    label: "Dribbble",
    icon: Globe,
    accent: "from-rose-500/20 to-pink-600/10 border-rose-500/30 hover:border-rose-400/60",
  },
};

export default async function DigitalBusinessCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const portfolio = await fetchPortfolio(id);

  if (!portfolio) {
    notFound();
  }

  const fullName = portfolio.ownerName || portfolio.title;
  const role = portfolio.ownerRole || "";
  const avatar = portfolio.ownerImage || "";
  const email = portfolio.contactInfo?.email || "";
  const phone = portfolio.contactInfo?.phone || "";
  const socialLinks = (portfolio.socialLinks || []).filter(
    (s) => s.url && s.url.trim().length > 0,
  );
  const portfolioSlug = portfolio.username?.trim() || portfolio.id;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070b14] text-white flex items-center justify-center p-4 sm:p-6">
      {/* Ambient background glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-orange-500/20 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-emerald-500/15 blur-[120px]"
      />

      <div className="relative w-full max-w-md">
        <div className="rounded-[2rem] bg-gradient-to-b from-slate-900/95 to-slate-950/95 border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl overflow-hidden">
          {/* Top Accent Banner */}
          <div className="relative h-28 bg-gradient-to-r from-orange-500/30 via-amber-500/20 to-emerald-500/25 border-b border-white/10">
            <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-black/40 border border-white/15 px-3 py-1 text-[11px] font-medium text-amber-200 backdrop-blur-md">
              <Sparkles className="w-3 h-3 text-orange-400" />
              <span>Digital Card</span>
            </div>
          </div>

          <div className="px-6 sm:px-8 pb-8">
            {/* Avatar overlapping banner */}
            <div className="-mt-14 flex flex-col items-center text-center">
              {avatar ? (
                <img
                  src={avatar}
                  alt={fullName}
                  className="w-28 h-28 rounded-3xl object-cover border-4 border-[#0b101d] shadow-xl bg-slate-800"
                />
              ) : (
                <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-orange-500 to-amber-500 border-4 border-[#0b101d] shadow-xl flex items-center justify-center text-4xl font-extrabold text-white">
                  {fullName.charAt(0).toUpperCase()}
                </div>
              )}

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
                {fullName}
              </h1>
              {role ? (
                <span className="mt-1.5 inline-flex items-center rounded-full bg-orange-500/15 border border-orange-500/30 px-3.5 py-1 text-xs font-semibold text-orange-300">
                  {role}
                </span>
              ) : null}
            </div>

            {/* Primary Save Contact Button */}
            <div className="mt-6">
              <a
                href={`/api/portfolio/${encodeURIComponent(portfolio.id)}/vcard`}
                download
                className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold py-3.5 px-5 shadow-lg shadow-orange-500/25 transition-all active:scale-[0.99]"
              >
                <UserPlus className="w-5 h-5" />
                <span>Save Contact</span>
                <Download className="w-4 h-4 opacity-80" />
              </a>
            </div>

            {/* Direct Contact Info */}
            {(email || phone) && (
              <div className="mt-6 space-y-2.5">
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Email
                        </p>
                        <p className="text-sm font-medium text-slate-100 truncate">
                          {email}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-orange-400 shrink-0 transition-colors" />
                  </a>
                )}

                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                          Phone
                        </p>
                        <p className="text-sm font-medium text-slate-100 truncate" dir="ltr">
                          {phone}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 shrink-0 transition-colors" />
                  </a>
                )}
              </div>
            )}

            {/* Social Links (only populated ones) */}
            {socialLinks.length > 0 && (
              <div className="mt-6 pt-5 border-t border-white/10">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">
                  Social &amp; Links
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {socialLinks.map((item) => {
                    const key = item.platform.toLowerCase();
                    const meta = SOCIAL_META[key] || {
                      label: item.platform,
                      icon: Globe,
                      accent:
                        "from-slate-500/20 to-slate-700/10 border-white/15 hover:border-white/30",
                    };
                    const Icon = meta.icon;
                    const href = item.url.startsWith("http")
                      ? item.url
                      : `https://${item.url}`;

                    return (
                      <a
                        key={item.id}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r ${meta.accent} border transition-all`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon className="w-5 h-5 text-white shrink-0" />
                          <span className="text-sm font-semibold text-white">
                            {meta.label}
                          </span>
                        </div>
                        <ExternalLink className="w-4 h-4 text-slate-300 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* View Full Portfolio (uses custom username if set!) */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <Link
                href={`/portfolio/${encodeURIComponent(portfolioSlug)}`}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 py-3 px-4 text-sm font-semibold text-slate-200 hover:text-white transition-colors"
              >
                <span>View Full Portfolio</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
