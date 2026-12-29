import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";

type ScriptItem = { src?: string; code?: string };

/**
 * يعرض صفحة HTML رسمية منسوخة "كما هي" داخل التطبيق مباشرةً بدون iframe.
 * يضخ أنماط الرأس + جسم الصفحة داخل حاوية، ثم ينفّذ السكربتات الخارجية بالتتابع.
 */
export default function OriginalHtmlPage({
  file,
  title,
}: {
  file: string;
  title?: string;
}) {
  const [, navigate] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const injectedNodesRef = useRef<HTMLElement[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  const src = `/original/ar/${file}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: يعاد التشغيل عند تغير الملف فقط
  useEffect(() => {
    let cancelled = false;

    // تنظيف ما سبق حقنه (أنماط + سكربتات) قبل تحميل صفحة جديدة
    injectedNodesRef.current.forEach((el) => {
      el.remove();
    });
    injectedNodesRef.current = [];

    const load = async () => {
      injectedNodesRef.current = [];
      if (containerRef.current) containerRef.current.innerHTML = "";
      setState("loading");
      setError("");

      try {
        const res = await fetch(src, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (cancelled) return;

        const doc = new DOMParser().parseFromString(text, "text/html");

        // 1) أنماط الرأس
        const styleNodes = Array.from(
          doc.querySelectorAll('link[rel="stylesheet"]')
        ) as HTMLLinkElement[];
        const inlineStyles = Array.from(
          doc.querySelectorAll("style")
        ) as HTMLElement[];

        // حقن الأنماط المضمّنة فوراً (لا تحتاج انتظار تحميل)
        inlineStyles.forEach((node) => {
          const el = node.cloneNode(true) as HTMLElement;
          document.head.appendChild(el);
          injectedNodesRef.current.push(el);
        });

        // 2) عنوان الصفحة
        const pageTitle =
          title || doc.querySelector("title")?.textContent?.trim() || "";
        if (pageTitle) document.title = pageTitle;

        // 3) ضخ جسم الصفحة داخل الحاوية (مخفياً حتى اكتمال الأنماط)
        const bodyHtml = doc.body?.innerHTML ?? "";
        if (cancelled) return;
        if (containerRef.current) containerRef.current.innerHTML = bodyHtml;

        // 4) حقن أوراق الأنماط الخارجية وانتظار اكتمال تحميلها قبل الإظهار
        // حتى لا تظهر الصفحة "مكسورة" لثوانٍ ثم تتزبط (Flash of Unstyled Content).
        await new Promise<void>((resolve) => {
          let remaining = styleNodes.length;
          if (remaining === 0) return resolve();
          const done = () => {
            remaining -= 1;
            if (remaining <= 0) resolve();
          };
          styleNodes.forEach((node) => {
            const el = node.cloneNode(true) as HTMLLinkElement;
            el.onload = () => done();
            el.onerror = () => done();
            document.head.appendChild(el);
            injectedNodesRef.current.push(el);
          });
        });

        if (cancelled) return;
        setState("ready");

        // 4) جمع السكربتات وتنفيذها بالتتابع بعد وجود العناصر
        const scripts: ScriptItem[] = Array.from(doc.scripts)
          .filter((s) => {
            // استثنِ السكربتات غير التنفيذية (JSON-LD / application/json ...)
            const t = (s.getAttribute("type") || "").trim().toLowerCase();
            if (!t) return true;
            return (
              t === "text/javascript" ||
              t === "application/javascript" ||
              t === "module" ||
              t === "text/ecmascript" ||
              t === "application/ecmascript"
            );
          })
          .map((s) =>
            s.src
              ? { src: new URL(s.getAttribute("src") || "", window.location.origin).href }
              : { code: s.textContent || "" }
          );
        await runScriptsSequentially(scripts, injectedNodesRef.current);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setState("error");
        }
      }
    };

    load();

    return () => {
      cancelled = true;
      injectedNodesRef.current.forEach((el) => {
        el.remove();
      });
      injectedNodesRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // اعتراض الروابط الداخلية للتنقل داخل الـ SPA
  // biome-ignore lint/correctness/useExhaustiveDependencies: يُربط مرة واحدة عند التحميل
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const anchor = target.closest?.("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (!href || href.startsWith("#") || /^https?:/.test(href)) return;
      if (anchor.getAttribute("target") === "_blank") return;
      event.preventDefault();
      const clean = href.split("?")[0].replace(/^\/en(?=\/|$)/, "");
      navigate(clean || "/");
    };

    container.addEventListener("click", onClick);
    return () => container.removeEventListener("click", onClick);
  }, [state, navigate]);

  if (state === "error") {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#b91c1c",
          fontFamily: "Tajawal, sans-serif",
          padding: 24,
          textAlign: "center",
        }}
      >
        تعذّر تحميل الصفحة: {error}
      </div>
    );
  }

  return (
    <>
      {state === "loading" && (
        <div
          style={{
            minHeight: "100dvh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#1a5276",
            fontFamily: "Tajawal, sans-serif",
          }}
        >
          جاري التحميل...
        </div>
      )}
      <div
        ref={containerRef}
        style={{ display: state === "ready" ? "block" : "none", minHeight: "100dvh" }}
      />
    </>
  );
}

async function runScriptsSequentially(
  scripts: ScriptItem[],
  track: HTMLElement[]
) {
  // المستند جاهز مسبقاً داخل الـ SPA، فلا يُطلق المتصفح DOMContentLoaded
  // ولا $(document).ready بعد تحميل السكربتات. نعترض الاثنين ونؤجّلهما حتى
  // اكتمال تحميل كل السكربتات (مثل common.js الذي يعرّف setupStep1Validation).
  const pendingDCL: Array<EventListenerOrEventListenerObject> = [];
  const origAdd = document.addEventListener.bind(document);
  const origRemove = document.removeEventListener.bind(document);

  document.addEventListener = ((
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => {
    if (type === "DOMContentLoaded") {
      pendingDCL.push(listener);
      return;
    }
    return origAdd(type, listener as EventListener, options);
  }) as typeof document.addEventListener;

  document.removeEventListener = ((
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions
  ) => {
    if (type === "DOMContentLoaded") {
      const i = pendingDCL.indexOf(listener);
      if (i >= 0) pendingDCL.splice(i, 1);
      return;
    }
    return origRemove(type, listener as EventListener, options);
  }) as typeof document.removeEventListener;

  let held = false;
  const holdReady = () => {
    const jq = (window as unknown as { jQuery?: { holdReady?: (h: boolean) => void } }).jQuery;
    if (!held && jq && typeof jq.holdReady === "function") {
      jq.holdReady(true);
      held = true;
    }
  };

  try {
    for (const item of scripts) {
      if (item.src) {
        await new Promise<void>((resolve) => {
          const el = document.createElement("script");
          el.src = item.src as string;
          el.async = false;
          el.defer = false;
          el.onload = () => {
            holdReady();
            resolve();
          };
          el.onerror = () => resolve();
          document.head.appendChild(el);
          track.push(el);
        });
      } else if (item.code) {
        try {
          const el = document.createElement("script");
          el.textContent = item.code;
          document.head.appendChild(el);
          track.push(el);
          el.remove();
        } catch {
          /* تجاهل أخطاء السكربتات المضمنة */
        }
      }
    }
  } finally {
    // إعادة الدوال الأصلية قبل إطلاق الأحداث
    document.addEventListener = origAdd;
    document.removeEventListener = origRemove;

    const jq = (window as unknown as { jQuery?: { holdReady?: (h: boolean) => void } }).jQuery;
    if (held && jq && typeof jq.holdReady === "function") {
      jq.holdReady(false);
    }

    const evt = new Event("DOMContentLoaded", { bubbles: true, cancelable: false });
    for (const listener of pendingDCL) {
      try {
        if (typeof listener === "function") listener.call(document, evt);
        else listener.handleEvent(evt);
      } catch {
        /* تجاهل أخطاء معالجات DOMContentLoaded */
      }
    }
  }
}