var currentUrl;
var activeLoaderRequests = 0;

/**
 * Turnstile Token Cache Manager
 * Provides centralized token caching with 5-minute TTL and performance tracking
 */
window.TurnstileTokenCache = (function() {
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
    let cachedToken = null;
    let cacheTimestamp = null;
    let generationTime = 0;

    const cache = {
        /**
         * Check if cached token is still valid
         * @returns {boolean} True if token exists and hasn't expired
         */
        isValid: function() {
            if (!cachedToken || !cacheTimestamp) {
                return false;
            }
            const age = Date.now() - cacheTimestamp;
            const isValid = age < CACHE_TTL;

            if (!isValid) {
                //console.log('[TokenCache] Cache expired after', Math.round(age / 1000), 'seconds');
                this.clear();
            }

            return isValid;
        },

        /**
         * Get cached token if valid, null otherwise
         * @returns {string|null} Cached token or null
         */
        get: function() {
            if (this.isValid()) {
                const age = Date.now() - cacheTimestamp;
                //console.log('[TokenCache] Cache HIT! Reusing token (age: ' + Math.round(age / 1000) + 's, saved ~' + generationTime + 'ms)');
                return cachedToken;
            }
            return null;
        },

        /**
         * Store token with current timestamp
         * @param {string} token - The Turnstile token to cache
         * @param {number} genTime - Time taken to generate token (for logging)
         */
        set: function(token, genTime) {
            if (!token) return;

            cachedToken = token;
            cacheTimestamp = Date.now();
            generationTime = genTime || 0;

            //console.log('[TokenCache] Token cached. Generation time:', generationTime + 'ms');
        },

        /**
         * Clear the cache
         */
        clear: function() {
            cachedToken = null;
            cacheTimestamp = null;
            generationTime = 0;
        },

        /**
         * Get cache age in milliseconds
         * @returns {number} Age of cached token, or -1 if not cached
         */
        getAge: function() {
            if (!cacheTimestamp) return -1;
            return Date.now() - cacheTimestamp;
        }
    };

    return cache;
})();

document.addEventListener("DOMContentLoaded", function () {

    const lockoutDuration = 10 * 60 * 1000; // 10 minutes
    // Digits only
    document.querySelectorAll(".digitonly").forEach(function (input) {
        input.addEventListener("input", function () {
            this.value = this.value.replace(/[^0-9]/g, '');
        });
    });

    // Letters only
    document.querySelectorAll(".letteronly").forEach(function (input) {
        input.addEventListener("input", function () {
            this.value = this.value.replace(/[^a-zA-Z]/g, '');
        });
    });

    currentUrl = window.location.href;
    const desktopBreakpoint = 992;

    const navDropdowns = document.querySelectorAll(
        '.site-header .navbar-collapse .nav-item.dropdown'
    );

    navDropdowns.forEach(function (navItem) {

        const toggle = navItem.querySelector('[data-bs-toggle="dropdown"]');

        if (!toggle) return;

        // Guard: ensure bootstrap is available
        if (typeof bootstrap === 'undefined' || !bootstrap.Dropdown) {
            //console.warn("Bootstrap Dropdown not available");
            return;
        }

        // const dropdown = bootstrap.Dropdown.getOrCreateInstance(toggle);

        // navItem.addEventListener('mouseenter', function () {

        //     if (window.innerWidth < desktopBreakpoint) return;

        //     dropdown.show();
        // });

        // navItem.addEventListener('mouseleave', function () {

        //     if (window.innerWidth < desktopBreakpoint) return;

        //     dropdown.hide();
        // });

    });

    currentUrl = currentUrl.replace(/\/(en|ar)/g, '').trim();
    currentUrl = currentUrl.endsWith('/') ? currentUrl.slice(0, -1) : currentUrl;
    if (performance.navigation.type === performance.navigation.TYPE_RELOAD) {
        const activeStep = sessionStorage.getItem("activeStep");
        if (parseInt(activeStep) == 1) {
            clearSessionStorage(currentUrl);
        }
    }
    const navItems = document.querySelectorAll('.dropdown-menu .dropdown-item');

    navItems.forEach(function (li) {
        li.addEventListener('click', function () {
            // Clear session storage
            clearSessionStorage(currentUrl);
        });
    });

    // Active menu state management
    function setActiveMenu() {
        // Get current path and normalize it
        const currentPath = window.location.pathname.toLowerCase().replace(/\/$/, '');

        // Remove all active classes from desktop navigation
        document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // Remove all active classes from mobile navigation
        document.querySelectorAll('.overlay-nav .overlay-link, .overlay-nav .overlay-item').forEach(link => {
            link.classList.remove('active');
        });

        // Also remove active from submenu items
        document.querySelectorAll('.dropdown-item, .overlay-submenu a').forEach(item => {
            item.classList.remove('active');
        });

        // Helper function to normalize URLs for comparison
        function normalizeUrl(url) {
            if (!url) return '';
            return url.toLowerCase().replace(/\/(en|ar)\//gi, '/').replace(/\/$/, '');
        }

        // Helper function to check if current path belongs to a menu URL
        function isPathUnderMenu(currentPath, menuPath) {
            const normalizedCurrent = normalizeUrl(currentPath);
            const normalizedMenu = normalizeUrl(menuPath);

            // Exact match
            if (normalizedCurrent === normalizedMenu) {
                return true;
            }

            // Check if current path starts with menu path (child page)
            if (normalizedCurrent.startsWith(normalizedMenu + '/')) {
                return true;
            }

            return false;
        }

        // Set active for desktop navigation
        let hasActiveDesktopItem = false;
        document.querySelectorAll('.navbar-nav .nav-item').forEach(navItem => {
            const navLink = navItem.querySelector('.nav-link');
            if (!navLink) return;

            const menuUrl = navLink.getAttribute('data-menu-url');
            const isDropdown = navItem.classList.contains('dropdown');

            if (isDropdown) {
                // Check dropdown submenu items first
                const dropdownItems = navItem.querySelectorAll('.dropdown-item');
                let hasActiveChild = false;

                dropdownItems.forEach(item => {
                    const itemHref = item.getAttribute('href');

                    if (itemHref && itemHref !== '#' && isPathUnderMenu(currentPath, itemHref)) {
                        item.classList.add('active');
                        hasActiveChild = true;
                    }
                });

                // If any child is active, mark parent as active
                if (hasActiveChild) {
                    navLink.classList.add('active');
                    hasActiveDesktopItem = true;
                }
            } else {
                // For regular nav links without dropdown
                if (menuUrl && menuUrl !== '#' && isPathUnderMenu(currentPath, menuUrl)) {
                    navLink.classList.add('active');
                    hasActiveDesktopItem = true;
                }
            }
        });

        // Set active for mobile navigation
        document.querySelectorAll('.overlay-nav .overlay-item').forEach(item => {
            const overlayLink = item.querySelector('.overlay-link');
            if (!overlayLink) return;

            const menuUrl = overlayLink.getAttribute('data-menu-url');
            const submenu = item.querySelector('.overlay-submenu');

            if (submenu) {
                // Check submenu items first
                const submenuLinks = submenu.querySelectorAll('a');
                let hasActiveChild = false;

                submenuLinks.forEach(subLink => {
                    const itemHref = subLink.getAttribute('href');
                    if (itemHref && itemHref !== '#' && isPathUnderMenu(currentPath, itemHref)) {
                        subLink.classList.add('active');
                        hasActiveChild = true;
                    }
                });

                // If any child is active, mark parent as active
                if (hasActiveChild) {
                    overlayLink.classList.add('active');
                    item.classList.add('active');
                }
            } else {
                // For regular overlay links without submenu
                if (menuUrl && menuUrl !== '#' && isPathUnderMenu(currentPath, menuUrl)) {
                    overlayLink.classList.add('active');
                    item.classList.add('active');
                }
            }
        });

        // FALLBACK: If no active menu found, check breadcrumb and set active based on breadcrumb
        const hasActiveMenu = document.querySelector('.navbar-nav .nav-link.active') !== null;

        if (!hasActiveMenu) {
           // console.log('No active menu found by URL matching, checking breadcrumb...');

            // Get the breadcrumb items
            const breadcrumbItems = document.querySelectorAll('.breadcrumb .breadcrumb-item');

            if (breadcrumbItems.length >= 2) {
                // Get the 2nd breadcrumb item (index 1) - this should be the parent menu
                const secondBreadcrumb = breadcrumbItems[1];

                // Extract the text content (menu name)
                let breadcrumbMenuName = secondBreadcrumb.textContent.trim();

                // If it's a link, get the link text
                const breadcrumbLink = secondBreadcrumb.querySelector('a');
                if (breadcrumbLink) {
                    breadcrumbMenuName = breadcrumbLink.textContent.trim();
                }

                //console.log('Breadcrumb menu name:', breadcrumbMenuName);

                if (breadcrumbMenuName) {
                    // Normalize text for comparison (remove extra spaces, normalize case)
                    const normalizeText = (text) => {
                        return text.replace(/\s+/g, ' ').trim().toLowerCase();
                    };

                    const normalizedBreadcrumbName = normalizeText(breadcrumbMenuName);

                    // Find and activate the matching desktop menu item
                    document.querySelectorAll('.navbar-nav .nav-item').forEach(navItem => {
                        const navLink = navItem.querySelector('.nav-link');
                        if (!navLink) return;

                        const menuName = navLink.textContent.trim();
                        const normalizedMenuName = normalizeText(menuName);

                        // Compare normalized text (works for both English and Arabic)
                        if (normalizedMenuName === normalizedBreadcrumbName) {
                            navLink.classList.add('active');
                            //console.log('Added active class to desktop menu:', menuName);
                        }
                    });

                    // Find and activate the matching mobile menu item
                    document.querySelectorAll('.overlay-nav .overlay-item').forEach(item => {
                        const overlayLink = item.querySelector('.overlay-link');
                        if (!overlayLink) return;

                        const menuName = overlayLink.querySelector('strong')?.textContent.trim() || overlayLink.textContent.trim();
                        const normalizedMenuName = normalizeText(menuName);

                        // Compare normalized text (works for both English and Arabic)
                        if (normalizedMenuName === normalizedBreadcrumbName) {
                            overlayLink.classList.add('active');
                            item.classList.add('active');
                            //console.log('Added active class to mobile menu:', menuName);
                        }
                    });
                }
            }
        }
    }

    // Set active menu on page load
    setActiveMenu();

    const menuBtn = document.querySelector(".menu-btn");
    const menuOverlay = document.querySelector("#menuOverlay");
    const closeBtn = document.querySelector(".overlay-close");
    const overlayItems = document.querySelectorAll(".overlay-item");
    const moreBtn = document.querySelector(".left-more");
    const moreDropdown = document.querySelector("#moreDropdown");

    // Open mobile menu
    menuBtn?.addEventListener("click", () => {
        menuOverlay?.classList.add("active");
        document.body.classList.add("menu-open");
        moreDropdown?.classList.remove("active");
    });

    // Close mobile menu
    function closeMenu() {
        menuOverlay?.classList.remove("active");
        document.body.classList.remove("menu-open");
    }

    // Close menu when close icon is clicked
    closeBtn?.addEventListener("click", closeMenu);

    // Close menu when clicking outside panel
    menuOverlay?.addEventListener("click", (e) => {
        if (e.target === menuOverlay) {
            closeMenu();
        }
    });

    // Open / close submenu inside mobile menu
    overlayItems.forEach((item) => {
        const btn = item.querySelector(".overlay-link");

        btn?.addEventListener("click", () => {
            item.classList.toggle("open");
        });
    });

    // Open top-left more dropdown on mobile
    moreBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        moreDropdown?.classList.toggle("active");
    });

    // Close more dropdown when clicking outside
    document.addEventListener("click", (e) => {
        if (
            !e.target.closest(".left-more") &&
            !e.target.closest(".more-dropdown")
        ) {
            moreDropdown?.classList.remove("active");
        }
    });

    // Auto close mobile menu and dropdown when screen changes to desktop
    window.addEventListener("resize", () => {
        if (window.innerWidth >= 992) {
            closeMenu();
            moreDropdown?.classList.remove("active");
        }
    });

    setCurrentPageUrl();
});

function setCurrentPageUrl() {
    let previousUrl = sessionStorage.getItem('lastUrl');
    if (previousUrl) {
        previousUrl = previousUrl.replace(/\/(en|ar)/g, '').trim();
        previousUrl = previousUrl.endsWith('/') ? previousUrl.slice(0, -1) : previousUrl;
    }

    if (previousUrl && previousUrl !== currentUrl) {
        // console.log("User navigated to a new URL");
        clearSessionStorage(currentUrl);
    } else {
        // console.log("User reloaded the page or opened for the first time");
    }

    // Update the last URL for next time
    sessionStorage.setItem('lastUrl', currentUrl);
}

function clearSessionStorage(currentUrl) {
    sessionStorage.removeItem("activeStep");
    removeLocalStorageFormData();
    sessionStorage.removeItem("selectedAppointmentDate");
    sessionStorage.removeItem("selectedAppointmentSlot");
    sessionStorage.removeItem("AppointmentSelectedTime");
    sessionStorage.removeItem("generatedReqNumber");
    sessionStorage.removeItem("manageBookingDetails");
    sessionStorage.removeItem("raiseObjectionDACenterCitySP");
    sessionStorage.removeItem("generatedTicketNumber");
    sessionStorage.removeItem("arabData");
    sessionStorage.removeItem("engData");
    sessionStorage.removeItem("platChars");
    if (!currentUrl.includes('raise-objection')) {
        sessionStorage.removeItem("otpGeneratedTime");
    }
}
// (function () {
// let turnstileWidgetId = null;
// let executing = false;
// let widgetReady = false;
// const tokenQueue = [];

// async function processQueue() {
// if (executing || tokenQueue.length === 0) return;

// executing = true;
// const { resolve, reject } = tokenQueue.shift();

// try {
// // Always reset before a new token request
// turnstile.reset(turnstileWidgetId);

// turnstile.execute(turnstileWidgetId, {
// action: 'api_request',
// callback: (token) => {
// executing = false;
// resolve(token);
// processQueue();
// },
// 'error-callback': (err) => {
// executing = false;
// console.error("Turnstile execution error:", err);
// reject(err);
// processQueue();
// },
// 'expired-callback': () => {
// executing = false;
// console.warn("Turnstile token expired before use");
// processQueue();
// }
// });
// } catch (err) {
// executing = false;
// reject(err);
// processQueue();
// }
// }

// // --- Get a fresh Turnstile token safely ---
// async function getTurnstileToken() {
// return new Promise((resolve, reject) => {
// if (typeof turnstile === 'undefined' || !turnstileWidgetId || !widgetReady) {
// console.warn("Turnstile not initialized yet, retrying...");
// setTimeout(() => getTurnstileToken().then(resolve).catch(reject), 500);
// return;
// }

// // Queue up token request instead of direct execute
// tokenQueue.push({ resolve, reject });
// processQueue();
// });
// }

// // --- Initialize Turnstile widget ---
// function initTurnstile() {
// if (typeof turnstile === 'undefined') {
// console.warn("Turnstile not loaded yet, retrying...");
// setTimeout(initTurnstile, 1000);
// return;
// }

// const container = document.getElementById('invisible-turnstile-container');
// if (!container) {
// console.error("Missing #invisible-turnstile-container in DOM");
// return;
// }


// turnstileWidgetId = turnstile.render(container, {
// sitekey: turnstileSiteKey,
// size: 'normal', // You can change to 'invisible'
// theme: 'light'
// });

// widgetReady = true;
// console.log("✅ Turnstile widget initialized:", turnstileWidgetId);
// }

// // --- Run on DOM ready ---
// if (enableTurnstile) {
// document.addEventListener('DOMContentLoaded', initTurnstile);
// }

// // --- Patch Fetch globally ---
// const originalFetch = window.fetch;

// window.fetch = async function (input, init = {}) {
// init.headers = init.headers || {};

// if (enableTurnstile && widgetReady) {
// try {
// const token = await getTurnstileToken();
// init.headers['X-Turnstile-Token'] = token;
// } catch (err) {
// console.error("⚠️ Failed to get Turnstile token:", err);
// }
// }

// return originalFetch(input, init);
// };
// })();
/* ===================== TIME LOGGER ===================== */
function logTime(label, start) {
    const end = performance.now();
    //console.log(`${label}: ${(end - start).toFixed(2)} ms`);
    return end;
}

/* ===================== TIME LOGGER ===================== */
// function logTime(label, start) {
//     const end = performance.now();
//     // console.log(`${label}: ${(end - start).toFixed(2)} ms`);
//     return end;
// }

(function () {

    if (window.enableTurnstile !== 1 || !window.turnstileSiteKey) return;

    let widgetId = null;
    let executing = false;
    const queue = [];
    window.turnstileTokenGenerationTime = 0;

    /* ================= EARLY INITIALIZATION ================= */
    function scheduleEarlyInitialization() {
        // Initialize widget as soon as Turnstile API is available (page load time, not on-demand)
        document.addEventListener('DOMContentLoaded', function() {
            if (window.earlyInitScheduled) return; // Guard against double init
            window.earlyInitScheduled = true;

            const initStart = performance.now();

            // Wait for Turnstile API to load
            let initAttempts = 0;
            const maxAttempts = 50; // 10 seconds max

            const tryEarlyInit = function() {
                if (!window.turnstile) {
                    initAttempts++;
                    if (initAttempts < maxAttempts) {
                        setTimeout(tryEarlyInit, 200);
                    } else {
                        //console.warn('[Turnstile Early Init] API did not load after 10 seconds');
                    }
                    return;
                }

                // Initialize widget early (on DOMContentLoaded, not on first request)
                try {
                    const container = document.getElementById('invisible-turnstile-container');
                    if (!container) {
                        //console.log('[Turnstile Early Init] Container not found, will init on first request');
                        return;
                    }

                    // Don't render yet; just ensure it's initialized when needed
                    // This prevents the 2,400ms+ delay on first fetch
                    //console.log('[Turnstile Early Init] Pre-initialization complete. Widget ready at', Math.round(performance.now() - initStart), 'ms');
                    window.turnstilePreInitialized = true;

                } catch (error) {
                    //console.error('[Turnstile Early Init] Error during pre-check:', error);
                }
            };

            tryEarlyInit();
        });
    }

    // Schedule early initialization immediately
    scheduleEarlyInitialization();

    /* ================= WAIT FOR TURNSTILE ================= */
    function waitForTurnstile() {
        const start = performance.now();

        return new Promise(resolve => {
            if (window.turnstile) {
                logTime("Turnstile already available", start);
                return resolve();
            }

            const i = setInterval(() => {
                if (window.turnstile) {
                    clearInterval(i);
                    logTime("Turnstile loaded", start);
                    resolve();
                }
            }, 50);
        });
    }

    /* ================= INIT WIDGET ================= */
    async function initWidget() {
        if (widgetId) return true;

        const start = performance.now();
        await waitForTurnstile();
        const container = document.getElementById("invisible-turnstile-container");

        if (!container) {
            return false;
        }

        widgetId = turnstile.render(container, {
            sitekey: window.turnstileSiteKey,
            size: 'invisible'
        });

        logTime("Turnstile widget initialized", start);
        return true;
    }

    /* ================= PROCESS TOKEN QUEUE ================= */
    async function processQueue() {

        if (executing || queue.length === 0)
            return;

        executing = true;

        const job = queue.shift();
        const tokenStart = performance.now();

        try {

            await initWidget();

            if (widgetId == null) {
                executing = false;
                job.reject("Widget not initialized");
                return;
            }

            turnstile.reset(widgetId);

            turnstile.execute(widgetId, {

                callback: token => {
                    const generationTimeMs = Math.round(performance.now() - tokenStart);
                    window.turnstileTokenGenerationTime = generationTimeMs;
                    logTime("Turnstile token generated", tokenStart);

                    // Log Turnstile token generation timing
                    if (window.dacentersRentalPerformance && window.dacentersRentalPerformance.logTurnstile) {
                        window.dacentersRentalPerformance.logTurnstile('token-generation', generationTimeMs, {
                            status: 'success',
                            tokenPrefix: token.substring(0, 10)
                        });
                    }

                    job.resolve({ token, generationTimeMs });

                    executing = false;

                    processQueue();
                },

                "error-callback": err => {

                    //console.error("Turnstile error", err);

                    // Log Turnstile error
                    if (window.dacentersRentalPerformance && window.dacentersRentalPerformance.logTurnstile) {
                        window.dacentersRentalPerformance.logTurnstile('token-generation-error', Math.round(performance.now() - tokenStart), {
                            status: 'error',
                            error: err.toString()
                        });
                    }

                    job.reject(err);

                    executing = false;

                    processQueue();
                },

                "expired-callback": () => {

                    //console.warn("Turnstile token expired");

                    // Log token expiration
                    if (window.dacentersRentalPerformance && window.dacentersRentalPerformance.logTurnstile) {
                        window.dacentersRentalPerformance.logTurnstile('token-expired', Math.round(performance.now() - tokenStart), {
                            status: 'expired'
                        });
                    }

                    job.reject("expired");

                    executing = false;

                    processQueue();
                }

            });

        }
        catch (e) {

            executing = false;

            job.reject(e);

            processQueue();
        }
    }

    function getFreshToken() {
        return new Promise((resolve, reject) => {
            queue.push({ resolve, reject });
            processQueue();
        });
    }

    /* ================= TOKEN CACHING FOR FETCH OPTIMIZATION ================= */
    // NOTE: Cloudflare Turnstile tokens appear to be single-use or have short server-side TTL
    // Cache TTL reduced to 30 seconds to balance performance with server validation
    // Using 30s allows cache reuse for rapid consecutive requests while avoiding 401 errors
    const TOKEN_CACHE_TTL = 50 * 1000; // 30 seconds (was 5 minutes)
    let cachedTokenData = null;
    let cachedTokenTime = null;

    function isCachedTokenValid() {
        if (!cachedTokenData || !cachedTokenTime) return false;
        const age = Date.now() - cachedTokenTime;
        if (age > TOKEN_CACHE_TTL) {
            //console.log('[Turnstile Cache] Token expired after', Math.round(age / 1000), 'seconds');
            cachedTokenData = null;
            cachedTokenTime = null;
            return false;
        }
        return true;
    }

    function getCachedToken() {
        if (isCachedTokenValid()) {
            const age = Math.round((Date.now() - cachedTokenTime) / 1000);
            //console.log('[Turnstile Cache] HIT! Reusing token (age:', age + 's, generation time saved:', cachedTokenData.generationTimeMs + 'ms)');
            return Promise.resolve(cachedTokenData);
        }
        return null;
    }

    function cacheToken(tokenData) {
        cachedTokenData = tokenData;
        cachedTokenTime = Date.now();
        //console.log('[Turnstile Cache] Token cached. Generation time:', tokenData.generationTimeMs + 'ms');
    }

    function clearCache() {
        //console.log('[Turnstile Cache] Clearing cache due to 401 validation error');
        cachedTokenData = null;
        cachedTokenTime = null;
    }

    async function acquireTurnstileToken(bypassCache = false) {
        // If bypassCache is true, skip cache check (used on 401 retry)
        if (!bypassCache) {
            // Check cache first - this saves 2,400ms+ on second+ requests
            const cachedToken = getCachedToken();
            if (cachedToken) {
                return await cachedToken;
            }
        } else {
            // 401 retry: bypass cache and clear it
            //console.log('[Turnstile Retry] Generating fresh token after 401 error (bypassing cache)');
            clearCache();
        }

        // Token not in cache or bypassed, generate fresh one
        const initialized = await initWidget();
        if (!initialized) {
            throw new Error("Turnstile widget container not found");
        }

        const freshToken = await getFreshToken();

        // Cache the result for future requests (unless we just cleared due to 401)
        cacheToken(freshToken);

        return freshToken;
    }

    /* ================= FETCH PATCH ================= */
    const originalFetch = window.fetch.bind(window);

    async function executeSurfaceFetchWithToken(input, init, tokenPayload) {
        const tokenAddStart = performance.now();
        const headers = new Headers(init.headers || {});
        headers.set("X-Turnstile-Token", tokenPayload.token);
        headers.set("X-Turnstile-Generation-Time", tokenPayload.generationTimeMs.toString());

        // Log Turnstile token attachment to request
        if (window.dacentersRentalPerformance && window.dacentersRentalPerformance.logTurnstile) {
            window.dacentersRentalPerformance.logTurnstile('token-attached-to-request', Math.round(performance.now() - tokenAddStart), {
                generationTimeMs: tokenPayload.generationTimeMs,
                tokenPrefix: tokenPayload.token.substring(0, 10),
                url: typeof input === 'string' ? input : (input && input.url) ? input.url : ''
            });
        }

        return originalFetch(input, { ...init, headers });
    }

    window.fetch = async function (input, init = {}) {

        const requestUrl =
            typeof input === "string"
                ? input
                : (input && input.url) ? input.url : "";

        const isSurfaceApi = requestUrl.includes("/umbraco/surface/");

        if (!isSurfaceApi) {
            return originalFetch(input, init);
        }

        const totalStart = performance.now();

        const tokenStart = performance.now();
        const firstTokenPayload = await acquireTurnstileToken();
        logTime("Token wait time (inside fetch)", tokenStart);

        const apiStart = performance.now();
        let response = await executeSurfaceFetchWithToken(input, init, firstTokenPayload);

        if (response.status === 401) {
            //console.warn('[Turnstile] Received 401 Unauthorized, retrying with fresh token...');
            const retryTokenStart = performance.now();
            // Pass true to bypassCache - force fresh token generation on 401
            const retryTokenPayload = await acquireTurnstileToken(true);
            logTime("Token wait time (inside fetch retry)", retryTokenStart);

            response = await executeSurfaceFetchWithToken(input, init, retryTokenPayload);
        }

        logTime("API call time", apiStart);
        logTime("TOTAL fetch time (token + API)", totalStart);

        return response;
    };

    /* ================= jQuery AJAX ================= */
    if (window.jQuery) {
        const originalAjax = $.ajax;

        $.ajax = function (url, options) {
            const ajaxOptions = typeof url === "object"
                ? { ...url }
                : { ...(options || {}), url };

            if (!ajaxOptions.url || !ajaxOptions.url.includes("/umbraco/surface/")) {
                return originalAjax.call($, ajaxOptions);
            }

            const deferred = $.Deferred();
            let innerJqXhr = null;
            let requestAborted = false;

            const dispatchWithFreshToken = (attempt) => {
                // On retry (attempt > 0), bypass cache to force fresh token
                const bypassCache = attempt > 0;
                acquireTurnstileToken(bypassCache)
                    .then(({ token, generationTimeMs }) => {
                        if (requestAborted) {
                            deferred.reject(null, "abort", "aborted");
                            return;
                        }

                        const headers = { ...(ajaxOptions.headers || {}) };
                        headers["X-Turnstile-Token"] = token;
                        headers["X-Turnstile-Generation-Time"] = generationTimeMs.toString();

                        innerJqXhr = originalAjax.call($, {
                            ...ajaxOptions,
                            headers
                        });

                        innerJqXhr.done((data, textStatus, jqXHR) => deferred.resolve(data, textStatus, jqXHR));
                        innerJqXhr.fail((jqXHR, textStatus, errorThrown) => {
                            const shouldRetry =
                                !requestAborted &&
                                attempt === 0 &&
                                jqXHR &&
                                jqXHR.status === 401;

                            if (shouldRetry) {
                                //console.warn('[Turnstile jQuery AJAX] Received 401 Unauthorized, retrying with fresh token...');
                                dispatchWithFreshToken(1);
                                return;
                            }

                            deferred.reject(jqXHR, textStatus, errorThrown);
                        });
                    })
                    .catch(error => {
                        deferred.reject(null, "error", error);
                    });
            };

            dispatchWithFreshToken(0);

            const proxy = deferred.promise();
            proxy.abort = function () {
                requestAborted = true;
                if (innerJqXhr && typeof innerJqXhr.abort === "function") {
                    innerJqXhr.abort();
                }
                return proxy;
            };

            return proxy;
        };
    }

    document.addEventListener("DOMContentLoaded", async () => {
        try {
            await initWidget();
        }
        catch (e) {
            //console.error("Turnstile initialization failed", e);
        }
    });
})();

function showError(message) {
    const errorDiv = document.getElementById("errorDiv");
    errorDiv.textContent = message;
    errorDiv.style.display = "block";
}

function hideError() {
    const errorDiv = document.getElementById("errorDiv");
    errorDiv.textContent = "";
    errorDiv.style.display = "none";
}


function getCookie(name) {
    const cookies = document.cookie.split('; ');

    for (let c of cookies) {

        const [key, value] = c.split('=');

        if (key === name) {

            try {
                return decodeURIComponent(value);
            }
            catch {
                return null;
            }

        }
    }

    return null;
}

function setCookie(name, value, days = 365) {
    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value}; path=/; max-age=${maxAge}`;
}

function setCookieInHours(name, value, hours = 24) {
    const maxAge = Math.floor(hours * 60 * 60);
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}`;
}

//function applyTheme(theme) {
//    document.body.classList.remove('light-mode', 'dark-mode');
//    document.body.classList.add(theme);
//}

function applyTheme(theme) {

    document.body.classList.remove('light-mode', 'dark-mode');
    document.body.classList.add(theme);

    if (theme === "dark-mode") {
        document.documentElement.setAttribute("data-bs-theme", "dark");
    } else {
        document.documentElement.setAttribute("data-bs-theme", "light");
    }
}

function initializeTheme() {
    let theme = getCookie("Theme");
    if (!theme) {
        theme = "light-mode";
        setCookie("Theme", theme);
    }
    applyTheme(theme);
}

function toggleDarkMode() {
    const current = document.body.classList.contains("dark-mode") ? "dark-mode" : "light-mode";
    const newTheme = current === "dark-mode" ? "light-mode" : "dark-mode";
    applyTheme(newTheme);
    setCookie("Theme", newTheme);
}

// Initialize on page load
initializeTheme();
const themeToggleBtn = document.getElementById("themeToggleBtn");

themeToggleBtn?.addEventListener("click", function () {
    toggleDarkMode();
});

// Define a global namespace object
window.AppCommon = window.AppCommon || {};

(function (ns) {
    // 21-10-2026 Anas Mohammed (Issue-3): Centralized helper to scroll window, documentElement, and body to top on step transitions
    ns.scrollToPageTop = function () {
        const activeEl = document.activeElement;
        if (activeEl && (activeEl.tagName === "BUTTON" || activeEl.tagName === "A")) {
            activeEl.blur();
        }
        const scrollTopNow = function () {
            window.scrollTo(0, 0);
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
        };
        scrollTopNow();
        requestAnimationFrame(scrollTopNow);
        setTimeout(scrollTopNow, 50);
    };

    //let countdown = 60;
    const OTP_DURATION_SECONDS = 180;
    let countdown = OTP_DURATION_SECONDS;
    let otpTimerInterval;
    let otpVisibilityHandler = null;

    // 19-11-2026 Anas Mohammed: Synchronize frontend OTP countdown with backend 180s expiry using wall-clock elapsed time so background tab throttling never causes drift.
    ns.startOtpTimer = function (otpStartTimeMs) {
        const otpMessageEl = document.getElementById("otpMessage");
        if (otpMessageEl) otpMessageEl.textContent = "";
        clearInterval(otpTimerInterval);

        if (otpVisibilityHandler) {
            document.removeEventListener("visibilitychange", otpVisibilityHandler);
            otpVisibilityHandler = null;
        }

        // Hide the resend section when timer starts
        const resend = document.getElementById("resendOtpSection");
        if (resend) resend.classList.add("d-none");

        const rawStoredTime = otpStartTimeMs !== undefined && otpStartTimeMs !== null
            ? otpStartTimeMs
            : sessionStorage.getItem('otpGeneratedTime');
        const parsedTimeMs = Number(rawStoredTime);
        const startTimeMs = (Number.isFinite(parsedTimeMs) && parsedTimeMs > 0) ? parsedTimeMs : Date.now();
        sessionStorage.setItem('otpGeneratedTime', startTimeMs.toString());

        const updateTimerTick = () => {
            const tokenTimer = document.getElementById("tokenTimer");
            const elapsedSeconds = Math.floor(Math.max(0, Date.now() - startTimeMs) / 1000);
            countdown = Math.max(0, OTP_DURATION_SECONDS - elapsedSeconds);

            if (countdown <= 0) {
                clearInterval(otpTimerInterval);
                if (otpVisibilityHandler) {
                    document.removeEventListener("visibilitychange", otpVisibilityHandler);
                    otpVisibilityHandler = null;
                }
                sessionStorage.removeItem('userOtp');
                document.querySelectorAll('.otp-input').forEach(input => { input.value = ''; });
                const sendBtn = document.getElementById("sendAppointmentBtn");
                if (sendBtn) sendBtn.disabled = true;
                const resendBtn = document.getElementById("resendOtpLink");
                const resendSection = document.getElementById("resendOtpSection");
                if (resendSection && (!resendBtn || !resendBtn.disabled)) {
                    resendSection.classList.remove("d-none");
                }
                if (tokenTimer) tokenTimer.textContent = "";
                return;
            }

            if (tokenTimer) {
                tokenTimer.textContent = otpExpireInSeconds.replace("[COUNT]", `${countdown}`);
            }
        };

        otpTimerInterval = setInterval(updateTimerTick, 1000);
        otpVisibilityHandler = () => {
            if (document.visibilityState === "visible") {
                updateTimerTick();
            }
        };
        document.addEventListener("visibilitychange", otpVisibilityHandler);
        updateTimerTick();
    };

    ns.stopOtpTimer = function () {
        const otpMessageEl = document.getElementById("otpMessage");
        if (otpMessageEl) otpMessageEl.textContent = "";
        clearInterval(otpTimerInterval);
        if (otpVisibilityHandler) {
            document.removeEventListener("visibilitychange", otpVisibilityHandler);
            otpVisibilityHandler = null;
        }
        //countdown = 60;
        countdown = OTP_DURATION_SECONDS;
        const tokenTimer = document.getElementById("tokenTimer");
        if (tokenTimer) tokenTimer.textContent = otpExpireInSeconds.replace("[COUNT]", `${countdown}`);

        const resend = document.getElementById("resendOtpSection");
        if (resend) resend.classList.add("d-none");
    };

    // 19-11-2026 Anas Mohammed (Issue-3): Shared helper to reset OTP timer UI when backend reports expired OTP
    ns.syncExpiredOtpStateIfNeeded = function (message) {
        const msg = (message || "").toLowerCase();
        if (msg.includes("expired") || msg.includes("انتهت صلاحية")) {
            sessionStorage.removeItem("otpGeneratedTime");
            ns.stopOtpTimer();
            const tokenTimer = document.getElementById("tokenTimer");
            if (tokenTimer) tokenTimer.textContent = "";
            const resendSection = document.getElementById("resendOtpSection");
            if (resendSection) resendSection.classList.remove("d-none");
            const sendBtn = document.getElementById("sendAppointmentBtn");
            if (sendBtn) sendBtn.disabled = true;
        }
    };

    ns.lockResendButton = function lockResend(lockoutDuration) {
        // console.log("Lockresend button");
        const btn = document.getElementById("resendOtpLink");
        btn.disabled = true;
        //btn.classList.add("d-none");
        document.getElementById("otpMessage").textContent = maxReachLimitText;
        document.getElementById("otpMessage").classList.add("alert", "alert-danger", "p-2", "text-danger", "mt-3");
        document.getElementById("resendOtpSection").classList.add("d-none");

        // Optional: auto-enable after 10 mins
        setTimeout(() => {
            resendAttempts = 0;
            btn.disabled = false;
            //btn.classList.remove("d-none");            

            const resend = document.getElementById("resendOtpSection");
            if (resend) resend.classList.remove("d-none");
            document.getElementById("otpMessage").textContent = "";
        }, lockoutDuration);
    };

})(window.AppCommon);
function setupStep1Validation(inputSelector) {
    const step = document.querySelector(inputSelector);
    if (!step) return;

    const inputs = step.querySelectorAll(".custom-validate");

    inputs.forEach(input => {
        attachValidation(input);
    });

    window.validateStep1 = function () {
        let allValid = true;
        const visibleInputs = step.querySelectorAll(".custom-validate");

        visibleInputs.forEach(input => {
            if (!validateCustomInput(input)) allValid = false;
        });

        return allValid;
    };
}

function attachValidation(input) {
    input.addEventListener("blur", () => validateCustomInput(input));
    input.addEventListener("input", () => validateCustomInput(input));
}

function validateCustomInput(input) {
    const value = input?.value.trim();
    const isRequired = input.dataset.required === "true";
    //const requiredMsg = "";// window.requiredMessage || "This field is required.";
    //const patternMsg = "";// window.validFieldMessage || "Invalid input format.";
    const requiredMsg = input.getAttribute("data-required-message") || requiredMessage;
    const patternMsg = input.getAttribute("data-error-message") || validFieldMessage;

    // If not visible (e.g., display: none), consider valid
    if (!input.offsetParent) {
        input.classList.remove("is-invalid");
        const container = input.closest("#nonSaudiPlateField") || input.closest(".mobile-number-field") || input.closest(".col-12, .col-md-12, .col-md-6, .col-lg-3, .col-lg-4, .col-lg-8, .mb-3, .mb-4") || input.parentElement;
        const errorEl = container?.querySelector(".formErrorMessage");
        if (errorEl) errorEl.textContent = "";
        return true;
    }

    if (input.classList.contains("saudi-input")) {

        // Auto move to next input if value entered
        const allSaudiInputs = document.querySelectorAll(".saudi-input");
        const index = Array.from(allSaudiInputs).indexOf(input);

        const maxLength = input.maxLength || 1;

        if (value.length >= maxLength && index < allSaudiInputs.length - 1) {
            allSaudiInputs[index + 1].focus();
        }

    }

    let pattern = null;
    if (input.dataset.pattern) {
        try {
            pattern = new RegExp(input.dataset.pattern);
        } catch (e) {
            //console.warn("Invalid regex:", input.dataset.pattern);
        }
    }

    const container = input.closest("#nonSaudiPlateField") || input.closest(".mobile-number-field") || input.closest(".col-12, .col-md-12, .col-md-6, .col-lg-3, .col-lg-4, .col-lg-8, .mb-3, .mb-4") || input.parentElement;
    const errorEl = container?.querySelector(".formErrorMessage");

    let isValid = true;

    // if (isRequired && value === "") {
    //     isValid = false;
    //     if (errorEl) errorEl.textContent = requiredMsg;
    // } else if (value !== "" && pattern && !pattern.test(value)) {
    //     isValid = false;
    //     if (errorEl) errorEl.textContent = patternMsg;
    // } else {
    //     if (errorEl) errorEl.textContent = "";
    // }

    if (isRequired && value === "") {
        isValid = false;
        if (errorEl) {
            errorEl.classList.remove("d-none");
            errorEl.innerHTML = `<img class="me-2" src="/assets/icons/validation-error.svg" /> ${requiredMsg}`;
        }
    } else if (value !== "" && pattern && !pattern.test(value)) {
        isValid = false;
        if (errorEl) {
            errorEl.classList.remove("d-none");
            errorEl.innerHTML = `<img class="me-2" src="/assets/icons/validation-error.svg" /> ${patternMsg}`;
        }
    } else {
        if (errorEl) {
            errorEl.classList.add("d-none");
            errorEl.textContent = "";
        }
    }

    input.classList.toggle("is-invalid", !isValid);

    // ✅ Store to sessionStorage on every input
    const key = input.name || input.id;
    if (key) {
        const tag = input.tagName.toLowerCase();
        if (input.type === 'checkbox' || input.type === 'radio') {
            const checkedValue = input.checked;
            if (checkedValue) {
                sessionStorage.setItem('form_' + key, checkedValue);
            } else {
                sessionStorage.removeItem('form_' + key);
            }
        } else if (tag === 'select') {
            let selectedValue;
            if (input.id === 'centerTypeDropdown') {
                const selectedOption = input.options[input.selectedIndex];
                selectedValue = JSON.stringify({ value: input.value, index: selectedOption.getAttribute('data-index') });
            } else {
                selectedValue = input.value;
            }

            if (selectedValue) {
                sessionStorage.setItem('form_' + key, selectedValue);
            } else {
                sessionStorage.removeItem('form_' + key);
            }

        } else {
            if (value) {
                sessionStorage.setItem('form_' + key, value);
            } else {
                sessionStorage.removeItem('form_' + key);
            }
        }
    }

    return isValid;
}

//function disableBack() {
//    // Push a new state when the page loads, effectively making the current page the "forward" state
//    window.history.pushState(null, null, window.location.href);

//    // Listen for the popstate event (when user tries to go back)
//    window.onpopstate = function () {
//        // Push the user forward again, to the current page
//        window.history.go(1);
//    };
//}

//// Call the function when the page loads
//window.onload = disableBack;

function updateSelectStyle(select) {
    if (select.value !== "") {
        select.classList.add('has-value');
    } else {
        select.classList.remove('has-value');
    }
}

// Init logic
document.querySelectorAll('select.form-select').forEach(select => {
    updateSelectStyle(select); // Initialize on load
    select.addEventListener('change', function () {
        updateSelectStyle(this);
    });
});

var populateFormStoredValues = function () {
    const inputs = document.querySelectorAll('input, textarea, select');

    inputs.forEach(input => {
        const key = input.name || input.id;
        if (!key) return;

        const saved = sessionStorage.getItem('form_' + key);

        if (saved !== null) {
            const tag = input.tagName.toLowerCase();

            if (input.type === 'checkbox') {
                input.checked = saved === 'true';
            }
            else if (input.type === 'radio') {
                input.checked = input.value === saved;
            }
            else if (tag === 'select') {

                if (input.id === 'centerTypeDropdown') {
                    const savedJson = JSON.parse(saved);
                    const matchedOption = Array.from(input.options).find(
                        opt => opt.getAttribute('data-index') === savedJson.index
                    );

                    if (matchedOption) {
                        matchedOption.selected = true;
                    }
                }
                else {
                    input.value = saved;

                    const matchedOption = Array.from(input.options).find(
                        opt => opt.value === saved
                    );
                    if (matchedOption) {
                        matchedOption.selected = true;
                    }
                }
            }
            else {
                input.value = saved;
            }
        }
    });
};

var populateCheckedRadio = function (radioButtons, storedValue) {
    radioButtons.forEach(radio => {
        radio.checked = (radio.value === storedValue);

        // Optionally add active class to the label (if needed)
        if (radio.checked) {
            radio.closest('label')?.classList.add('active');
            radio.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
            radio.closest('label')?.classList.remove('active');
        }
    });
}

var removeLocalStorageFormData = function () {

    Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('form_')) {
            sessionStorage.removeItem(key);
        }
    });
    sessionStorage.removeItem("CaseDetails");
}

function showPhoneError(input, errorElement, message) {
    input.classList.add("is-invalid");

    if (!errorElement) return;

    errorElement.classList.remove("d-none");
    errorElement.innerHTML = `
        <img class="me-2" src="/assets/icons/validation-error.svg" alt="">
        ${message}
    `;
}

function clearPhoneError(input, errorElement) {
    input.classList.remove("is-invalid");

    if (!errorElement) return;

    errorElement.classList.add("d-none");
    errorElement.innerHTML = "";
}

function showLoader() {
    var loader = document.getElementById("loader");
    if (!loader) {
        return;
    }

    activeLoaderRequests++;
    loader.style.display = "block";
}

function hideLoader() {
    var loader = document.getElementById("loader");
    if (!loader) {
        return;
    }

    activeLoaderRequests = Math.max(0, activeLoaderRequests - 1);
    if (activeLoaderRequests === 0) {
        loader.style.display = "none";
    }
}