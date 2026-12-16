"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { CheckCircle, Phone, User, ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";

export type PricingPlan = {
  _id?: string;
  id?: string;
  name: string;
  description: string;
  price: number;
  originalPrice: number;
  discount: number;
  currency: string;
  billingPeriod: string;
  features: string[];
  isPopular?: boolean;
};

const WHATSAPP_NUMBER = "201110050892";

const DynamicPricing = ({
  initialPlans = [],
}: {
  initialPlans?: PricingPlan[];
}) => {
  const hasInitial = initialPlans.length > 0;
  const [plans, setPlans] = useState<PricingPlan[]>(initialPlans);
  const [loading, setLoading] = useState(!hasInitial);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [subscribedPlans, setSubscribedPlans] = useState<string[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedPlanData, setSelectedPlanData] = useState<PricingPlan | null>(null);

  // Guest / Parent booking form state
  const [parentName, setParentName] = useState("");
  const [phone, setPhone] = useState("");
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [bookingRef, setBookingRef] = useState("");
  const requestKeyRef = useRef<string>("");
  const submitLockRef = useRef(false);

  const searchParams = useSearchParams();
  const { t } = useI18n();
  const planIdFromQuery = searchParams.get("plan");
  const { locale } = useLocale();
  const isAr = locale === "ar";

  useEffect(() => {
    if (hasInitial) return;
    const fetchPlans = async () => {
      try {
        const res = await fetch("/api/pricing", { cache: "no-store" });
        const result = await res.json();
        if (result.success && result.data?.length > 0) setPlans(result.data);
        else setError(t("pricing.noPlans"));
      } catch (err) {
        console.error("Fetch pricing error:", err);
        setError(t("pricing.loadError"));
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, [hasInitial, t]);

  useEffect(() => {
    if (planIdFromQuery) setSelectedPlan(planIdFromQuery);
  }, [planIdFromQuery]);

  useEffect(() => {
    const fetchUserSubscriptions = async () => {
      try {
        const res = await fetch("/api/subscriptions", { cache: "no-store" });
        if (!res.ok) return;
        const result = await res.json();
        if (result.success && result.data?.length > 0) {
          const userSubs = result.data
            .filter((sub: any) => sub.status !== "cancelled")
            .map((sub: any) => sub.plan?._id || sub.plan);
          setSubscribedPlans(userSubs);
        }
      } catch {
        // Guest visitor — no active session
      }
    };
    fetchUserSubscriptions();
  }, []);

  const handleSubscribe = (planId: string) => {
    if (subscribedPlans.includes(planId)) {
      toast.error(t("eventTicket.alreadySubscribed"));
      return;
    }

    const selectedPlanInfo = plans.find((p) => p._id === planId || p.id === planId);
    if (!selectedPlanInfo) {
      toast.error(t("pricing.planNotFound") || "الخطة غير موجودة");
      return;
    }

    requestKeyRef.current = `${planId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setBookingConfirmed(false);
    setBookingRef("");
    setSelectedPlanData(selectedPlanInfo);
    setShowBookingModal(true);
  };

  const confirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanData || submitLockRef.current || bookingConfirmed) return;

    const cleanName = parentName.trim();
    const cleanPhone = phone.trim();
    if (!cleanName || cleanPhone.length < 8) {
      toast.error(
        isAr
          ? "يرجى كتابة الاسم ورقم الموبايل بشكل صحيح"
          : "Please enter a valid name and mobile number",
      );
      return;
    }

    submitLockRef.current = true;
    setProcessing(true);

    try {
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      const res = await fetch("/api/booking-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "booking_confirmed",
          requestKey: requestKeyRef.current,
          planId: selectedPlanData._id || selectedPlanData.id,
          planName: selectedPlanData.name,
          price: selectedPlanData.price,
          currency: selectedPlanData.currency,
          parentName: cleanName,
          phone: cleanPhone,
          locale: isAr ? "ar" : "en",
          source: isMobile ? "mobile" : "desktop",
        }),
      });

      const json = await res.json();
      if (json.success) {
        setBookingConfirmed(true);
        setBookingRef(json.data?._id?.toString().slice(-6).toUpperCase() || "CONFIRMED");
        toast.success(
          isAr
            ? "تم تأكيد طلب الحجز بنجاح! سيتواصل معك فريقنا قريباً."
            : "Booking confirmed! Our team will contact you shortly.",
        );
      } else {
        toast.error(json.message || "Error");
      }
    } catch {
      toast.error(isAr ? "حدث خطأ أثناء تأكيد الحجز" : "Failed to confirm booking");
    } finally {
      setProcessing(false);
      submitLockRef.current = false;
    }
  };

  const openWhatsApp = () => {
    if (!selectedPlanData) return;

    // Track WhatsApp click separately from confirmed bookings
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const payload = JSON.stringify({
      eventType: "whatsapp_click",
      planId: selectedPlanData._id || selectedPlanData.id,
      planName: selectedPlanData.name,
      price: selectedPlanData.price,
      currency: selectedPlanData.currency,
      parentName: parentName.trim(),
      phone: phone.trim(),
      locale: isAr ? "ar" : "en",
      source: isMobile ? "mobile" : "desktop",
    });

    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/booking-leads",
        new Blob([payload], { type: "application/json" }),
      );
    } else {
      fetch("/api/booking-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }

    const periodText =
      selectedPlanData.billingPeriod === "monthly"
        ? "شهري"
        : selectedPlanData.billingPeriod === "yearly"
          ? "سنوي"
          : selectedPlanData.billingPeriod;

    const message = [
      "مرحباً، أريد الاستفسار والحجز في الباقة التالية:",
      `*الباقة:* ${selectedPlanData.name}`,
      `*السعر:* ${selectedPlanData.price} ${selectedPlanData.currency}`,
      `*المدة:* ${periodText}`,
      parentName.trim() ? `*الاسم:* ${parentName.trim()}` : "",
      phone.trim() ? `*الموبايل:* ${phone.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const closeModal = () => {
    setShowBookingModal(false);
    setSelectedPlanData(null);
    setBookingConfirmed(false);
  };

  const cleanFeatureText = (feature: string) =>
    feature.replace(/^"|",$|"$/g, "").trim();

  if (loading)
    return (
      <div className="py-20 text-center text-gray-500">{t("pricing.loading")}</div>
    );
  if (error)
    return <div className="py-20 text-center text-red-500">{error}</div>;

  return (
    <section className="bg-white dark:bg-darklight py-20 mt-6">
      <Toaster position="top-center" />
      <div className="container">
        <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {plans.map((plan) => {
            const planId = plan._id || plan.id || "";
            const isSelected = selectedPlan === planId;
            const isSubscribed = subscribedPlans.includes(planId);
            const hasDiscount = plan.discount > 0;

            return (
              <div
                key={planId}
                className={`relative bg-white dark:bg-darkmode rounded-2xl shadow-lg p-8 transition-all flex flex-col justify-between ${
                  isSelected ? "ring-4 ring-primary scale-[1.02]" : "hover:shadow-xl"
                } ${plan.isPopular ? "border-2 border-primary" : ""}`}
              >
                <div>
                  {plan.isPopular && (
                    <div className="absolute top-4 start-4 bg-primary text-white px-3 py-1 rounded-full text-xs font-semibold">
                      {t("pricing.popular") || "الأكثر شيوعاً"}
                    </div>
                  )}
                  {isSelected && (
                    <div className="absolute top-4 end-4 bg-primary text-white px-3 py-1 rounded-full text-xs font-semibold">
                      {t("common.selected")}
                    </div>
                  )}
                  {hasDiscount && !isSelected && (
                    <div className="absolute top-4 end-4 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                      {plan.discount}% {t("pricing.discount") || "خصم"}
                    </div>
                  )}
                  <h3 className="text-2xl font-bold text-center my-6">{plan.name}</h3>
                  <p className="text-center text-gray-600 dark:text-gray-300 mb-4">
                    {plan.description}
                  </p>

                  <div className="text-center mb-6">
                    {hasDiscount && (
                      <div className="flex justify-center items-center gap-2 mb-2">
                        <span className="text-lg text-gray-500 line-through">
                          {plan.originalPrice} {plan.currency}
                        </span>
                        <span className="text-primary px-2 py-1 rounded text-sm font-semibold">
                          {plan.discount}% {t("pricing.off") || "خصم"}
                        </span>
                      </div>
                    )}
                    {isAr ? (
                      <p className="text-4xl font-bold text-primary">
                        <span className="text-gray-500 text-base ms-1">
                          {plan.billingPeriod} /
                        </span>{" "}
                        {plan.price} {plan.currency}
                      </p>
                    ) : (
                      <p className="text-4xl font-bold text-primary">
                        {plan.price} {plan.currency}{" "}
                        <span className="text-gray-500 text-base ms-1">
                          / {plan.billingPeriod}
                        </span>
                      </p>
                    )}
                  </div>

                  {plan.features && plan.features.length > 0 && (
                    <div className="mb-6">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                        {t("pricing.features") || "المميزات:"}
                      </h4>
                      <ul className="space-y-2">
                        {plan.features.map((feature, index) => (
                          <li
                            key={index}
                            className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300"
                          >
                            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span>{cleanFeatureText(feature)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  {isSubscribed ? (
                    <button
                      disabled
                      className="w-full flex items-center justify-center gap-2 py-3 bg-gray-400 text-white rounded-lg font-semibold cursor-not-allowed"
                    >
                      <CheckCircle className="w-5 h-5 text-white" />
                      <span>{t("eventTicket.subscribed")}</span>
                    </button>
                  ) : isSelected ? (
                    <button
                      onClick={() => handleSubscribe(planId)}
                      disabled={processing}
                      className="w-full py-3 rounded-lg font-semibold transition bg-primary text-white hover:bg-primary/90"
                    >
                      {t("pricing.subscribe")}
                    </button>
                  ) : (
                    <button
                      onClick={() => setSelectedPlan(planId)}
                      disabled={processing}
                      className="block w-full py-3 text-center border border-gray-300 text-MidnightNavyText dark:text-white rounded-lg font-semibold transition hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      {t("pricing.choosePlan")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile-friendly Booking & WhatsApp Modal */}
      {showBookingModal && selectedPlanData && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-darkmode p-6 sm:p-8 rounded-2xl shadow-2xl w-full max-w-[500px] max-h-[90vh] overflow-y-auto relative"
          >
            <button
              onClick={closeModal}
              aria-label="Close"
              className="absolute top-3 end-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl font-bold w-8 h-8 flex items-center justify-center"
            >
              ×
            </button>

            {bookingConfirmed ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="text-2xl font-bold text-MidnightNavyText dark:text-white">
                  {isAr ? "تم تأكيد الحجز بنجاح!" : "Booking Confirmed!"}
                </h3>
                <p className="text-sm text-SlateBlueText dark:text-darktext">
                  {isAr
                    ? `تم تسجيل طلبك لباقة "${selectedPlanData.name}" وسيتم التواصل معك على رقم ${phone}.`
                    : `Your request for "${selectedPlanData.name}" has been received. We will contact ${phone}.`}
                </p>
                {bookingRef && (
                  <p className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                    #{bookingRef}
                  </p>
                )}

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={openWhatsApp}
                    className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <span>{t("pricing.openWhatsApp")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold"
                  >
                    {t("common.close") || (isAr ? "إغلاق" : "Close")}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={confirmBooking} className="space-y-5">
                <div className="text-center">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">
                    {t("pricing.confirmSubscription")}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                    {selectedPlanData.name} —{" "}
                    <strong className="text-primary">
                      {selectedPlanData.price} {selectedPlanData.currency}
                    </strong>
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder={isAr ? "اسم ولي الأمر *" : "Parent Full Name *"}
                      className="w-full rounded-xl border border-gray-300 dark:border-dark_border bg-IcyBreeze dark:bg-dark_input ps-10 pe-3.5 py-3 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={isAr ? "رقم الموبايل / الواتساب *" : "Mobile / WhatsApp *"}
                      className="w-full rounded-xl border border-gray-300 dark:border-dark_border bg-IcyBreeze dark:bg-dark_input ps-10 pe-3.5 py-3 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={processing}
                    className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-sm transition disabled:opacity-50"
                  >
                    {processing
                      ? isAr
                        ? "جاري التأكيد..."
                        : "Confirming..."
                      : isAr
                        ? "تأكيد الحجز"
                        : "Confirm Booking"}
                  </button>
                  <button
                    type="button"
                    onClick={openWhatsApp}
                    className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition"
                  >
                    {t("pricing.openWhatsApp")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default DynamicPricing;
