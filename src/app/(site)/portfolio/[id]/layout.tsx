import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { fetchPortfolio } from "@/lib/fetchPortfolio";
import Portfolio from "@/app/models/Portfolio";
import User from "@/app/models/User";
import { PortfolioProvider } from "../../../../../context/PortfolioContext";
import Header from "../../../../components/Portfolio/public/Header";
import StairTransition from "../../../../components/Portfolio/public/StairTransition";
import "./scrollbar.css";

const BASE = "https://codeschool.online";
// غيّرها لصورة اللوجو / OG image بتاعة الموقع لو عندك
const FALLBACK_IMAGE = "/images/default-avatar.jpg";

interface LayoutProps {
  children: ReactNode;
  params: Promise<{ id: string }>;
}

function toAbsoluteUrl(url: string): string {
  if (!url) return `${BASE}${FALLBACK_IMAGE}`;
  if (/^https?:\/\//i.test(url)) return url;
  return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

// صور base64 (data:) مش بتشتغل في الـ preview، فبنتخطاها
function pickImage(...candidates: Array<string | undefined | null>): string {
  for (const img of candidates) {
    if (img && !img.startsWith("data:")) return toAbsoluteUrl(img);
  }
  return `${BASE}${FALLBACK_IMAGE}`;
}

function clip(text: string, max: number): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const notAvailable: Metadata = {
    title: "Portfolio | CodeSchool",
    robots: { index: false, follow: false },
  };

  if (!id) return notAvailable;

  try {
    await connectDB();

    const normalized = id.trim().toLowerCase();
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ username: normalized }, { _id: id }], isPublished: true }
      : { username: normalized, isPublished: true };

    // قراءة مباشرة من الداتابيز: مفيش زيادة في views
    const portfolio: any = await Portfolio.findOne(query)
      .select("title description ownerRole ownerImage userId username")
      .lean();

    if (!portfolio) return notAvailable;

    const user: any = await User.findById(portfolio.userId)
      .select("name image profile")
      .lean();

    const name: string = user?.name || portfolio.title || "Portfolio";
    const role: string = portfolio.ownerRole || user?.profile?.jobTitle || "";
    const title = role ? `${name} — ${role}` : name;

    const description = clip(
      portfolio.description ||
        user?.profile?.bio ||
        role ||
        `${name} Portfolio`,
      200,
    );

    const image = pickImage(portfolio.ownerImage, user?.image);
    const canonicalSlug = portfolio.username || id;
    const url = `${BASE}/portfolio/${canonicalSlug}`;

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
  } catch (error) {
    console.error("portfolio generateMetadata failed:", error);
    return { title: "Portfolio | CodeSchool" };
  }
}

export default async function PortfolioTemplateLayout({
  children,
  params,
}: LayoutProps) {
  const { id } = await params;
  const portfolio = await fetchPortfolio(id);

  if (!portfolio) {
    notFound();
  }

  // ✅ إذا كان للبورتفوليو username مخصص وتم الدخول بالـ ID القديم، وجّه تلقائياً للـ username
  if (
    portfolio.username &&
    id.trim().toLowerCase() !== portfolio.username.trim().toLowerCase()
  ) {
    redirect(`/portfolio/${encodeURIComponent(portfolio.username)}`);
  }

  return (
    <PortfolioProvider portfolio={portfolio} id={id}>
      <Header />
      <StairTransition />
      {children}
    </PortfolioProvider>
  );
}