//app/(site)/subscriptions/page.tsx
import Testimonials from "@/components/Home/Testimonials";
import TicketSection from "@/components/Home/TicketSection";
import WorkSpeakers from "@/components/Home/Projects";
import HeroSub from "@/components/SharedComponent/HeroSub";
import DynamicPricing from "@/components/Home/Pricing/DynamicPricing";
import React from "react";
import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Subscriptions & Pricing Plans | باقات الاشتراك والأسعار | Code School",
  description:
    "Explore Code School subscription plans and coding courses for kids and teens. اختر باقة الاشتراك المناسبة لتعليم البرمجة للأطفال والناشئين في كود سكول.",
  alternates: {
    canonical: "/subscriptions",
  },
};

const page = () => {
  const breadcrumbLinks = [
    { href: "/", text: "Home" },
    { href: "/subscriptions", text: "subscriptions" },
  ];
  return (
    <>
      <HeroSub
        title="Subscriptions"
        description="Discover a wealth of insightful materials meticulously crafted to provide you with a comprehensive."
        breadcrumbLinks={breadcrumbLinks}
      />
      <DynamicPricing />
      {/* <TicketSection /> */}
    </>
  );
};

export default page;
