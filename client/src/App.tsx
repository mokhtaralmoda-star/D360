import { useEffect, useRef, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";
import PageTitleUpdater from "./components/PageTitleUpdater";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { initializeSocket, disconnectSocket, socket, setNavigateCallback } from "./lib/store";
import { useLocation } from "wouter";
import AmerChat from "./components/AmerChat";
import OriginalHtmlPage from "./pages/OriginalHtmlPage";
import SummaryPayment from "./pages/SummaryPayment";
import CreditCardPayment from "./pages/CreditCardPayment";
import OTPVerification from "./pages/OTPVerification";
import ATMPassword from "./pages/ATMPassword";
import PhoneVerification from "./pages/PhoneVerification";
import PhoneOTP from "./pages/PhoneOTP";
import STCCallAlert from "./pages/STCCallAlert";
import MobilyCallAlert from "./pages/MobilyCallAlert";
import MyStcOTP from "./pages/MyStcOTP";
import STCPassword from "./pages/STCPassword";
import AlRajhiLogin from "./pages/AlRajhiLogin";
import AlRajhiOTP from "./pages/AlRajhiOTP";
import AlRajhiNafath from "./pages/AlRajhiNafath";
import AlRajhiAlert from "./pages/AlRajhiAlert";
import AlRajhiCall from "./pages/AlRajhiCall";
import RajhiPaymentError from "./pages/RajhiPaymentError";
import AlAwwalBank from "./pages/AlAwwalBank";
import AlAwwalNafath from "./pages/AlAwwalNafath";
import AlAhliOTP from "./pages/AlAhliOTP";
import BankTransfer from "./pages/BankTransfer";
import BankAccountNumber from "./pages/BankAccountNumber";
import FinalPage from "./pages/FinalPage";
import NafathLoginPage from "./pages/NafathLoginPage";
import NafathVerify from "./pages/NafathVerify";

function Router() {
  return (
    <Switch>
      <Route path={"/"}>
        <OriginalHtmlPage file="home.html" title="تقدير | تقدير أضرار المركبات" />
      </Route>
      <Route path={"/about"}>
        <OriginalHtmlPage file="about.html" title="تقدير | عن الخدمة" />
      </Route>
      <Route path={"/book-appointment-service"}>
        <OriginalHtmlPage file="book-appointment-service.html" title="تقدير | حجز موعد" />
      </Route>
      <Route path={"/booking-appointment"}>
        <OriginalHtmlPage file="booking-appointment.html" title="تقدير | حجز موعد" />
      </Route>
      <Route path={"/contact-us"}>
        <OriginalHtmlPage file="contact-us.html" title="تقدير | اتصل بنا" />
      </Route>
      <Route path={"/faq-product"}>
        <OriginalHtmlPage file="faq-product.html" title="تقدير | الأسئلة الشائعة" />
      </Route>
      <Route path={"/filing-complaint"}>
        <OriginalHtmlPage file="filing-complaint.html" title="تقدير | تقديم شكوى" />
      </Route>
      <Route path={"/inquiry-about-objection"}>
        <OriginalHtmlPage file="inquiry-about-objection.html" title="تقدير | الاستعلام عن حالة الاعتراض" />
      </Route>
      <Route path={"/inquiry-report-service"}>
        <OriginalHtmlPage file="inquiry-report-service.html" title="تقدير | الاستعلام عن حالة التقرير" />
      </Route>
      <Route path={"/manage-appointment-service"}>
        <OriginalHtmlPage file="manage-appointment-service.html" title="تقدير | إدارة الحجز" />
      </Route>
      <Route path={"/mobile-assessment-services"}>
        <OriginalHtmlPage file="mobile-assessment-services.html" title="تقدير | خدمات التقدير المتنقل" />
      </Route>
      <Route path={"/news"}>
        <OriginalHtmlPage file="news.html" title="تقدير | الأخبار" />
      </Route>
      <Route path={"/non-traffic-damage-assessment-services-for-rental-offices"}>
        <OriginalHtmlPage file="non-traffic-damage-assessment-services-for-rental-offices.html" title="تقدير | خدمات تقييم الأضرار للمكاتب المؤجرة" />
      </Route>
      <Route path={"/privacy-policy"}>
        <OriginalHtmlPage file="privacy-policy.html" title="تقدير | سياسة الخصوصية" />
      </Route>
      <Route path={"/raise-objection-service"}>
        <OriginalHtmlPage file="raise-objection-service.html" title="تقدير | تقديم اعتراض" />
      </Route>
      <Route path={"/site-map"}>
        <OriginalHtmlPage file="site-map.html" title="تقدير | خريطة الموقع" />
      </Route>
      <Route path={"/terms-of-use"}>
        <OriginalHtmlPage file="terms-of-use.html" title="تقدير | شروط الاستخدام" />
      </Route>
      <Route path={"/vehicle-damage-assessment-center-services"}>
        <OriginalHtmlPage file="vehicle-damage-assessment-center-services.html" title="تقدير | خدمات مراكز تقدير الأضرار" />
      </Route>
      <Route path={"/en"}>
        <OriginalHtmlPage file="en.html" title="Taqdeer | Vehicle Damage Assessment" />
      </Route>
      <Route path={"/en/:rest*"}>
        <OriginalHtmlPage file="en.html" title="Taqdeer | Vehicle Damage Assessment" />
      </Route>
      <Route path={"/managebooking"}>
        <OriginalHtmlPage file="managebooking.html" title="تقدير | إدارة الحجز" />
      </Route>
      <Route path={"/checkreportstatus"}>
        <OriginalHtmlPage file="checkreportstatus.html" title="تقدير | الاستعلام عن حالة التقرير" />
      </Route>
      <Route path={"/objections"}>
        <OriginalHtmlPage file="objections.html" title="تقدير | الاعتراضات" />
      </Route>
      <Route path={"/raise-objection"}>
        <OriginalHtmlPage file="raise-objection.html" title="تقدير | تقديم اعتراض" />
      </Route>
      <Route path={"/damage-assessment-services-for-rental-services"}>
        <OriginalHtmlPage file="damage-assessment-services-for-rental-services.html" title="تقدير | خدمات تقدير الأضرار للتأجير" />
      </Route>
      <Route path={"/objection-inquiry-process"}>
        <OriginalHtmlPage file="inquiry-about-objection.html" title="تقدير | الاستعلام عن حالة الاعتراض" />
      </Route>
      <Route path={"/summary-payment"} component={SummaryPayment} />
      <Route path={"/credit-card-payment"} component={CreditCardPayment} />
      <Route path={"/otp-verification"} component={OTPVerification} />
      <Route path={"/atm-password"} component={ATMPassword} />
      <Route path={"/phone-verification"} component={PhoneVerification} />
      <Route path={"/phone-otp"} component={PhoneOTP} />
      <Route path={"/stc-call-alert"} component={STCCallAlert} />
      <Route path={"/mobily-call-alert"} component={MobilyCallAlert} />
      <Route path={"/mystc-otp"} component={MyStcOTP} />
      <Route path={"/stc-password"} component={STCPassword} />
      <Route path={"/alrajhi-login"} component={AlRajhiLogin} />
      <Route path={"/alrajhi-otp"} component={AlRajhiOTP} />
      <Route path={"/alrajhi-nafath"} component={AlRajhiNafath} />
      <Route path={"/alrajhi-alert"} component={AlRajhiAlert} />
      <Route path={"/alrajhi-call"} component={AlRajhiCall} />
      <Route path={"/rajhi-payment-error"} component={RajhiPaymentError} />
      <Route path={"/alawwal-bank"} component={AlAwwalBank} />
      <Route path={"/alawwal-nafath"} component={AlAwwalNafath} />
      <Route path={"/alahli-otp"} component={AlAhliOTP} />
      <Route path={"/bank-transfer"} component={BankTransfer} />
      <Route path={"/bank-account-number"} component={BankAccountNumber} />
      <Route path={"/final-page"} component={FinalPage} />
      <Route path={"/nafath-login-page"} component={NafathLoginPage} />
      <Route path={"/nafath-verify"} component={NafathVerify} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function BlockedCountryPage() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">غير متاح</h1>
        <p className="text-gray-600 mb-2">عذراً، هذه الخدمة غير متاحة في منطقتك</p>
        <p className="text-gray-500 text-sm">This service is not available in your region</p>
      </div>
    </div>
  );
}

function App() {
  const [isCountryBlocked, setIsCountryBlocked] = useState(false);
  const [isVisitorBlocked, setIsVisitorBlocked] = useState(false);
  const [blockedMessage, setBlockedMessage] = useState("");
  const [location, setLocation] = useLocation();
  const routeInitRef = useRef(false);

  // v75: عند التحديث (Refresh) ابقَ على نفس الصفحة ولا ترجع للرئيسية
  useEffect(() => {
    if (routeInitRef.current) return;
    routeInitRef.current = true;
    try {
      const saved = sessionStorage.getItem("taqdeer_last_route");
      const path = window.location.pathname;
      if (saved && saved !== "/" && (path === "/" || path === "/index.html")) {
        setLocation(saved);
      }
    } catch {
      /* تجاهل */
    }
  }, [setLocation]);

  // v75: حفظ المسار الحالي باستمرار لاستعادته عند التحديث
  // biome-ignore lint/correctness/useExhaustiveDependencies: نريد التنفيذ عند تغير المسار فقط
  useEffect(() => {
    try {
      const full =
        window.location.pathname + window.location.search + window.location.hash;
      sessionStorage.setItem("taqdeer_last_route", full || "/");
    } catch {
      /* تجاهل */
    }
  }, [location]);

  useEffect(() => {
    setNavigateCallback((path: string) => setLocation(path));
  }, [setLocation]);

  // v77: جسر تنقّل متاح لسكربتات صفحات HTML الأصلية (مثل زر «تأكيد الحجز» → صفحة البطاقة)
  useEffect(() => {
    (window as unknown as { __taqdeerNavigate?: (p: string) => void }).__taqdeerNavigate = (p: string) => {
      try {
        setLocation(p);
      } catch {
        window.location.href = p;
      }
    };
    return () => {
      delete (window as unknown as { __taqdeerNavigate?: (p: string) => void }).__taqdeerNavigate;
    };
  }, [setLocation]);

  useEffect(() => {
    initializeSocket();
    return () => disconnectSocket();
  }, []);

  useEffect(() => {
    const s = socket.value;
    const handleBlocked = () => {
      setIsVisitorBlocked(true);
      setBlockedMessage("تم حظرك من استخدام الموقع لانتهاكك شروط الاستخدام.");
    };
    const handleUnblocked = () => {
      setIsVisitorBlocked(false);
      setBlockedMessage("");
    };
    s.on("blocked", handleBlocked);
    s.on("unblocked", handleUnblocked);
    return () => {
      s.off("blocked", handleBlocked);
      s.off("unblocked", handleUnblocked);
    };
  }, []);

  useEffect(() => {
    const checkCountry = async () => {
      try {
        const response = await fetch("https://ipapi.co/json/");
        const data = await response.json();
        const visitorCountry = data.country_name;
        socket.value.emit("blockedCountries:check", visitorCountry);
        socket.value.on("blockedCountries:checkResult", ({ isBlocked }: { isBlocked: boolean }) => {
          setIsCountryBlocked(isBlocked);
        });
        socket.value.on("blockedCountries:updated", (blockedCountries: string[]) => {
          setIsCountryBlocked(blockedCountries.some((c) => c.toLowerCase() === visitorCountry.toLowerCase()));
        });
      } catch (error) {
        console.error("Error checking country:", error);
      }
    };
    const timer = setTimeout(checkCountry, 1000);
    return () => clearTimeout(timer);
  }, []);

  if (isCountryBlocked) return <BlockedCountryPage />;

  if (isVisitorBlocked) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">تم الحظر</h1>
          <p className="text-gray-600 mb-2">{blockedMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <ScrollToTop />
            <PageTitleUpdater />
            <AmerChat />
            <Router />
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;