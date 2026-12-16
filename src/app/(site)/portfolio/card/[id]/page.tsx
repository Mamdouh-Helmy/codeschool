import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPortfolio } from "@/lib/fetchPortfolio";
import ShareCardButton from "@/components/Portfolio/ShareCardButton";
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
  UserPlus,
  ArrowUpRight,
  BadgeCheck,
  MapPin,
  Wifi,
} from "lucide-react";

const BASE = "https://codeschool.online";
const FALLBACK_IMAGE = `${BASE}/images/default-avatar.jpg`;

function toAbsoluteImage(img?: string | null): string {
  if (!img || img.startsWith("data:")) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(img)) return img;
  return `${BASE}${img.startsWith("/") ? "" : "/"}${img}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const portfolio = await fetchPortfolio(id);

  if (!portfolio) {
    return {
      title: "Digital Business Card | CodeSchool",
      robots: { index: false, follow: false },
    };
  }

  const name = portfolio.ownerName || portfolio.title || "Digital Card";
  const role = portfolio.ownerRole || "";
  const title = role ? `${name} — ${role} | Digital Card` : `${name} | Digital Card`;
  const description =
    portfolio.description?.trim() ||
    `Connect with ${name}${role ? ` (${role})` : ""} and save contact details directly.`;
  const image = toAbsoluteImage(portfolio.ownerImage);
  const slug = portfolio.username?.trim() || portfolio.id;
  const url = `${BASE}/portfolio/card/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "profile",
      url,
      title,
      description,
      siteName: "CodeSchool",
      images: [{ url: image, width: 800, height: 800, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

const SOCIAL_META: Record<
  string,
  { label: string; icon: typeof Globe; pillBg: string; cardHover: string }
> = {
  linkedin: {
    label: "LinkedIn",
    icon: Linkedin,
    pillBg: "bg-[#0A66C2]/25 text-[#60A5FA]",
    cardHover: "hover:border-[#0A66C2]/60 hover:bg-[#0A66C2]/10",
  },
  github: {
    label: "GitHub",
    icon: Github,
    pillBg: "bg-white/15 text-white",
    cardHover: "hover:border-white/40 hover:bg-white/[0.08]",
  },
  instagram: {
    label: "Instagram",
    icon: Instagram,
    pillBg: "bg-gradient-to-tr from-amber-500/30 via-pink-500/30 to-purple-500/30 text-pink-300",
    cardHover: "hover:border-pink-400/50 hover:bg-pink-500/10",
  },
  twitter: {
    label: "Twitter / X",
    icon: Twitter,
    pillBg: "bg-sky-500/20 text-sky-300",
    cardHover: "hover:border-sky-400/50 hover:bg-sky-500/10",
  },
  youtube: {
    label: "YouTube",
    icon: Youtube,
    pillBg: "bg-red-500/25 text-red-300",
    cardHover: "hover:border-red-400/50 hover:bg-red-500/10",
  },
  facebook: {
    label: "Facebook",
    icon: Facebook,
    pillBg: "bg-blue-600/25 text-blue-300",
    cardHover: "hover:border-blue-400/50 hover:bg-blue-500/10",
  },
  website: {
    label: "Website",
    icon: Globe,
    pillBg: "bg-emerald-500/20 text-emerald-300",
    cardHover: "hover:border-emerald-400/50 hover:bg-emerald-500/10",
  },
  behance: {
    label: "Behance",
    icon: Globe,
    pillBg: "bg-indigo-500/20 text-indigo-300",
    cardHover: "hover:border-indigo-400/50 hover:bg-indigo-500/10",
  },
  dribbble: {
    label: "Dribbble",
    icon: Globe,
    pillBg: "bg-rose-500/20 text-rose-300",
    cardHover: "hover:border-rose-400/50 hover:bg-rose-500/10",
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
  const location = portfolio.contactInfo?.location || "";
  const bio = portfolio.description?.trim() || "";
  const socialLinks = (portfolio.socialLinks || []).filter(
    (s) => s.url && s.url.trim().length > 0,
  );
  const portfolioSlug = portfolio.username?.trim() || portfolio.id;
  const cardPublicUrl = `${BASE}/portfolio/card/${encodeURIComponent(portfolioSlug)}`;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050811] text-white flex items-center justify-center p-4 sm:p-8">
      {/* Subtle Grid & Ambient Spotlights */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-[28rem] w-[28rem] rounded-full bg-orange-500/25 blur-[140px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-cyan-500/15 blur-[140px]"
      />

      <div className="relative w-full max-w-[440px]">
        {/* Outer Gradient Rim */}
        <div className="rounded-[2.25rem] p-[1px] bg-gradient-to-b from-orange-400/50 via-white/15 to-cyan-400/30 shadow-[0_30px_100px_rgba(0,0,0,0.8)]">
          <div className="rounded-[2.2rem] bg-[#0a0f1c]/95 backdrop-blur-2xl overflow-hidden">
            {/* Digital Pass Header Strip */}
            <div className="relative px-6 pt-5 pb-16 bg-gradient-to-br from-[#131d33] via-[#0f172a] to-[#1a1320] border-b border-white/10">
              <div className="flex items-center justify-between text-[11px] font-semibold tracking-widest uppercase text-slate-300/80">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-orange-400" />
                  <span>Digital Pass</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-1 text-[10px] text-amber-200">
                  <Wifi className="w-3 h-3 rotate-90 text-orange-400" />
                  <span>Connect</span>
                </span>
              </div>
            </div>

            <div className="px-6 sm:px-8 pb-8">
              {/* Avatar & Identity */}
              <div className="-mt-12 flex flex-col items-center text-center">
                <div className="relative p-1 rounded-[1.75rem] bg-gradient-to-tr from-orange-500 via-amber-400 to-cyan-400 shadow-2xl shadow-orange-500/20">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={fullName}
                      className="w-28 h-28 rounded-[1.5rem] object-cover bg-slate-900 border-2 border-[#0a0f1c]"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-[1.5rem] bg-[#0d1424] flex items-center justify-center text-4xl font-extrabold text-orange-400 border-2 border-[#0a0f1c]">
                      {fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <h1 className="mt-4 text-2xl sm:text-[26px] font-extrabold tracking-tight text-white">
                  {fullName}
                </h1>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  {role ? (
                    <span className="inline-flex items-center rounded-full bg-orange-500/15 border border-orange-500/35 px-3.5 py-1 text-xs font-semibold text-orange-300">
                      {role}
                    </span>
                  ) : null}
                  {location ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] border border-white/10 px-3 py-1 text-xs text-slate-300">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      <span>{location}</span>
                    </span>
                  ) : null}
                </div>

                {bio ? (
                  <p className="mt-3 text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2 max-w-sm">
                    {bio}
                  </p>
                ) : null}
              </div>

              {/* Primary Action Row: Save Contact + Share */}
              <div className="mt-6 flex items-stretch gap-2.5">
                <a
                  href={`/api/portfolio/${encodeURIComponent(portfolio.id)}/vcard`}
                  download
                  className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:brightness-110 text-white font-bold py-3.5 px-5 shadow-lg shadow-orange-500/30 transition-all active:scale-[0.98]"
                >
                  <UserPlus className="w-5 h-5" />
                  <span>Save Contact</span>
                  <Download className="w-4 h-4 opacity-85" />
                </a>
                <ShareCardButton title={fullName} url={cardPublicUrl} />
              </div>

              {/* Direct Contact Cards */}
              {(email || phone) && (
                <div className="mt-6 space-y-2.5">
                  {phone && (
                    <a
                      href={`tel:${phone}`}
                      className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-emerald-400/40 transition-all"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
                          <Phone className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 text-left">
                          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                            Mobile
                          </p>
                          <p className="text-sm font-semibold text-white truncate" dir="ltr">
                            {phone}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 shrink-0 transition-colors" />
                    </a>
                  )}

                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-orange-400/40 transition-all"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-orange-500/15 border border-orange-500/25 text-orange-400 flex items-center justify-center shrink-0">
                          <Mail className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 text-left">
                          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                            Email
                          </p>
                          <p className="text-sm font-semibold text-white truncate">
                            {email}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-orange-400 shrink-0 transition-colors" />
                    </a>
                  )}
                </div>
              )}

              {/* Social & Links Grid */}
              {socialLinks.length > 0 && (
                <div className="mt-6 pt-5 border-t border-white/10">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
                    Connect Online
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {socialLinks.map((item) => {
                      const key = item.platform.toLowerCase();
                      const meta = SOCIAL_META[key] || {
                        label: item.platform,
                        icon: Globe,
                        pillBg: "bg-slate-500/20 text-slate-200",
                        cardHover: "hover:border-white/30 hover:bg-white/[0.07]",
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
                          className={`group flex items-center justify-between gap-2 p-3 rounded-2xl bg-white/[0.03] border border-white/10 transition-all ${meta.cardHover}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.pillBg}`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                              {meta.label}
                            </span>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white shrink-0 transition-colors" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Full Portfolio CTA */}
              <div className="mt-6 pt-5 border-t border-white/10">
                <Link
                  href={`/portfolio/${encodeURIComponent(portfolioSlug)}`}
                  className="group w-full flex items-center justify-center gap-2 rounded-2xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-orange-400/40 py-3.5 px-4 text-sm font-semibold text-slate-100 transition-all"
                >
                  <span>View Full Portfolio</span>
                  <ExternalLink className="w-4 h-4 text-orange-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
