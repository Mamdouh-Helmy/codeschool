"use client";
import Link from "next/link";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { useContext, useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Logo from "./Logo";
import HeaderLink from "../Header/Navigation/HeaderLink";
import MobileHeaderLink from "../Header/Navigation/MobileHeaderLink";
import Signin from "@/components/Auth/SignIn";
import SignUp from "@/components/Auth/SignUp";
import ProfileModal from "@/components/Auth/ProfileModal";
import { useTheme } from "next-themes";
import { Icon } from "@iconify/react/dist/iconify.js";
import { SuccessfullLogin } from "@/components/Auth/AuthDialog/SuccessfulLogin";
import { FailedLogin } from "@/components/Auth/AuthDialog/FailedLogin";
import { UserRegistered } from "@/components/Auth/AuthDialog/UserRegistered";
import AuthDialogContext from "@/app/context/AuthDialogContext";
import { useLocale } from "@/app/context/LocaleContext";
import { useI18n } from "@/i18n/I18nProvider";
import { useHeaderData } from "@/hooks/useHeaderData";

const DEFAULT_AVATAR = "/images/default-avatar.jpg";

type LocalUser = {
  id?: string;
  name?: string;
  email?: string;
  username?: string;
  role?: string;
  image?: string | null;
  [key: string]: any;
};

// ✅ Portal: بيرندر الـ children في document.body بره الـ header تمامًا
// عشان يتخطى أي stacking context (fixed / transform / z-index) في الصفحة
const BodyPortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return createPortal(children, document.body);
};

const Header: React.FC = () => {
  const pathUrl = usePathname();
  const { theme, setTheme } = useTheme();
  const router = useRouter();

  // ✅ next-auth session بدل localStorage
  const { data: session, status } = useSession();

  const [navbarOpen, setNavbarOpen] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [isSignUpOpen, setIsSignUpOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Dropdown states
  const [marketingDropdownOpen, setMarketingDropdownOpen] = useState(false);
  const [instructorDropdownOpen, setInstructorDropdownOpen] = useState(false);
  const [studentDropdownOpen, setStudentDropdownOpen] = useState(false);
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);
  const [guestDropdownOpen, setGuestDropdownOpen] = useState(false);

  const navbarRef = useRef<HTMLDivElement>(null);
  const signInRef = useRef<HTMLDivElement>(null);
  const signUpRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const marketingDropdownRef = useRef<HTMLLIElement>(null);
  const instructorDropdownRef = useRef<HTMLLIElement>(null);
  const studentDropdownRef = useRef<HTMLLIElement>(null);
  const adminDropdownRef = useRef<HTMLLIElement>(null);
  const guestDropdownRef = useRef<HTMLLIElement>(null);

  const { headerData, loading } = useHeaderData();

  const handleScroll = () => setSticky(window.scrollY >= 80);

  const handleClickOutside = (event: MouseEvent) => {
    if (signInRef.current && !signInRef.current.contains(event.target as Node))
      setIsSignInOpen(false);
    if (signUpRef.current && !signUpRef.current.contains(event.target as Node))
      setIsSignUpOpen(false);
    if (
      profileRef.current &&
      !profileRef.current.contains(event.target as Node)
    )
      setIsProfileOpen(false);
    if (
      mobileMenuRef.current &&
      !mobileMenuRef.current.contains(event.target as Node) &&
      navbarOpen
    )
      setNavbarOpen(false);

    if (
      marketingDropdownRef.current &&
      !marketingDropdownRef.current.contains(event.target as Node)
    )
      setMarketingDropdownOpen(false);
    if (
      instructorDropdownRef.current &&
      !instructorDropdownRef.current.contains(event.target as Node)
    )
      setInstructorDropdownOpen(false);
    if (
      studentDropdownRef.current &&
      !studentDropdownRef.current.contains(event.target as Node)
    )
      setStudentDropdownOpen(false);
    if (
      adminDropdownRef.current &&
      !adminDropdownRef.current.contains(event.target as Node)
    )
      setAdminDropdownOpen(false);
    if (
      guestDropdownRef.current &&
      !guestDropdownRef.current.contains(event.target as Node)
    )
      setGuestDropdownOpen(false);
  };

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [navbarOpen, isSignInOpen, isSignUpOpen, isProfileOpen]);

  const authDialog = useContext(AuthDialogContext);
  const { locale, toggleLocale } = useLocale();
  const { t } = useI18n();

  // ✅ localUser بقى مشتق من next-auth session بدل ما يبقى state منفصل بيتحدث من localStorage
  const localUser: LocalUser | null = session?.user
    ? {
        id: (session.user as any).id,
        name: session.user.name || undefined,
        email: session.user.email || undefined,
        username: (session.user as any).username,
        role: (session.user as any).role,
        image: session.user.image || null,
      }
    : null;

  const loadingUser = status === "loading";

  const [portfolioId, setPortfolioId] = useState<string | null>(null);

  // ✅ مبقاش محتاج Bearer token — next-auth session cookie بتتبعت أوتوماتيك
  // مع أي fetch لنفس الدومين، بس لازم الـ API route يكون بيستخدم next-auth
  // (getUserFromRequest) بدل ما يدور على Authorization header
  const fetchPortfolioId = async () => {
    try {
      const res = await fetch("/api/portfolio", {
        credentials: "include",
      });
      const data = await res.json();

      console.log("portfolio response:", data);

      const portfolioObj =
        data.portfolio ??
        data.data ??
        (Array.isArray(data.portfolios) ? data.portfolios[0] : null) ??
        (Array.isArray(data) ? data[0] : null);

      const id =
        portfolioObj?.username ||
        portfolioObj?._id ||
        portfolioObj?.id ||
        null;

      if (data.success !== false && id) {
        setPortfolioId(id);
      } else {
        setPortfolioId(null);
      }
    } catch (err) {
      console.error("Error fetching portfolio id:", err);
      setPortfolioId(null);
    }
  };

  useEffect(() => {
    if (localUser) {
      fetchPortfolioId();
    } else {
      setPortfolioId(null);
    }
  }, [localUser?.id]);

  const handleProfileUpdate = (updatedUser: LocalUser) => {
    // ملحوظة: next-auth session مش بتتحدث تلقائيًا لما تعدل بيانات البروفايل
    // من الداتابيز مباشرة. لو التحديث محتاج يظهر فورًا في الهيدر، استخدم
    // `update()` من useSession، أو خلي المستخدم يعمل refresh بسيط للصفحة.
    router.refresh();
  };

  // ✅ signOut من next-auth بدل استدعاء /api/auth/logout يدويًا
  const handleSignOut = async () => {
    try {
      setPortfolioId(null);
      await signOut({ redirect: false });
      router.push("/");
    } catch (error) {
      console.error("حدث خطأ أثناء تسجيل الخروج:", error);
    }
  };

  const canAccessPortfolio = localUser &&
    (localUser.role === "student" || localUser.role === "admin" || localUser.role === "marketing" || localUser.role === "user" || localUser.role === "instructor" || localUser.role === "guest");

  const closeAllDropdowns = () => {
    setMarketingDropdownOpen(false);
    setInstructorDropdownOpen(false);
    setStudentDropdownOpen(false);
    setAdminDropdownOpen(false);
    setGuestDropdownOpen(false);
  };

  return (
    <>
      <div className="relative"></div>
      <header
        className={`fixed h-24 top-0 py-1 z-50 w-full bg-transparent transition-all ${sticky
          ? "shadow-lg dark:shadow-darkmd bg-white dark:bg-darkmode"
          : "shadow-none"
          }`}
      >
        <div className="container">
          <div className="flex items-center justify-between gap-4 xl:gap-6 py-5">
            <div className="shrink-0">
              <Logo />
            </div>
            {!loading && (
              <ul className="hidden lg:flex flex-1 items-center justify-center gap-4 xl:gap-6 min-w-0">
                {headerData.map((item, index) => (
                  <HeaderLink key={index} item={item} />
                ))}

                {/* Dropdown for Marketing role */}
                {localUser?.role === "marketing" && (
                  <li className="relative" ref={marketingDropdownRef}>
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setMarketingDropdownOpen(!marketingDropdownOpen);
                      }}
                      className="flex items-center gap-1 whitespace-nowrap text-sm xl:text-base font-medium text-gray-600 dark:text-gray-300 hover:text-primary transition-colors duration-200"
                    >
                      {t("nav.dashboard") || "لوحة التسويق"}
                      <svg
                        className={`ml-1 w-4 h-4 transition-transform ${marketingDropdownOpen ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {marketingDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-darklight rounded-lg shadow-lg dark:shadow-darkmd py-2 z-50 border border-gray-100 dark:border-dark_border">
                        <Link
                          href="/portfolio/builder"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                        </Link>
                        {localUser?.username && (
                          <Link
                            href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                            onClick={closeAllDropdowns}
                          >
                            {t("nav.myPortfolio") || "بورتفليو"}
                          </Link>
                        )}
                        <Link
                          href="/marketing"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.dashboard") || "لوحة التحكم"}
                        </Link>
                        <Link
                          href="/marketing/blogs"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.addBlog") || "إضافة مدونة"}
                        </Link>
                      </div>
                    )}
                  </li>
                )}

                {/* Dropdown for Instructor role */}
                {localUser?.role === "instructor" && (
                  <li className="relative" ref={instructorDropdownRef}>
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setInstructorDropdownOpen(!instructorDropdownOpen);
                      }}
                      className="flex items-center gap-1 whitespace-nowrap text-sm xl:text-base font-medium text-gray-600 dark:text-gray-300 hover:text-primary transition-colors duration-200"
                    >
                      {t("nav.instructorDashboard") || "لوحة المدرب"}
                      <svg
                        className={`ml-1 w-4 h-4 transition-transform ${instructorDropdownOpen ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {instructorDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-darklight rounded-lg shadow-lg dark:shadow-darkmd py-2 z-50 border border-gray-100 dark:border-dark_border">
                        <Link
                          href="/portfolio/builder"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                        </Link>
                        {localUser?.username && (
                          <Link
                            href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                            onClick={closeAllDropdowns}
                          >
                            {t("nav.myPortfolio") || "بورتفليو"}
                          </Link>
                        )}
                        <Link
                          href="/instructor"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.instructorDashboard") || "لوحة تحكم المدرّس"}
                        </Link>
                      </div>
                    )}
                  </li>
                )}

                {/* Dropdown for Student role */}
                {localUser?.role === "student" && (
                  <li className="relative" ref={studentDropdownRef}>
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setStudentDropdownOpen(!studentDropdownOpen);
                      }}
                      className="flex items-center gap-1 whitespace-nowrap text-sm xl:text-base font-medium text-gray-600 dark:text-gray-300 hover:text-primary transition-colors duration-200"
                    >
                      {t("nav.studentDashboard") || "لوحة الطالب"}
                      <svg
                        className={`ml-1 w-4 h-4 transition-transform ${studentDropdownOpen ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {studentDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-darklight rounded-lg shadow-lg dark:shadow-darkmd py-2 z-50 border border-gray-100 dark:border-dark_border">
                        <Link
                          href="/portfolio/builder"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                        </Link>
                        {localUser?.username && (
                          <Link
                            href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}

                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                            onClick={closeAllDropdowns}
                          >
                            {t("nav.myPortfolio") || "بورتفليو"}
                          </Link>
                        )}
                        <Link
                          href="/dashboard"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.dashboard") || "لوحة التحكم"}
                        </Link>
                      </div>
                    )}
                  </li>
                )}

                {/* Dropdown for Admin role */}
                {localUser?.role === "admin" && (
                  <li className="relative" ref={adminDropdownRef}>
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setAdminDropdownOpen(!adminDropdownOpen);
                      }}
                      className="flex items-center gap-1 whitespace-nowrap text-sm xl:text-base font-medium text-gray-600 dark:text-gray-300 hover:text-primary transition-colors duration-200"
                    >
                      {t("nav.adminDashboard") || "لوحة الأدمن"}
                      <svg
                        className={`ml-1 w-4 h-4 transition-transform ${adminDropdownOpen ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {adminDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-darklight rounded-lg shadow-lg dark:shadow-darkmd py-2 z-50 border border-gray-100 dark:border-dark_border">
                        <Link
                          href="/portfolio/builder"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                        </Link>
                        {localUser?.username && (
                          <Link
                            href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}

                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                            onClick={closeAllDropdowns}
                          >
                            {t("nav.myPortfolio") || "بورتفليو"}
                          </Link>
                        )}
                        <Link
                          href="/admin"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.dashboard") || "لوحة التحكم"}
                        </Link>
                      </div>
                    )}
                  </li>
                )}

                {/* Dropdown for Guest role */}
                {localUser?.role === "guest" && (
                  <li className="relative" ref={guestDropdownRef}>
                    <button
                      onClick={() => {
                        closeAllDropdowns();
                        setGuestDropdownOpen(!guestDropdownOpen);
                      }}
                      className="flex items-center gap-1 whitespace-nowrap text-sm xl:text-base font-medium text-gray-600 dark:text-gray-300 hover:text-primary transition-colors duration-200"
                    >
                      {t("nav.guestDashboard") || "لوحة الزائر"}
                      <svg
                        className={`ml-1 w-4 h-4 transition-transform ${guestDropdownOpen ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {guestDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-darklight rounded-lg shadow-lg dark:shadow-darkmd py-2 z-50 border border-gray-100 dark:border-dark_border">
                        <Link
                          href="/portfolio/builder"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                        </Link>
                        {localUser?.username && (
                          <Link
                            href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                            onClick={closeAllDropdowns}
                          >
                            {t("nav.myPortfolio") || "بورتفليو"}
                          </Link>
                        )}
                        <Link
                          href="/guest"
                          className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-darkhover transition-colors duration-150"
                          onClick={closeAllDropdowns}
                        >
                          {t("nav.dashboard") || "لوحة التحكم"}
                        </Link>
                      </div>
                    )}
                  </li>
                )}

                {/* Regular user (without dropdown) */}
                {localUser && localUser.role === "user" && canAccessPortfolio && (
                  <>
                    <li>
                      <Link
                        href="/portfolio/builder"
                        className={`text-base font-medium transition-colors duration-200 ${pathUrl === "/portfolio/builder"
                          ? "text-primary"
                          : "text-gray-600 dark:text-gray-300 hover:text-primary"
                          }`}
                      >
                        {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                      </Link>
                    </li>
                    {localUser?.username && (
                      <li>
                        <Link
                          href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}

                          className={`text-base font-medium transition-colors duration-200 ${pathUrl === `/portfolio/${portfolioId}` ? "text-primary"
                            : "text-gray-600 dark:text-gray-300 hover:text-primary"
                            }`}
                        >
                          {t("nav.myPortfolio") || "بورتفليو"}
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link
                        href="/dashboard"
                        className={`text-base font-medium transition-colors duration-200 ${pathUrl === "/dashboard"
                          ? "text-primary"
                          : "text-gray-600 dark:text-gray-300 hover:text-primary"
                          }`}
                      >
                        {t("nav.dashboard") || "لوحة التحكم"}
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            )}

            <div className="flex items-center gap-3 shrink-0">
              <button
                aria-label="Toggle language"
                onClick={toggleLocale}
                className="text-sm px-3 py-1.5 rounded-lg border border-slate-300 dark:border-dark_border dark:text-white whitespace-nowrap hover:border-primary transition-colors"
              >
                {locale === "en" ? "العربية" : "English"}
              </button>

              <button
                aria-label="Toggle theme"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="flex h-8 w-8 items-center justify-center text-body-color duration-300 dark:text-white"
              >
                <svg
                  viewBox="0 0 23 23"
                  className={`h-8 w-8 text-dark dark:hidden ${!sticky && pathUrl === "/" && "text-white"}`}
                >
                  <path d="M16.6111 15.855C17.591 15.1394 18.3151 14.1979 18.7723 13.1623C16.4824 13.4065 14.1342 12.4631 12.6795 10.4711C11.2248 8.47905 11.0409 5.95516 11.9705 3.84818C10.8449 3.9685 9.72768 4.37162 8.74781 5.08719C5.7759 7.25747 5.12529 11.4308 7.29558 14.4028C9.46586 17.3747 13.6392 18.0253 16.6111 15.855Z" />
                </svg>

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="hidden dark:block h-4 w-4"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              </button>

              {localUser ? (
                <>
                  <button
                    onClick={() => setIsProfileOpen(true)}
                    className="flex items-center gap-2 rounded-full p-1 hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200 shrink-0"
                  >
                    <img
                      src={
                        localUser.image && localUser.image.length > 0
                          ? localUser.image
                          : DEFAULT_AVATAR
                      }
                      alt="user avatar"
                      className="h-9 w-9 rounded-full object-cover border-2 border-transparent hover:border-primary transition-all duration-200 shrink-0"
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (!img.dataset.fallback) {
                          img.src = DEFAULT_AVATAR;
                          img.dataset.fallback = "true";
                        }
                      }}
                    />
                    <span className="hidden xl:block text-sm font-medium dark:text-white whitespace-nowrap max-w-[160px] truncate">
                      {localUser.name || localUser.email}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="#"
                    className="hidden lg:block btn_outline btn-2 hover-outline-slide-down rounded-lg"
                    onClick={(e) => {
                      e.preventDefault();
                      setIsSignInOpen(true);
                    }}
                  >
                    <span className="!py-2 !px-4">{t("header.signIn")}</span>
                  </Link>

                  <Link
                    href="#"
                    className="hidden lg:block btn btn-1 hover-filled-slide-down rounded-lg overflow-hidden"
                    onClick={(e) => {
                      e.preventDefault();
                      setIsSignUpOpen(true);
                    }}
                  >
                    <span className="!py-2 !px-4">{t("header.signUp")}</span>
                  </Link>
                </>
              )}

              <button
                onClick={() => setNavbarOpen(!navbarOpen)}
                className="block lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                aria-label="Toggle menu"
              >
                <span
                  className={`block w-6 h-0.5 bg-black dark:bg-white transition-all duration-200 ${navbarOpen ? "rotate-45 translate-y-2" : ""}`}
                ></span>
                <span
                  className={`block w-6 h-0.5 bg-black dark:bg-white mt-1.5 transition-all duration-200 ${navbarOpen ? "opacity-0" : ""}`}
                ></span>
                <span
                  className={`block w-6 h-0.5 bg-black dark:bg-white mt-1.5 transition-all duration-200 ${navbarOpen ? "-rotate-45 -translate-y-2" : ""}`}
                ></span>
              </button>
            </div>
          </div>
        </div>

        {navbarOpen && (
          <div className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-50 z-40" />
        )}

        {/* Mobile Menu */}
        <div
          ref={mobileMenuRef}
          className={`lg:hidden fixed top-0 right-0 h-full w-full bg-white dark:bg-darklight shadow-lg dark:shadow-black/40 transform transition-transform duration-300 max-w-64 ${navbarOpen ? "translate-x-0" : "translate-x-full"
            } z-50`}
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-dark_border">
            <h2 className="text-lg font-bold text-black dark:text-SlateBlueText">
              {t("header.menu")}
            </h2>
            <button
              onClick={() => setNavbarOpen(false)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-darkhover rounded-lg transition-all duration-200"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                className="dark:text-white"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <nav className="flex flex-col items-start p-4">
            {!loading &&
              headerData.map((item, index) => (
                <MobileHeaderLink key={index} item={item} />
              ))}

            {/* Mobile menu sections based on user role */}
            {localUser?.role === "marketing" && (
              <div className="w-full mb-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-darkmuted mb-2 px-4">
                  {t("nav.dashboard") || "لوحة التسويق"}
                </h3>
                <div className="space-y-1">
                  {canAccessPortfolio && (
                    <Link
                      href="/portfolio/builder"
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                    </Link>
                  )}
                  {canAccessPortfolio && localUser?.username && (
                    <Link
                      href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}

                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.myPortfolio") || "بورتفليو"}
                    </Link>
                  )}
                  <Link
                    href="/marketing"
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.dashboard") || "لوحة التحكم"}
                  </Link>
                  <Link
                    href="/marketing/blogs"
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.addBlog") || "إضافة مدونة"}
                  </Link>
                </div>
              </div>
            )}

            {localUser?.role === "instructor" && (
              <div className="w-full mb-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-darkmuted mb-2 px-4">
                  {t("nav.instructorDashboard") || "لوحة المدرب"}
                </h3>
                <div className="space-y-1">
                  {canAccessPortfolio && (
                    <Link
                      href="/portfolio/builder"
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                    </Link>
                  )}
                  {canAccessPortfolio && localUser?.username && (
                    <Link
                      href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}

                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.myPortfolio") || "بورتفليو"}
                    </Link>
                  )}
                  <Link
                    href="/instructor"
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.instructorDashboard") || "لوحة تحكم المدرّس"}
                  </Link>
                </div>
              </div>
            )}

            {localUser?.role === "student" && (
              <div className="w-full mb-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-darkmuted mb-2 px-4">
                  {t("nav.studentDashboard") || "لوحة الطالب"}
                </h3>
                <div className="space-y-1">
                  {canAccessPortfolio && (
                    <Link
                      href="/portfolio/builder"
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                    </Link>
                  )}
                  {canAccessPortfolio && localUser?.username && (
                    <Link
                      href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.myPortfolio") || "بورتفليو"}
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.dashboard") || "لوحة التحكم"}
                  </Link>
                </div>
              </div>
            )}

            {localUser?.role === "admin" && (
              <div className="w-full mb-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-darkmuted mb-2 px-4">
                  {t("nav.adminDashboard") || "لوحة الأدمن"}
                </h3>
                <div className="space-y-1">
                  {canAccessPortfolio && (
                    <Link
                      href="/portfolio/builder"
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                    </Link>
                  )}
                  {canAccessPortfolio && localUser?.username && (
                    <Link
                      href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.myPortfolio") || "بورتفليو"}
                    </Link>
                  )}
                  <Link
                    href="/admin"
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.dashboard") || "لوحة التحكم"}
                  </Link>
                </div>
              </div>
            )}

            {localUser?.role === "guest" && (
              <div className="w-full mb-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-darkmuted mb-2 px-4">
                  {t("nav.guestDashboard") || "لوحة الزائر"}
                </h3>
                <div className="space-y-1">
                  {canAccessPortfolio && (
                    <Link
                      href="/portfolio/builder"
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                    </Link>
                  )}
                  {canAccessPortfolio && localUser?.username && (
                    <Link
                      href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                      onClick={() => setNavbarOpen(false)}
                      className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                    >
                      {t("nav.myPortfolio") || "بورتفليو"}
                    </Link>
                  )}
                  <Link
                    href="/guest"
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.dashboard") || "لوحة التحكم"}
                  </Link>
                </div>
              </div>
            )}

            {/* Regular user */}
            {localUser && localUser.role === "user" && canAccessPortfolio && (
              <>
                <Link
                  href="/portfolio/builder"
                  onClick={() => setNavbarOpen(false)}
                  className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                >
                  {t("nav.createPortfolio") || "إنشاء بورتفليو"}
                </Link>
                {localUser?.username && (
                  <Link
                    href={portfolioId ? `/portfolio/${portfolioId}` : "/portfolio/builder"}
                    onClick={() => setNavbarOpen(false)}
                    className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                  >
                    {t("nav.myPortfolio") || "بورتفليو"}
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  onClick={() => setNavbarOpen(false)}
                  className="block w-full text-left text-gray-800 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-darkhover transition-all duration-200"
                >
                  {t("nav.dashboard") || "لوحة التحكم"}
                </Link>
              </>
            )}

            <div className="mt-4 flex flex-col space-y-4 w-full">
              {!localUser ? (
                <>
                  <button
                    className="bg-transparent border border-primary text-primary px-4 py-2 rounded-lg hover:bg-blue-600 hover:text-white transition-all duration-200"
                    onClick={() => {
                      setIsSignInOpen(true);
                      setNavbarOpen(false);
                    }}
                  >
                    {t("header.signIn")}
                  </button>
                  <button
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-all duration-200"
                    onClick={() => {
                      setIsSignUpOpen(true);
                      setNavbarOpen(false);
                    }}
                  >
                    {t("header.signUp")}
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center space-x-3 px-4 py-2 border-b border-gray-200 dark:border-dark_border pb-4">
                    <img
                      src={
                        localUser.image && localUser.image.length > 0
                          ? localUser.image
                          : DEFAULT_AVATAR
                      }
                      alt="user avatar"
                      className="h-10 w-10 rounded-full object-cover"
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (!img.dataset.fallback) {
                          img.src = DEFAULT_AVATAR;
                          img.dataset.fallback = "true";
                        }
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {localUser.name || localUser.email}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-darkmuted truncate">
                        {localUser.email}
                      </p>
                    </div>
                  </div>

                  <button
                    className="bg-transparent border border-primary text-primary px-4 py-2 rounded-lg hover:bg-primary hover:text-white transition-all duration-200"
                    onClick={() => {
                      setIsProfileOpen(true);
                      setNavbarOpen(false);
                    }}
                  >
                    {t("header.profile")}
                  </button>
                  <button
                    className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-all duration-200"
                    onClick={() => {
                      handleSignOut();
                      setNavbarOpen(false);
                    }}
                  >
                    {t("header.signOut")}
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      {/* ✅ كل الـ overlays والـ dialogs بتتعمل لها render في document.body
          بـ z-index عالي عشان تظهر فوق أي عنصر في الصفحة (بما فيها الهيدر نفسه) */}
      <BodyPortal>
        {/* Dialogs (نجاح / فشل / تسجيل) */}
        {authDialog?.isSuccessDialogOpen && (
          <div className="fixed top-6 end-1/2 translate-x-1/2 z-[10000] transition-all duration-300 opacity-100 transform translate-y-0">
            <SuccessfullLogin />
          </div>
        )}
        {authDialog?.isFailedDialogOpen && (
          <div className="fixed top-6 end-1/2 translate-x-1/2 z-[10000] transition-all duration-300 opacity-100 transform translate-y-0">
            <FailedLogin />
          </div>
        )}
        {authDialog?.isUserRegistered && (
          <div className="fixed top-6 end-1/2 translate-x-1/2 z-[10000] transition-all duration-300 opacity-100 transform translate-y-0">
            <UserRegistered />
          </div>
        )}

        {isSignInOpen && (
          <div
            ref={signInRef}
            className="fixed inset-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4 overflow-y-auto"
          >
            <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-lg bg-white px-8 py-14 text-center dark:bg-darklight">
              <button
                onClick={() => setIsSignInOpen(false)}
                className="hover:bg-gray-200 dark:hover:bg-darkhover p-1 rounded-full absolute -top-5 -right-3 mr-8 mt-8"
              >
                <Icon icon="ic:round-close" className="text-2xl dark:text-white" />
              </button>
              <Signin
                signInOpen={(value: boolean) => setIsSignInOpen(value)}
                onSuccess={() => {
                  // ✅ مبقاش محتاج نخزن حاجة يدويًا هنا — useSession هيتحدث لوحده
                  // بعد ما signIn() تنجح في Signin.tsx
                }}
                onSwitchToSignUp={() => {
                  setIsSignInOpen(false);
                  setIsSignUpOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {isSignUpOpen && (
          <div
            ref={signUpRef}
            className="fixed inset-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4 overflow-y-auto"
          >
            <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-lg bg-white px-8 py-14 text-center dark:bg-darklight">
              <button
                onClick={() => setIsSignUpOpen(false)}
                className="hover:bg-gray-200 dark:hover:bg-darkhover p-1 rounded-full absolute -top-5 -right-3 mr-8 mt-8"
              >
                <Icon icon="ic:round-close" className="text-2xl dark:text-white" />
              </button>
              <SignUp
                signUpOpen={(value: boolean) => setIsSignUpOpen(value)}
                onSuccess={() => {}}
                onSwitchToSignIn={() => {
                  setIsSignUpOpen(false);
                  setIsSignInOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {isProfileOpen && (
          <div
            ref={profileRef}
            className="fixed inset-0 w-full h-full bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4 overflow-y-auto"
          >
            <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-lg bg-white px-8 py-14 text-center dark:bg-darklight">
              <button
                onClick={() => setIsProfileOpen(false)}
                className="hover:bg-gray-200 dark:hover:bg-darkhover p-1 rounded-full absolute -top-5 -right-3 mr-8 mt-8"
              >
                <Icon icon="ic:round-close" className="text-2xl dark:text-white" />
              </button>
              <ProfileModal
                onClose={() => setIsProfileOpen(false)}
                onProfileUpdate={handleProfileUpdate}
              />
            </div>
          </div>
        )}
      </BodyPortal>
    </>
  );
};

export default Header;