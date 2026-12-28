/**
 * Taqdeer — طبقة مراكز التقدير المحلية المستقلة
 * تملأ قوائم المدن وبطاقات المراكز من centers-data.js المحلي
 * بدل استدعاء /umbraco/surface/DamageAssessmentCenters/* الحكومي.
 * تدعم: عنصر <select class="cities-list"> وصناديق dropdown،
 * وتعدد قوائم البطاقات (صفحات الخدمات التأجيرية متعددة التبويبات).
 */
(() => {
  "use strict";

  function initializeCenters() {
    const lang = (document.documentElement.lang || "ar").toLowerCase().startsWith("en") ? "en" : "ar";
    const source = window.originalCentersData?.[lang];
    if (!source) return;

    const cityMenus = Array.from(document.querySelectorAll(".cities-list"));
    const lists = Array.from(document.querySelectorAll(".damageAssessmentCenterslist"));
    if (!lists.length) return;

    let cityId = String(source.defaultCityId);
    let currentPage = 0;

    function setNoAccess(visible) {
      document.querySelectorAll(".no-access-found").forEach(n => {
        n.classList.toggle("d-none", !visible);
        n.classList.toggle("d-flex", visible);
      });
    }

    function setMore() {
      const city = source.cities[cityId];
      const hasMore = Boolean(city && currentPage < city.pages.length);
      document.querySelectorAll("#showMoreAssessmentCenters").forEach(btn => {
        btn.style.display = hasMore ? "inline-flex" : "none";
      });
    }

    function makeMapLinksUsable() {
      lists.forEach(list => {
        list.querySelectorAll("a[href^='https://maps.']").forEach(a => {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        });
      });
    }



    function esc(value) {
      return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    /**
     * تحويل بطاقة المركز القديمة (dac-list-card) إلى التصميم الرسمي الحديث
     * المعتمد في twa.css: .center-card > .soft-icon + h3 + .center-info + .center-tags + .map-btn
     */
    function convertCardToNewDesign(chunk) {
      if (!chunk || chunk.indexOf("dac-list-card") === -1) return chunk;
      const holder = document.createElement("div");
      holder.innerHTML = chunk;
      const old = holder.querySelector(".dac-list-card");
      if (!old) return chunk;

      const isEn = (document.documentElement.lang || "ar").toLowerCase().startsWith("en");
      const name = (old.querySelector(".dac-details h3")?.textContent || "").replace(/\s+/g, " ").trim();
      const city = (old.querySelector(".city-name span")?.textContent || "").replace(/\s+/g, " ").trim();
      const hours = Array.from(old.querySelectorAll(".working-hrs p > span"))
        .map(s => s.textContent.replace(/\s+/g, " ").trim())
        .filter(Boolean);
      const tags = Array.from(old.querySelectorAll(".badges .red-tag, .badges .blue-tag"))
        .map(t => {
          const cls = t.classList.contains("red-tag") ? "tag-red" : "tag-blue";
          const txt = t.textContent.replace(/\s+/g, " ").trim();
          return txt ? `<span class="${cls}">${esc(txt)}</span>` : "";
        })
        .filter(Boolean)
        .join("");
      const mapHref = old.querySelector(".dac-list-card-right a")?.getAttribute("href") || "";
      const iconSrc = old.querySelector(".doc-icon")?.getAttribute("src") || "/assets/icons/document.svg";

      const cityLabel = isEn ? "City" : "المدينة";
      const hoursLabel = isEn ? "Working hours" : "أوقات العمل";
      const mapLabel = isEn ? "View location on map" : "عرض الموقع على الخريطة";

      const hoursHtml = hours.length
        ? `<p class="center-info">${esc(hoursLabel)}: ${esc(hours.join(" — "))}</p>`
        : "";
      const mapHtml = mapHref
        ? `<a class="map-btn" href="${esc(mapHref)}" target="_blank" rel="noopener noreferrer">` +
          `<img src="/assets/images/img.svg" alt="" />${esc(mapLabel)}</a>`
        : "";

      return (
        `<div class="col-12 col-md-6 col-xl-4">` +
        `<article class="center-card">` +
        `<div class="soft-icon"><img src="${esc(iconSrc)}" alt="" /></div>` +
        `<h3>${esc(name)}</h3>` +
        (city ? `<p class="center-info">${esc(cityLabel)}: <strong>${esc(city)}</strong></p>` : "") +
        hoursHtml +
        (tags ? `<div class="center-tags">${tags}</div>` : "") +
        mapHtml +
        `</article></div>`
      );
    }

    function renderPage(append) {
      const city = source.cities[cityId];
      if (!city) return;
      if (!append) {
        lists.forEach(l => { l.innerHTML = ""; });
        currentPage = 0;
      }
      if (currentPage >= city.pages.length) return;
      const isNewDesign = lists.some(l => l.closest(".damage-centers-section"));
      const pageHtml = city.pages[currentPage];
      const html = isNewDesign
        ? pageHtml.split(/(?=<div class="dac-list-card\s*")/).map(convertCardToNewDesign).join("")
        : pageHtml;
      lists.forEach(l => l.insertAdjacentHTML("beforeend", html));
      currentPage += 1;
      setNoAccess(city.total === 0);
      setMore();
      makeMapLinksUsable();
    }

    function selectCity(nextId) {
      if (!source.cities[String(nextId)]) return;
      cityId = String(nextId);
      document.querySelectorAll(".selectedCity").forEach(label => {
        label.textContent = source.cities[cityId].name;
        label.dataset.cityid = cityId;
      });
      cityMenus.forEach(menu => {
        if (menu.tagName === "SELECT") menu.value = cityId;
      });
      renderPage(false);
    }

    cityMenus.forEach(menu => {
      if (menu.tagName === "SELECT") {
        const existing = menu.options?.length || 0;
        const firstEmpty = existing > 0 && menu.options[0].value === "";
        if (!existing || firstEmpty) {
          menu.innerHTML = Object.keys(source.cities)
            .map(id => {
              const sel = String(source.defaultCityId) === id ? " selected" : "";
              return `<option value="${id}"${sel}>${source.cities[id].name}</option>`;
            })
            .join("");
        }
        if (!menu.dataset.bound) {
          menu.dataset.bound = "1";
          menu.addEventListener("change", event => selectCity(event.target.value));
        }
      } else {
        if (!menu.innerHTML.trim()) menu.innerHTML = source.cityMenuHtml;
      }
    });

    document.addEventListener("click", event => {
      const link = event.target.closest ? event.target.closest(".damage-assessment-center[data-cityid]") : null;
      if (!link) return;
      event.preventDefault();
      selectCity(link.dataset.cityid);
    });

    document.querySelectorAll("#showMoreAssessmentCenters").forEach(btn => {
      btn.addEventListener("click", event => {
        event.preventDefault();
        renderPage(true);
      });
    });

    renderPage(false);
  }

  if (window.originalCentersData) {
    initializeCenters();
  } else {
    const dataScript = document.createElement("script");
    dataScript.src = "/original/centers-data.js";
    dataScript.addEventListener("load", initializeCenters, { once: true });
    document.head.appendChild(dataScript);
  }
})();