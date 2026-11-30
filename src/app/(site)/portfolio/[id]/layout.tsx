import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

// صور base64 (data:) مش بتشتغل في الـ preview، فبنتخطاها
function pickImage(...candidates: Array<string | undefined | null>): string {
  for (const img of candidates) {
    if (img && !img.startsWith("data:")) return img;
  }
  return FALLBACK_IMAGE;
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

  if (!mongoose.Types.ObjectId.isValid(id)) return notAvailable;

  try {
    await connectDB();

    // قراءة مباشرة من الداتابيز: مفيش زيادة في views
    const portfolio: any = await Portfolio.findOne({
      _id: id,
      isPublished: true,
    })
      .select("title description ownerRole ownerImage userId")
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
    const url = `${BASE}/portfolio/${id}`;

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
        images: [{ url: image, alt: name }],
      },
      twitter: {
        card: "summary",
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

  return (
    <PortfolioProvider portfolio={portfolio} id={id}>
      <Header />
      <StairTransition />
      {children}
    </PortfolioProvider>
  );
}