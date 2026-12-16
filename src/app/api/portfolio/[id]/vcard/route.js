import { NextResponse } from "next/server";
import Portfolio from "../../../../models/Portfolio";
import "../../../../models/User";
import { connectDB } from "@/lib/mongodb";
import { findPortfolioBySlugOrId } from "@/lib/portfolioUsername";

function escapeVCardValue(value = "") {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export async function GET(req, context) {
  try {
    await connectDB();

    const { params } = context;
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Portfolio ID or username is required" },
        { status: 400 },
      );
    }

    const portfolio = await findPortfolioBySlugOrId(Portfolio, id);

    if (!portfolio || !portfolio.isPublished) {
      return NextResponse.json(
        { success: false, message: "Portfolio not found" },
        { status: 404 },
      );
    }

    const user = portfolio.userId && typeof portfolio.userId === "object" ? portfolio.userId : null;
    const fullName = (user?.name || portfolio.title || "Contact").trim();
    const email = (portfolio.contactInfo?.email || user?.email || "").trim();
    const phone = (portfolio.contactInfo?.phone || "").trim();
    const title = (portfolio.ownerRole || "").trim();

    const envSiteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXTAUTH_URL ||
      process.env.SITE_URL ||
      "";
    const forwardedHost =
      req.headers.get("x-forwarded-host") || req.headers.get("host");
    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const origin = (
      envSiteUrl ||
      (forwardedHost ? `${forwardedProto}://${forwardedHost}` : "") ||
      new URL(req.url).origin
    ).replace(/\/+$/, "");

    const slug = portfolio.username || portfolio._id.toString();
    const portfolioUrl = `${origin}/portfolio/${slug}`;

    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${escapeVCardValue(fullName)}`,
      `N:;${escapeVCardValue(fullName)};;;`,
    ];

    if (title) {
      lines.push(`TITLE:${escapeVCardValue(title)}`);
    }
    if (email) {
      lines.push(`EMAIL;TYPE=INTERNET:${escapeVCardValue(email)}`);
    }
    if (phone) {
      lines.push(`TEL;TYPE=CELL:${escapeVCardValue(phone)}`);
    }

    lines.push(`URL:${portfolioUrl}`);

    const socialEntries = Object.entries(portfolio.socialLinks || {}).filter(
      ([, url]) => typeof url === "string" && url.trim().length > 0,
    );
    for (const [platform, url] of socialEntries) {
      lines.push(`X-SOCIALPROFILE;TYPE=${platform}:${url.trim()}`);
    }

    lines.push("END:VCARD");

    const vcardContent = lines.join("\r\n");
    const safeFilename =
      fullName.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_") || "contact";

    return new NextResponse(vcardContent, {
      status: 200,
      headers: {
        "Content-Type": "text/vcard; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeFilename}.vcf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("vCard generation error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to generate vCard" },
      { status: 500 },
    );
  }
}
