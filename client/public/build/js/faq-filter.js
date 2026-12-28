document.addEventListener('DOMContentLoaded', function () {
    var searchInput = document.getElementById('faqSearchText');
    var noResult = document.getElementById('faqNoResult');
    var accordion = document.getElementById('faqAccordion');
    var filterBtn = document.getElementById('faqFilterBtn');
    var filterOptionsWrap = document.getElementById('faqFilterOptions');
    var filterOptionSearch = document.getElementById('faqFilterOptionSearch');
    var applyBtn = document.getElementById('faqFilterApplyBtn');
    var clearBtn = document.getElementById('faqFilterClearBtn');
    var selectedCountEl = document.getElementById('faqFilterSelectedCount');
    const voiceBtn = document.getElementById("voiceSearchBtn");
    const voiceStatus = document.getElementById("voiceStatus");

    if (!accordion) return;

    var items = accordion.querySelectorAll('.accordion-item');
    var checkboxes = filterOptionsWrap ? filterOptionsWrap.querySelectorAll('.faq-filter-checkbox') : [];
    var totalCategories = checkboxes.length;

    function normalizeCategory(val) {
        return (val || '')
            .toLowerCase()
            .replace(/-/g, ' ')
            .replace(/\bservice\b/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function getAllCategoryValues() {
        var vals = [];
        checkboxes.forEach(function (cb) { vals.push(cb.value.toLowerCase()); });
        return vals;
    }

    function getCheckedValues() {
        var vals = [];
        checkboxes.forEach(function (cb) { if (cb.checked) vals.push(cb.value.toLowerCase()); });
        return vals;
    }

    var appliedCategories = getCheckedValues();

    function getCheckedCount() {
        return getCheckedValues().length;
    }

    function updateSelectedCount() {
        if (selectedCountEl) selectedCountEl.textContent = getCheckedCount();
    }

    function closeFilterDropdown() {
        if (!filterBtn || typeof bootstrap === 'undefined') return;
        bootstrap.Dropdown.getOrCreateInstance(filterBtn).hide();
    }

    function applyFilters() {
        var kw = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var count = 0;

        items.forEach(function (item) {
            var q = item.getAttribute('data-question') || '';
            var a = item.getAttribute('data-answer') || '';
            var cat = normalizeCategory(item.getAttribute('data-category'));

            var matchesSearch = (kw === '') || (q.indexOf(kw) !== -1) || (a.indexOf(kw) !== -1);

            var matchesCategory =
                (totalCategories === 0) ||
                (appliedCategories.length === totalCategories) ||
                (appliedCategories.length === 0) ||
                (cat !== '' && appliedCategories.some(function (v) {
                    var nv = normalizeCategory(v);
                    return nv !== '' && (nv === cat || cat.indexOf(nv) !== -1 || nv.indexOf(cat) !== -1);
                }));

            var match = matchesSearch && matchesCategory;
            item.style.display = match ? '' : 'none';
            if (match) count++;
        });

        if (noResult) {
            noResult.classList.toggle('d-none', count !== 0);
        }
    }

    var searchBtn = document.getElementById('faqSearchBtn');

    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
        searchInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') applyFilters();
        });
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', function () {
            applyFilters();
        });
    }

    if (filterOptionSearch && filterOptionsWrap) {
        filterOptionSearch.addEventListener('input', function () {
            var kw = filterOptionSearch.value.trim().toLowerCase();
            filterOptionsWrap.querySelectorAll('.faq-filter-option').forEach(function (opt) {
                var label = opt.getAttribute('data-option-label') || '';
                opt.style.display = (kw === '' || label.indexOf(kw) !== -1) ? '' : 'none';
            });
        });
    }

    checkboxes.forEach(function (cb) {
        cb.addEventListener('change', updateSelectedCount);
    });
    updateSelectedCount();

    var faqLoader = document.getElementById('faqLoader');

    if (faqLoader) {
        setTimeout(function () {
            applyFilters();
            faqLoader.classList.remove('d-flex');
            faqLoader.classList.add('d-none');
        }, 3500);
    } else {
        applyFilters();
    }

    if (applyBtn) {
        applyBtn.addEventListener('click', function () {
            appliedCategories = getCheckedValues();
            applyFilters();
            closeFilterDropdown();
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', function () {
            checkboxes.forEach(function (cb) { cb.checked = true; });
            updateSelectedCount();
            appliedCategories = getAllCategoryValues();
            applyFilters();
            closeFilterDropdown();
        });
    }

    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        voiceBtn.disabled = true;
        voiceStatus.textContent = "Voice search is not supported in this browser.";
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = document.documentElement.lang || "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    voiceBtn.addEventListener("click", function () {
        recognition.start();
    });

    recognition.addEventListener("start", function () {
        voiceBtn.classList.add("listening");
        voiceStatus.textContent = "Listening...";
    });

    recognition.addEventListener("result", function (event) {
        const transcript = event.results[0][0].transcript;
        searchInput.value = transcript;
        voiceStatus.textContent = "";
        searchFAQs();
    });

    recognition.addEventListener("end", function () {
        voiceBtn.classList.remove("listening");

        if (voiceStatus.textContent === "Listening...") {
            voiceStatus.textContent = "";
        }
    });

    recognition.addEventListener("error", function () {
        voiceBtn.classList.remove("listening");
        voiceStatus.textContent = "Please allow microphone access and try again.";
    });
});