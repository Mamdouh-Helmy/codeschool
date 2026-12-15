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
} from "lucide-react";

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

export default async function PortfolioBusinessCardPage({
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
  const portfolioSlug = (portfolio as { username?: string }).username || portfolio.id;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          {avatar ? (
            <img
              src={avatar}
              alt={fullName}
              className="w-24 h-24 rounded-full object-cover border-2 border-emerald-500/60 shadow-lg"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-emerald-500/15 border-2 border-emerald-500/40 flex items-center justify-center text-3xl font-bold text-emerald-400">
              {fullName.charAt(0).toUpperCase()}
            </div>
          )}

          <div>
            <h1 className="text-2xl font-bold tracking-tight">{fullName}</h1>
            {role ? (
              <p className="text-sm text-emerald-400 mt-1">{role}</p>
            ) : null}
          </div>
        </div>

        {/* Save Contact CTA */}
        <a
          href={`/api/portfolio/${encodeURIComponent(portfolio.id)}/vcard`}
          download
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 px-4 transition-colors"
        >
          <Download className="w-5 h-5" />
          <span>Save Contact</span>
        </a>

        {/* Contact Details */}
        {(email || phone) && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            {email && (
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors"
              >
                <Mail className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="text-sm text-slate-200 truncate">{email}</span>
              </a>
            )}
            {phone && (
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors"
              >
                <Phone className="w-5 h-5 text-emerald-400 shrink-0" />
                <span className="text-sm text-slate-200 truncate">{phone}</span>
              </a>
            )}
          </div>
        )}

        {/* Social Links (only populated ones) */}
        {socialLinks.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Social &amp; Links
            </p>
            <div className="grid grid-cols-1 gap-2">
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
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-5 h-5 text-emerald-400 shrink-0" />
                      <span className="text-sm font-medium text-slate-100">
                        {meta.label}
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Full Portfolio Link */}
        <div className="pt-2 text-center">
          <Link
            href={`/portfolio/${encodeURIComponent(portfolioSlug)}`}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <span>View Full Portfolio</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}
