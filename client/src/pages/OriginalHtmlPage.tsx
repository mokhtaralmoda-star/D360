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

  useEffect(() => {
    let cancelled = false;

    // تنظيف ما سبق حقنه (أنماط + سكربتات) قبل تحميل صفحة جديدة
    injectedNodesRef.current.forEach((el) => el.remove());
    injectedNodesRef.current = [];
    if (containerRef.current) containerRef.current.innerHTML = "";
    setState("loading");
    setError("");

    (async () => {
      try {
        const res = await fetch(src, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (cancelled) return;

        const doc = new DOMParser().parseFromString(text, "text/html");

        // 1) أنماط الرأس
        const styles = Array.from(
          doc.querySelectorAll('link[rel="stylesheet"], style')
        ) as HTMLElement[];
        styles.forEach((node) => {
          const el = node.cloneNode(true) as HTMLElement;
          document.head.appendChild(el);
          injectedNodesRef.current.push(el);
        });

        // 2) عنوان الصفحة
        const pageTitle =
          title || doc.querySelector("title")?.textContent?.trim() || "";
        if (pageTitle) document.title = pageTitle;

        // 3) ضخ جسم الصفحة داخل الحاوية
        const bodyHtml = doc.body?.innerHTML ?? "";
        if (cancelled) return;
        if (containerRef.current) containerRef.current.innerHTML = bodyHtml;
        setState("ready");

        // 4) جمع السكربتات وتنفيذها بالتتابع بعد وجود العناصر
        const scripts: ScriptItem[] = Array.from(doc.scripts).map((s) =>
          s.src ? { src: new URL(s.getAttribute("src") || "", window.location.origin).href } : { code: s.textContent || "" }
        );
        await runScriptsSequentially(scripts, injectedNodesRef.current);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setState("error");
        }
      }
    })();

    return () => {
      cancelled = true;
      injectedNodesRef.current.forEach((el) => el.remove());
      injectedNodesRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // اعتراض الروابط الداخلية للتنقل داخل الـ SPA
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
  for (const item of scripts) {
    if (item.src) {
      await new Promise<void>((resolve) => {
        const el = document.createElement("script");
        el.src = item.src;
        el.async = false;
        el.defer = false;
        el.onload = () => resolve();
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
}