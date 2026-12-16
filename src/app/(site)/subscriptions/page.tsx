//app/(site)/subscriptions/page.tsx
import HeroSub from "@/components/SharedComponent/HeroSub";
import DynamicPricing, {
  type PricingPlan,
} from "@/components/Home/Pricing/DynamicPricing";
import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connectDB } from "@/lib/mongodb";
import PricingPlanModel from "@/app/models/PricingPlan";
import { buildLocalizedMetadata, getServerLocale } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return buildLocalizedMetadata({
    path: "/subscriptions",
    locale,
    titleAr: "باقات الاشتراك والأسعار | كود سكول",
    titleEn: "Subscriptions & Pricing Plans | Code School",
    descriptionAr:
      "اختر باقة الاشتراك المناسبة لطفلك لتعلم البرمجة والذكاء الاصطناعي في أكاديمية كود سكول.",
    descriptionEn:
      "Explore Code School subscription plans and flexible pricing packages for kids and teens coding courses.",
  });
}

async function getActivePricingPlans(): Promise<PricingPlan[]> {
  try {
    await connectDB();
    const docs = await PricingPlanModel.find({ isActive: true })
      .sort({ price: 1 })
      .lean();
    return docs.map((d: any) => ({
      _id: d._id.toString(),
      id: d._id.toString(),
      name: d.name || "",
      description: d.description || "",
      price: Number(d.price) || 0,
      originalPrice: Number(d.originalPrice) || 0,
      discount: Number(d.discount) || 0,
      currency: d.currency || "EGP",
      billingPeriod: d.billingPeriod || "monthly",
      features: Array.isArray(d.features) ? d.features : [],
      isPopular: Boolean(d.isPopular),
    }));
  } catch (e) {
    console.error("Failed to fetch SSR pricing plans:", e);
    return [];
  }
}

export default async function SubscriptionsPage() {
  const [locale, initialPlans] = await Promise.all([
    getServerLocale(),
    getActivePricingPlans(),
  ]);

  const isAr = locale === "ar";
  const breadcrumbLinks = [
    { href: "/", text: isAr ? "الرئيسية" : "Home" },
    { href: "/subscriptions", text: isAr ? "باقات الاشتراك" : "Subscriptions" },
  ];

  return (
    <>
      <HeroSub
        title={isAr ? "باقات الاشتراك" : "Subscriptions"}
        description={
          isAr
            ? "اختر الباقة المناسبة لرحلة طفلك التعليمية في البرمجة وبناء المشاريع الحقيقية."
            : "Choose the right coding subscription plan tailored for your child's learning journey."
        }
        breadcrumbLinks={breadcrumbLinks}
      />
      <Suspense fallback={null}>
        <DynamicPricing initialPlans={initialPlans} />
      </Suspense>
    </>
  );
}
