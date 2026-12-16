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
  MapPin,
  ArrowUpRight,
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
  const title = role ? `${name} — ${role}` : name;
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

const SOCIAL_META: Record<string, { label: string; icon: typeof Globe }> = {
  linkedin: { label: "LinkedIn", icon: Linkedin },
  github: { label: "GitHub", icon: Github },
  instagram: { label: "Instagram", icon: Instagram },
  twitter: { label: "Twitter / X", icon: Twitter },
  youtube: { label: "YouTube", icon: Youtube },
  facebook: { label: "Facebook", icon: Facebook },
  website: { label: "Website", icon: Globe },
  behance: { label: "Behance", icon: Globe },
  dribbble: { label: "Dribbble", icon: Globe },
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
  const firstName = fullName.split(" ")[0] || fullName;
  const role = portfolio.ownerRole || "";
  const avatar = portfolio.ownerImage || "";
  const email = portfolio.contactInfo?.email || "";
  const phone = portfolio.contactInfo?.phone || "";
  const location = portfolio.contactInfo?.location || "";
  const socialLinks = (portfolio.socialLinks || []).filter(
    (s) => s.url && s.url.trim().length > 0,
  );
  const portfolioSlug = portfolio.username?.trim() || portfolio.id;
  const cardPublicUrl = `${BASE}/portfolio/card/${encodeURIComponent(portfolioSlug)}`;

  return (
    <main className="min-h-screen bg-white dark:bg-darkmode text-secondary dark:text-white flex flex-col justify-between" dir="ltr">
      {/* Portfolio-matched Top Bar */}
      <header className="w-full py-6 border-b border-PowderBlueBorder dark:border-white/10">
        <div className="container mx-auto px-4 max-w-2xl flex items-center justify-between">
          <Link
            href={`/portfolio/${encodeURIComponent(portfolioSlug)}`}
            className="text-2xl font-bold tracking-tight"
          >
            {firstName}
            <span className="text-accent"> .</span>
          </Link>

          <Link
            href={`/portfolio/${encodeURIComponent(portfolioSlug)}`}
            className="inline-flex items-center gap-2 rounded-full bg-accent text-white dark:text-darkmode px-5 py-2 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>Full Portfolio</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Card Body matching Portfolio Home Style */}
      <section className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          {/* Avatar with exact dashed accent ring from Portfolio Photo.tsx */}
          <div className="flex flex-col items-center text-center">
            <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center">
              <div className="absolute inset-2 overflow-hidden rounded-full bg-IcyBreeze dark:bg-dark_input">
                {avatar ? (
                  <img
                    src={avatar}
                    alt={fullName}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-accent">
                    {fullName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <svg
                className="pointer-events-none absolute inset-0 w-full h-full text-accent"
                fill="transparent"
                viewBox="0 0 506 506"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  cx="253"
                  cy="253"
                  r="246"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="28 24 12 24"
                />
              </svg>
            </div>

            {role && (
              <span className="mt-5 text-sm font-medium uppercase tracking-widest text-SlateBlueText dark:text-white/70">
                {role}
              </span>
            )}
            <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-accent">
              {fullName}
            </h1>
            {location && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-SlateBlueText dark:text-white/60">
                <MapPin className="w-3.5 h-3.5 text-accent" />
                <span>{location}</span>
              </p>
            )}
          </div>

          {/* Primary Buttons matching Portfolio CTA */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href={`/api/portfolio/${encodeURIComponent(portfolio.id)}/vcard`}
              download
              className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-full bg-accent text-white dark:text-darkmode font-semibold py-3.5 px-6 hover:opacity-90 transition-all shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Save Contact</span>
            </a>
            <ShareCardButton title={fullName} url={cardPublicUrl} />
          </div>

          {/* Contact Rows */}
          {(phone || email) && (
            <div className="mt-8 space-y-3">
              {phone && (
                <a
                  href={`tel:${phone}`}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl bg-IcyBreeze dark:bg-darklight border border-PowderBlueBorder dark:border-white/10 hover:border-accent transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full border border-accent text-accent flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-SlateBlueText dark:text-white/50">
                        Phone
                      </p>
                      <p className="text-sm font-semibold truncate">{phone}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-accent shrink-0" />
                </a>
              )}

              {email && (
                <a
                  href={`mailto:${email}`}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl bg-IcyBreeze dark:bg-darklight border border-PowderBlueBorder dark:border-white/10 hover:border-accent transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full border border-accent text-accent flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-SlateBlueText dark:text-white/50">
                        Email
                      </p>
                      <p className="text-sm font-semibold truncate">{email}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-accent shrink-0" />
                </a>
              )}
            </div>
          )}

          {/* Social Links matching Portfolio Circular Accent Buttons */}
          {socialLinks.length > 0 && (
            <div className="mt-8 text-center">
              <p className="text-xs uppercase tracking-widest text-SlateBlueText dark:text-white/50 mb-4">
                Social &amp; Links
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {socialLinks.map((item) => {
                  const key = item.platform.toLowerCase();
                  const meta = SOCIAL_META[key] || {
                    label: item.platform,
                    icon: Globe,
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
                      title={meta.label}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-accent text-accent text-sm font-medium hover:bg-accent hover:text-darkmode transition-all duration-300"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{meta.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="py-5 text-center text-xs text-SlateBlueText dark:text-white/40 border-t border-PowderBlueBorder dark:border-white/10">
        <Link
          href={`/portfolio/${encodeURIComponent(portfolioSlug)}`}
          className="hover:text-accent transition-colors"
        >
          View Full Portfolio — {firstName}
        </Link>
      </footer>
    </main>
  );
}
