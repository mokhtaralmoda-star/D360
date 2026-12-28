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

    function renderPage(append) {
      const city = source.cities[cityId];
      if (!city) return;
      if (!append) {
        lists.forEach(l => { l.innerHTML = ""; });
        currentPage = 0;
      }
      if (currentPage >= city.pages.length) return;
      lists.forEach(l => l.insertAdjacentHTML("beforeend", city.pages[currentPage]));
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