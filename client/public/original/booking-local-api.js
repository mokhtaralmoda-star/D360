/**
 * Taqdeer — طبقة البيانات المحلية المستقلة
 * تعترض طلبات /umbraco/surface/* الخاصة بنموذج الحجز وترد عليها
 * من البيانات الرسمية المنسوخة (booking-data.js) دون الحاجة إلى السيرفر الحكومي.
 */
(function () {
  "use strict";

  if (window.__bookingLocalApiInstalled) return;
  window.__bookingLocalApiInstalled = true;

  var DATA_SRC = "/original/booking-data.js";

  function makeJson(obj, status) {
    return new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  function emptyList(message) {
    return { isSuccess: true, message: message || "", data: [], status: 0 };
  }

  function normalizeDate(d) {
    if (!d) return "";
    var parts = String(d).split("/");
    if (parts.length !== 3) return String(d);
    var dd = parts[0].length === 1 ? "0" + parts[0] : parts[0];
    var mm = parts[1].length === 1 ? "0" + parts[1] : parts[1];
    return dd + "/" + mm + "/" + parts[2];
  }

  // تحميل بيانات الحجز الرسمية مرة واحدة فقط
  var dataReady = new Promise(function (resolve) {
    if (window.originalBookingLookups) return resolve();
    var s = document.createElement("script");
    s.src = DATA_SRC;
    s.onload = function () { resolve(); };
    s.onerror = function () { resolve(); };
    document.head.appendChild(s);
  });

  var origFetch = window.fetch.bind(window);

  window.fetch = function (input, init) {
    var raw = typeof input === "string" ? input : (input && input.url) || "";
    var path = raw;
    var query = "";
    try {
      var u = new URL(raw, window.location.origin);
      path = u.pathname;
      query = u.search;
    } catch (e) {
      /* ابقَ على النص الخام */
    }

    // فقط نقاط الحجز الحكومية
    if (path.indexOf("/umbraco/surface/") === -1) {
      return origFetch(input, init);
    }

    return dataReady.then(function () {
      var L = window.originalBookingLookups;
      if (!L) return origFetch(input, init);

      var qp = new URLSearchParams(query);

      // أحرف لوحات السيارات
      if (path.indexOf("getsoudiplatecharacter") !== -1) {
        return makeJson(L.plateCharacters || emptyList());
      }

      // أنواع المراكز (سيارة/دراجة/حافلة/شاحنة)
      if (path.indexOf("GetCenterTypes") !== -1) {
        return makeJson(L.types || emptyList());
      }

      // المناطق
      if (path.indexOf("GetRegion") !== -1) {
        return makeJson(L.regions || emptyList());
      }

      // المدن حسب المنطقة
      if (path.indexOf("GetCityList") !== -1) {
        var rid = qp.get("regionid");
        var city = (L.citiesByRegion && L.citiesByRegion[rid]) || emptyList("City list retrieved successfully.");
        return makeJson(city);
      }

      // المراكز حسب المدينة والنوع
      if (path.indexOf("GetCenterList") !== -1) {
        var key = qp.get("cityId") + ":" + qp.get("typeId");
        var centers = (L.centersByCityAndType && L.centersByCityAndType[key]) || emptyList("Success");
        return makeJson(centers);
      }

      // فترات المواعيد (POST)
      if (path.indexOf("getslots") !== -1) {
        var body = {};
        try { body = JSON.parse((init && init.body) || "{}"); } catch (e) {}
        var branchId = String(body.BranchId);
        var date = normalizeDate(body.Date);
        var byCenter = L.slotsByCenterAndDate && L.slotsByCenterAndDate[branchId];
        var slots = null;
        if (byCenter) {
          slots = byCenter[date] || null;
          if (!slots) {
            // إزاحة ديناميكية: البيانات الرسمية محفوظة لتواريخ ماضية (11/2026)،
            // لذلك نربط تاريخ اليوم بأول تاريخ متاح في البيانات، وهكذا للأيام التالية.
            // نبني القائمة من المفاتيح الصالحة فقط (data مصفوفة غير فارغة).
            var sortedDates = Object.keys(byCenter)
              .filter(function (d) {
                var v = byCenter[d];
                return v && typeof v === "object" && Array.isArray(v.data) && v.data.length > 0;
              })
              .sort(function (a, b) {
                var pa = a.split("/");
                var pb = b.split("/");
                return (
                  new Date(Number(pa[2]), Number(pa[1]) - 1, Number(pa[0])) -
                  new Date(Number(pb[2]), Number(pb[1]) - 1, Number(pb[0]))
                );
              });
            var rp = date.split("/");
            var reqDate = new Date(Number(rp[2]), Number(rp[1]) - 1, Number(rp[0]));
            var today = new Date();
            today.setHours(0, 0, 0, 0);
            var offset = Math.round((reqDate - today) / 86400000);
            if (sortedDates.length) {
              // تاريخ سابق (offset سالب) أو اليوم → أول تاريخ صالح متاح.
              // مستقبلي → الإزاحة مع تدوير لآخر تاريخ عند نفاد القائمة.
              var idx = offset <= 0 ? 0 : offset < sortedDates.length ? offset : sortedDates.length - 1;
              slots = byCenter[sortedDates[idx]];
            }
          }
        }
        if (!slots) {
          slots = { isSuccess: true, message: "No slots available", data: [], status: 0 };
        }
        // إخفاء الفترات التي مضى وقتها إذا كان التاريخ المطلوب هو اليوم
        if (Array.isArray(slots.data) && slots.data.length) {
          var dp = date.split("/");
          var slotDay = new Date(Number(dp[2]), Number(dp[1]) - 1, Number(dp[0]));
          var todayMid = new Date();
          todayMid.setHours(0, 0, 0, 0);
          if (slotDay.getTime() === todayMid.getTime()) {
            var nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
            var filtered = slots.data.map(function (s) {
              var start = String(s.slotTime || "").split(" - ")[0].split(".")[0];
              var hm = start.split(":");
              var mins = Number(hm[0]) * 60 + Number(hm[1]);
              var copy = {};
              for (var k in s) {
                if (Object.prototype.hasOwnProperty.call(s, k)) copy[k] = s[k];
              }
              if (!isNaN(mins) && mins <= nowMinutes) copy.isAvailableSlot = false;
              return copy;
            });
            slots = {
              isSuccess: slots.isSuccess,
              message: slots.message,
              status: slots.status,
              data: filtered,
            };
          }
        }
        return makeJson(slots);
      }

      // توليد OTP (محاكاة نجاح محلية)
      if (path.indexOf("GenerateAppointmentOTP") !== -1) {
        return makeJson({ isSuccess: true, message: "", data: null, status: 0 });
      }

      // حفظ الحجز (محاكاة نجاح محلية)
      if (path.indexOf("SaveAppointmentDetails") !== -1) {
        return makeJson({
          isSuccess: true,
          message: "تم حفظ الموعد بنجاح.",
          data: { referenceNumber: "" },
          status: 0,
        });
      }

      // تقييم الصفحة / إحصاءات التعليقات (تُعرض في تذييل الصفحة)
      if (path.toLowerCase().indexOf("gettwapagefeedbackrating") !== -1) {
        return makeJson({
          isSuccess: true,
          message: "",
          data: {
            averageRating: 3.9,
            ratingsCount: 1544,
            usefulCountPercentage: 0,
            feedbackCount: 0,
          },
          status: 0,
        });
      }

      // أي نقطة أخرى → أرسلها للخادم الأصلي كالمعتاد
      return origFetch(input, init);
    });
  };
})();