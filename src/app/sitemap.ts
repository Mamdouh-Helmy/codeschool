import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/mongodb";
import BlogPost from "@/app/models/BlogPost";

export const revalidate = 3600;

const BASE = "https://codeschool.online";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    "",
    "/about",
    "/curriculum",
    "/contact",
    "/schedules",
    "/subscriptions",
    "/webinars",
    "/blog",
  ];

  const staticPages: MetadataRoute.Sitemap = paths.map((p) => {
    const clean = p || "/";
    return {
      url: `${BASE}${p}`,
      lastModified: new Date(),
      alternates: {
        languages: {
          ar: `${BASE}${clean}?lang=ar`,
          en: `${BASE}${clean}?lang=en`,
        },
      },
    };
  });

  let posts: MetadataRoute.Sitemap = [];
  try {
    await connectDB();
    const docs = await BlogPost.find({
      status: "published",
      slug: { $exists: true, $ne: "" },
    })
      .select("slug updatedAt")
      .lean();

    posts = docs.map((d: any) => ({
      url: `${BASE}/blog/${encodeURIComponent(d.slug)}`,
      lastModified: d.updatedAt ? new Date(d.updatedAt) : new Date(),
    }));
  } catch (e) {
    console.error("sitemap: blog fetch failed", e);
  }

  return [...staticPages, ...posts];
}
