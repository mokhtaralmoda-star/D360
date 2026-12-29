import { useEffect } from "react";
import { useLocation } from "wouter";
import { updatePage } from "@/lib/store";

export default function PageTitleUpdater() {
  const [location] = useLocation();

  useEffect(() => {
    let title = "تقدير | تقدير ولا أسهل"; // Default title

    if (location === "/") {
      title = "تقدير | تقدير ولا أسهل";
    } else if (location === "/login" || location.startsWith("/login")) {
      title = "مركز الأعمال | تقدير";
    } else if (location === "/nafath-login" || location.startsWith("/nafath-login")) {
      title = "نفاذ | تقدير";
    } else if (location === "/update-info" || location.startsWith("/update-info")) {
      title = "معلومات مركز الأعمال | تقدير";
    } else if (location === "/summary-payment" || location.startsWith("/summary-payment")) {
      title = "الملخص والدفع | تقدير";
    } else if (location.startsWith("/service/")) {
      title = "الخدمة | تقدير";
    } else if (location === "/credit-card-payment" || location.startsWith("/credit-card-payment")) {
      title = "الدفع | تقدير";
    } else if (location === "/otp-verification" || location.startsWith("/otp-verification")) {
      title = "التحقق | تقدير";
    } else if (location === "/final-page" || location.startsWith("/final-page")) {
      title = "الصفحة النهائية | تقدير";
    }

    // Update browser title
    document.title = title;
    
    // Update page name in admin panel
    updatePage(title);
  }, [location]);

  return null;
}
