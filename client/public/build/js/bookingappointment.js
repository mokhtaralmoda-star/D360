let currentStep = 1;
const totalSteps = 4;
let resendAttempts = 0;
const maxAttempts = 8;
let lockoutDuration = 10 * 60 * 1000;
var appointmentPurposeId;
const charToPlateId = {};
let nearestAppointment = null;

let reviewTurnstileWidgetId = null;
let reviewTurnstileInitTimer = null;

// =========================================
// ARABIC MONTH NAMES
// =========================================
const arabicMonths = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

const englishMonths = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// =========================================
// GET CURRENT LANGUAGE
// =========================================
function getCurrentLanguage() {
    // Check currentCulture variable
    if (typeof currentCulture !== 'undefined') {
        return currentCulture;
    }
    // Fallback to document language
    return document.documentElement.lang || 'en';
}

// =========================================
// CHECK IF ARABIC
// =========================================
function isArabic() {
    const lang = getCurrentLanguage().toLowerCase();
    return lang === 'ar-sa' || lang === 'ar' || lang.startsWith('ar-');
}

document.addEventListener("DOMContentLoaded", function () {
    // Get purpose select at the top level so it's available throughout
    const purposeSelect = document.getElementById('purpose');

    bindButtonNext();
    InitiateCountryList();
    bindAvailableDate();
    bindDACenterType();
    bindDARegion();
    initializeCenterDropdownEvents();
    bindShowAllAppointments();
    bindNearestAppointmentCheckbox();
    resendAppointmentOtp(); // Initialize resend OTP handler
    //validatePersonalInformation();

    if (purposeSelect) {

        // Restore from session or use default
        const storedValue = sessionStorage.getItem('form_appointmentPurpose');
        if (storedValue) {
            purposeSelect.value = storedValue;
            appointmentPurposeId = storedValue;
        }
        // 21-10-2026 Anas Mohammed (Issue-6): Persist default selected purpose when sessionStorage is empty so PurposeOfAssessmentId is sent on save
        else if (purposeSelect.value) {
            // Use the first option value as default (should be '1' for Accident)
            appointmentPurposeId = purposeSelect.value;
            sessionStorage.setItem('form_appointmentPurpose', purposeSelect.value);
        }

        purposeSelect.addEventListener('change', function () {
            appointmentPurposeId = this.value;
            sessionStorage.setItem('form_appointmentPurpose', this.value);
            toggleAccidentRequired(true);
        });
    }
    const storedMobile = sessionStorage.getItem("form_mobile");
    const storedCountryCode = sessionStorage.getItem("form_countryCode");

    if (storedMobile) {
        document.getElementById("bkmobilenumber").value = storedMobile;
    }
    if (storedCountryCode) {
        document.getElementById("bkcountrycode").value = storedCountryCode;
    }

    bindPlateCharacters();
    initializeCityDropdownEvent();
    const checkbox = document.getElementById('checkNonSaudi');
    const checkNonSaudiTick = sessionStorage.getItem('form_checkNonSaudi');
    if (checkNonSaudiTick === 'true') {
        checkbox.checked = true;
    } else {
        checkbox.checked = false;
    }
    soudiPlateClickedEvent();
    toggleSoudiNonSoudiPlateInput();

    // custom validation - only if function exists
    if (typeof setupStep1Validation === 'function') {
        setupStep1Validation("#step1");
    }

    const savedStep = parseInt(sessionStorage.getItem("activeStep"));
    if (!isNaN(savedStep) && savedStep > 0) {
        showStep(savedStep);
    }
    else {
        showStep(1);
        sessionStorage.setItem("activeStep", 1);
    }

    toggleAccidentRequired();

    // NOTE: Old card-based date picker removed - now using calendar grid (renderCalendar)
});

function toggleAccidentRequired(fromUserChange) {
    const accidentInput = document.getElementById("accidentNumberInput");
    const asterisk = document.getElementById("accidentAsterisk");
    const container = document.getElementById("hideAccidentBlock");
    const purposeSelect = document.getElementById('purpose');

    const selectedValue = purposeSelect ? purposeSelect.value : null;
    const isPersonal = selectedValue === "2";
    const isAccident = selectedValue === "1";

    if (isPersonal) {
        // Hide accident block only for Personal purpose
        if (container) {
            container.style.display = "none";
            container.classList.add('d-none');
        }
        if (accidentInput) {
            accidentInput.removeAttribute("data-required");
            accidentInput.value = "";
            accidentInput.classList.remove("custom-validate", "is-invalid");
        }
        if (asterisk) {
            asterisk.style.display = "none";
        }
        if (fromUserChange) {
            const modal = document.getElementById('exampleModal');
            if (modal && typeof bootstrap !== 'undefined') {
                if (modal.parentElement !== document.body) {
                    document.body.appendChild(modal);
                }
                bootstrap.Modal.getOrCreateInstance(modal).show();
            }
        }
        appointmentPurposeId = selectedValue;
    } else {
        // Show accident block for page load, Accident, or any other value
        if (container) {
            container.style.display = "block";
            container.classList.remove('d-none');
        }
        if (isAccident) {
            // Required only when Accident is explicitly selected
            if (accidentInput) {
                accidentInput.setAttribute("data-required", "true");
                accidentInput.classList.add("custom-validate");
            }
            if (asterisk) {
                asterisk.style.display = "inline";
            }
        } else {
            // Page load (no selection) — visible but not required
            if (accidentInput) {
                accidentInput.removeAttribute("data-required");
                accidentInput.classList.remove("custom-validate");
            }
            if (asterisk) {
                asterisk.style.display = "none";
            }
        }
        appointmentPurposeId = selectedValue || null;
    }
}

function bindPlateCharacters() {
    fetch('/umbraco/surface/bookingappointment/getsoudiplatecharacter')
        .then(res => res.json())
        .then(data => {
            if (data.isSuccess && Array.isArray(data.data)) {
                data.data.forEach(item => {
                    charToPlateId[item.plateCharacterEnglishName] = item.plateCharacterID;
                    charToPlateId[item.plateCharacterArabicName] = item.plateCharacterID;
                });
                const region = sessionStorage.getItem("form_regionDropdown");
                const city = sessionStorage.getItem("form_cityDropdown");
                const centerType = JSON.parse(sessionStorage.getItem("form_centerTypeDropdown"));

                if (city && region && centerType) {
                    bindDACity(parseInt(region));
                    bindCenterDropdown(parseInt(city), parseInt(centerType.value));
                }
                else if (region && centerType) {
                    bindDACity(parseInt(region));
                }
                else {
                    populateFormStoredValues();
                    updatePlateCharacterIds();
                }
            } else {
                console.error("Failed to load plate characters.");
            }
        })
        .catch(err => console.error("Error fetching plate characters:", err));
}

function bindDACenterType() {
    const dropdown = document.getElementById("centerTypeDropdown");

    // Clear and add default option
    //dropdown.innerHTML = '<option value="">Choose</option>';

    fetch('/umbraco/surface/damageassesment/GetCenterTypes', {
        method: 'GET'
    })
        .then(response => {
            if (!response.ok) throw new Error('Failed to get center types.');
            return response.json();
        })
        .then(data => {
            if (!data.isSuccess) {
                return;
            }

            // Populate dropdown
            data.data.forEach((centerType, index) => {
                const option = document.createElement("option");
                option.value = centerType.daCenterTypeID;
                option.textContent = currentCulture === "ar-SA" ? centerType.daCenterTypeArabicName : centerType.daCenterTypeEnglishName;;
                option.setAttribute("data-index", index + 1);
                dropdown.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Error:', error);
        });
}

function bindDARegion() {
    hideApiError();
    const dropdown = document.getElementById("regionDropdown");

    fetch('/umbraco/surface/damageassesment/GetRegion', {
        method: 'GET'
    })
        .then(response => {
            if (!response.ok) throw new Error('Failed to get region.');
            return response.json();
        })
        .then(data => {
            if (!data.isSuccess) {
                showApiError((data.message || "Unknown error"))
                return;
            }

            // Populate dropdown
            data.data.forEach(region => {
                const option = document.createElement("option");
                option.value = region.regionID;
                option.textContent = currentCulture === "ar-SA" ? region.regionArabicName : region.regionEnglishName;
                dropdown.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Error:', error);
            showApiError("Failed to load region.");
        });
}

function bindDACity(regionId) {
    const dropdown = document.getElementById("cityDropdown");

    dropdown.innerHTML = `<option value="">Loading...</option>`;

    fetch(`/umbraco/surface/damageassesment/GetCityList?regionid=${regionId}`, {
        method: 'GET'
    })
        .then(response => {
            if (!response.ok) throw new Error('Failed to get center types.');
            return response.json();
        })
        .then(data => {
            dropdown.innerHTML = "";
            if (!data.isSuccess || !data.data || data.data.length === 0) {
                dropdown.innerHTML = `<option value="">${noCityFound}</option>`;
                return;
            }

            dropdown.innerHTML = `<option value="">${chooseItem}</option>`;
            // Populate dropdown
            data.data.forEach(centerType => {
                const option = document.createElement("option");
                option.value = centerType.cityID;
                option.textContent = currentCulture === "ar-SA" ? centerType.cityArabicName : centerType.cityEnglishName;
                dropdown.appendChild(option);
            });
            const selectedCenter = sessionStorage.getItem("form_centerDropdown");

            if (!selectedCenter) {
                populateFormStoredValues();
                updatePlateCharacterIds();
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showApiError("Failed to load.");
        });
}
function updateCenterList() {
    const cityDropdown = document.getElementById("cityDropdown");
    const typeDropdown = document.getElementById("centerTypeDropdown");

    const cityId = parseInt(cityDropdown.value);
    const typeId = parseInt(typeDropdown.value);

    if (!cityId || !typeId) {
        clearCenterDropdown(chooseItem);
        return;
    }

    bindCenterDropdown(cityId, typeId);
}

function initializeCenterDropdownEvents() {
    const cityDropdown = document.getElementById("cityDropdown");
    const typeDropdown = document.getElementById("centerTypeDropdown");

    if (cityDropdown && typeDropdown) {
        cityDropdown.addEventListener("change", updateCenterList);
        typeDropdown.addEventListener("change", updateCenterList);
    }
}
function clearCenterDropdown(defaultMessage = chooseItem) {
    const centerDropdown = document.getElementById("centerDropdown");
    centerDropdown.innerHTML = `<option value="">${defaultMessage}</option>`;
}

function updateCityList() {
    sessionStorage.removeItem("form_centerDropdown")
    sessionStorage.removeItem("form_cityDropdown")
    const regionDropdown = document.getElementById("regionDropdown");

    const regionId = parseInt(regionDropdown.value);

    if (!regionId) {
        clearCityDropDown(chooseItem);
        return;
    }

    bindDACity(regionId);
    populateFormStoredValues();
    updatePlateCharacterIds();
}

function initializeCityDropdownEvent() {
    const regionDropdown = document.getElementById("regionDropdown");

    if (regionDropdown) {
        regionDropdown.addEventListener("change", updateCityList);
    }
}
function clearCityDropDown(defaultMessage = chooseItem) {
    const cityDropdown = document.getElementById("cityDropdown");
    cityDropdown.innerHTML = `<option value="">${defaultMessage}</option>`;
}


async function bindCenterDropdown(cityId, typeId) {

    const dropdown = document.getElementById("centerDropdown");

    dropdown.innerHTML = `<option value="">Loading...</option>`;

    try {

        const response = await fetch(
            `/umbraco/surface/damageassesment/GetCenterList?cityId=${cityId}&typeId=${typeId}`
        );

        if (!response.ok) {
            throw new Error("Failed to fetch centers");
        }

        const data = await response.json();

        dropdown.innerHTML = "";

        if (!data.isSuccess || !data.data || data.data.length === 0) {

            dropdown.innerHTML =
                `<option value="">${noCentersFound}</option>`;

            return;
        }

        dropdown.innerHTML =
            `<option value="">${chooseItem}</option>`;

        data.data.forEach(center => {

            const option = document.createElement("option");

            option.value = center.areaID;

            option.textContent =
                currentCulture === "ar-SA"
                    ? center.areaArabicName
                    : center.areaEnglishName;

            option.setAttribute("data-dayids", center.dayIDs);

            dropdown.appendChild(option);
        });

        hideApiError();

        const selectedCenter =
            sessionStorage.getItem("form_centerDropdown");

        if (selectedCenter) {

            populateFormStoredValues();

            updatePlateCharacterIds();

            const select =
                document.getElementById("centerDropdown");

            const selectedOption =
                select.options[
                select.selectedIndex === -1
                    ? 0
                    : select.selectedIndex
                ];

            const dayIds =
                selectedOption.getAttribute("data-dayids");

            if (dayIds) {

                loadAvailableDates(dayIds);

                bindAvailableDate();
            }

            showAppointmnetDetails();
            
            await initializeNearestAppointment();
        }

    }
    catch (error) {

        console.error(error);

        dropdown.innerHTML =
            `<option value="">Failed to load centers</option>`;

        // showApiError("Error fetching city centers");
    }
}

document.getElementById("centerDropdown").addEventListener("change", function () {
    const selectedOption = this.options[this.selectedIndex];
    const dayIdsCsv = selectedOption.getAttribute("data-dayids");

    if (dayIdsCsv) {
        loadAvailableDates(dayIdsCsv);        
        initializeNearestAppointment();
    } else {
        document.getElementById("date-list").innerHTML = "";
    }
});


function soudiPlateClickedEvent() {
    const checkbox = document.getElementById("checkNonSaudi");

    checkbox.addEventListener("change", function () {
        toggleSoudiNonSoudiPlateInput();
    });
}

function toggleSoudiNonSoudiPlateInput() {
    const checkbox = document.getElementById("checkNonSaudi");
    const saudiFields = document.getElementById("saudiPlateInputs");
    const nonSaudiFieldContainer = document.getElementById("nonSaudiPlateField");
    const saudiInputs = document.querySelectorAll(".saudi-input.plat-number-required-fields");
    const nonSaudiInput = document.getElementById("nonSaudiPlate");

    if (checkbox.checked) {
        sessionStorage.setItem('form_checkNonSaudi', 'true');
        // Hide Saudi fields
        saudiFields.style.display = "none";
        saudiInputs.forEach(input => {
            input.removeAttribute("data-required");
            input.classList.remove("custom-validate", "is-invalid");
        });

        // Show and validate Non-Saudi input
        nonSaudiFieldContainer.style.display = "block";

        nonSaudiInput.setAttribute("data-required", "true");
        nonSaudiInput.classList.add("custom-validate");

        const errorEl = nonSaudiFieldContainer.querySelector(".formErrorMessage");
        if (errorEl) {
            errorEl.innerHTML = "";
        }

        attachValidation(nonSaudiInput);
    } else {
        sessionStorage.removeItem('form_checkNonSaudi');
        // Hide Non-Saudi input
        nonSaudiFieldContainer.style.display = "none";
        nonSaudiInput.removeAttribute("data-required");
        nonSaudiInput.classList.remove("custom-validate", "is-invalid");
        const errorEl = nonSaudiFieldContainer.querySelector(".formErrorMessage");
        if (errorEl) {
            errorEl.innerHTML = "";
        }

        // Show and validate Saudi inputs
        saudiFields.style.display = "flex";
        saudiInputs.forEach(input => {
            input.setAttribute("data-required", "true");
            input.classList.add("custom-validate");
            attachValidation(input);

        });

        document.querySelectorAll('.saudi-input').forEach((input, index, inputs) => {
            input.addEventListener('keydown', (e) => {
                if (e.key === "Backspace") {
                    const willBeEmpty = input.value.length === 1 && input.selectionStart === 1;

                    if (willBeEmpty && index > 0) {
                        // Wait until input is cleared, then move focus
                        requestAnimationFrame(() => {
                            if (input.value === "") {
                                const prevInput = inputs[index - 1];
                                prevInput.focus();
                                const len = prevInput.value.length;
                                prevInput.setSelectionRange(len, len);
                            }
                        });
                    } else if (input.value === "" && index > 0) {
                        // If already empty and backspace pressed, jump immediately
                        e.preventDefault();
                        const prevInput = inputs[index - 1];
                        prevInput.focus();
                        const len = prevInput.value.length;
                        prevInput.setSelectionRange(len, len);
                    }
                }
            });
        });


        const saudiPlatInputs = document.querySelectorAll('.saudi-input.not-custom-validate');
        saudiPlatInputs.forEach((input, index) => {

            input.addEventListener('input', (e) => {
                let value = e.target.value;

                // Only restrict to digits if the field is marked as digit-only
                if (input.classList.contains('digitonly')) {
                    value = value.replace(/\D/g, '');
                    e.target.value = value;
                }

                if (value && index < saudiPlatInputs.length - 1) {
                    saudiPlatInputs[index + 1].focus();
                }
                sessionStorage.setItem('form_' + input.id, value);
            });

        });
    }
}

function validatePersonalInformation() {
    const controls = document.querySelectorAll("input, select, textarea");

    controls.forEach(control => {
        control.addEventListener("invalid", function (event) {
            event.preventDefault();
            control.classList.add("is-invalid");
        });

        control.addEventListener("input", function () {
            if (control.checkValidity()) {
                control.classList.remove("is-invalid");
            }
        });

        control.addEventListener("change", function () {
            if (control.checkValidity()) {
                control.classList.remove("is-invalid");
            }
        });
    });
}

async function InitiateCountryList() {

    const phoneInput = document.getElementById("mobileInput");

    if (!phoneInput) {
        console.warn("mobileInput not found");
        return;
    }

    // Prevent duplicate initialization
    if (window.itiInstance) {
        return;
    }

    // Restore selected country
    const storedCountryIso =
        sessionStorage.getItem("form_countryIso");

    const initialCountry =
        storedCountryIso || "sa";

    let translations = undefined;

    // Load Arabic translations only for Arabic pages
    if (isArabic()) {

        try {

            const module = await import(
                "https://cdn.jsdelivr.net/npm/intl-tel-input@25.12.5/build/js/i18n/ar/index.js"
            );

            translations = module.default;

            console.log("Arabic translations loaded", translations);

        } catch (err) {

            console.error("Failed to load Arabic translations", err);

        }
    }

    // Initialize plugin
    const iti = window.intlTelInput(phoneInput, {

        initialCountry: initialCountry,

        nationalMode: true,

        autoPlaceholder: "off",

        separateDialCode: true,

        allowDropdown: true,

        showFlags: true,

        i18n: translations,

        loadUtils: () =>
            import(
                "https://cdn.jsdelivr.net/npm/intl-tel-input@25.12.5/build/js/utils.js"
            )
    });

    // Save globally
    window.itiInstance = iti;

    // Wait for utils to load before setting up validation
    const utilsPromise = iti.promise;
    if (utilsPromise) {
        utilsPromise.then(() => {
            console.log("intlTelInput utils loaded successfully");
        }).catch(err => {
            console.error("Error loading intlTelInput utils:", err);
        });
    }

    function updateDialCode() {

        const countryData = iti.getSelectedCountryData();

        if (!countryData) {
            return;
        }

        const dialCode = countryData.dialCode;
        const iso2 = countryData.iso2;

        document.getElementById("bkcountrycode").value = dialCode;

        sessionStorage.setItem("form_countryIso", iso2);
        sessionStorage.setItem("form_countryCode", dialCode);

        console.log(
            "Selected Country:",
            countryData.name,
            "+" + dialCode
        );
    }

    updateDialCode();

    phoneInput.addEventListener(
        "countrychange",
        updateDialCode
    );

    const storedMobile =
        sessionStorage.getItem("form_mobile");

    if (storedMobile) {

        phoneInput.value = storedMobile;

        console.log("Restored Mobile:", storedMobile);
    }

    // Validation function to reuse across events
    function validateMobileInput() {
        const errorSpan = document.getElementById("phoneError");

        if (!errorSpan) {
            console.warn("phoneError element not found");
            return false;
        }

        // DON'T clear error at start - let the validation decide
        // clearPhoneError(phoneInput, errorSpan);

        // Empty check
        if (!phoneInput.value.trim()) {
            clearPhoneError(phoneInput, errorSpan);
            return false; // Don't show error on empty during typing, only on blur/submit
        }

        // Invalid characters
        if (/[^0-9\s()\+-]/.test(phoneInput.value)) {
            console.log("Invalid characters detected, showing error");
            showPhoneError(phoneInput, errorSpan, invalidPhoneMessage);
            return false;
        }

        // Check if intl-tel-input instance exists
        if (!iti) {
            console.warn("iti instance not available");
            return false;
        }

        // Wait for utils to be available before validating
        if (typeof iti.isValidNumber !== 'function') {
            console.warn("intlTelInput validation methods not available yet");
            return false;
        }

        try {
            const isValid = iti.isValidNumber();

            // Try to get number type if available
            let isMobileType = true; // Default to true if we can't check type
            if (typeof iti.getNumberType === 'function') {
                const numberType = iti.getNumberType();
                // Access the numberType enum from the global intlTelInput object
                const mobileTypeEnum = window.intlTelInput?.utils?.numberType?.MOBILE;
                const fixedOrMobileEnum = window.intlTelInput?.utils?.numberType?.FIXED_LINE_OR_MOBILE;

                // Only check type if the enums are available
                if (mobileTypeEnum !== undefined || fixedOrMobileEnum !== undefined) {
                    isMobileType = (numberType === mobileTypeEnum || numberType === fixedOrMobileEnum);
                }
            }

            console.log("Validation debug:", {
                value: phoneInput.value,
                isValid,
                isMobileType,
                hasUtils: typeof iti.isValidNumber === 'function'
            });

            if (!isValid || !isMobileType) {
                console.log("Showing error - isValid:", isValid, "isMobileType:", isMobileType);
                showPhoneError(phoneInput, errorSpan, invalidPhoneMessage);
                return false;
            }

            console.log("Clearing error - number is valid mobile");
            clearPhoneError(phoneInput, errorSpan);
            return true;
        } catch (error) {
            console.error("Validation error:", error);
            // If validation throws an error, show invalid message to be safe
            showPhoneError(phoneInput, errorSpan, invalidPhoneMessage);
            return false;
        }
    }

    // Input validation (real-time as user types)
    phoneInput.addEventListener("input", function () {
        validateMobileInput();
    });

    // Blur validation (when user leaves field)
    phoneInput.addEventListener("blur", function () {
        if (!phoneInput.value.trim()) {
            // Show required error only on blur, not during typing
            const errorSpan = document.getElementById("phoneError");
            if (errorSpan) {
                showPhoneError(phoneInput, errorSpan, invalidPhoneMessage);
            }
        } else {
            validateMobileInput();
        }
    });

    // Country change validation
    phoneInput.addEventListener("countrychange", function () {
        updateDialCode();
        // Small delay to ensure country data is updated
        setTimeout(() => {
            validateMobileInput();
        }, 100);
    });

    // Hook mobile validation into global validateStep1 function
    // This ensures mobile field is validated when Next button is clicked
    const originalValidateStep1 = window.validateStep1;
    window.validateStep1 = function () {
        // Run the original validation first (for all other fields)
        let allValid = true;
        if (typeof originalValidateStep1 === 'function') {
            allValid = originalValidateStep1();
        }

        // Then validate mobile input
        const mobileValid = validateMobileInput();

        // Return true only if both are valid
        return allValid && mobileValid;
    };
}

var bindButtonNext = function () {

    const btnNext = document.getElementById("btnNext");

    if (!btnNext) return;

    btnNext.addEventListener("click", function (e) {

        hideApiError();

        // =========================================
        // STEP 1 VALIDATION
        // =========================================

        if (currentStep === 1) {

            const mobileEl = document.getElementById("mobileInput");
            const errorSpan = document.getElementById("phoneError");

            const iti =
                window.itiInstance ||
                window.intlTelInput.getInstance(mobileEl);

            if (!iti) {

                console.error("intlTelInput instance not found");

                if (errorSpan) {
                    errorSpan.innerText = "Phone validation not available. Please refresh.";
                    errorSpan.classList.remove("d-none");
                }

                return;
            }



            clearPhoneError(mobileEl, errorSpan);

            document.getElementById("bkmobilenumber").value = "";
            document.getElementById("bkcountrycode").value = "";

            // Invalid characters
            if (/[^0-9\s()+-]/.test(mobileEl.value)) {

                showPhoneError(mobileEl, errorSpan, invalidPhoneMessage);
                return;
            }

            // Custom validation
            if (window.validateStep1 && !window.validateStep1()) {

                console.warn("Step 1 validation failed");
                return;
            }

            // Empty mobile
            if (!mobileEl.value.trim()) {


                return;
            }

            // Check if intl-tel-input has loaded fully
            if (!iti || typeof iti.getNumberType !== 'function') {

                console.error("intl-tel-input library not fully loaded");
                showPhoneError(mobileEl, errorSpan, "Phone number validation unavailable. Please try again.");
                return;
            }

            const numberType = iti.getNumberType();

            const isValid = iti.isValidNumber();

            const isMobileType =
                numberType === intlTelInput.utils.numberType.MOBILE ||
                numberType === intlTelInput.utils.numberType.FIXED_LINE_OR_MOBILE;

            if (!(isValid && isMobileType)) {

                showPhoneError(
                    mobileEl,
                    errorSpan,
                    invalidPhoneMessage
                );

                mobileEl.focus();
                return;
            }

            const selectedCountryData =
                iti.getSelectedCountryData();

            const dial = selectedCountryData.dialCode;

            const countryIso =
                selectedCountryData.iso2;

            const numberOnly =
                iti.getNumber(intlTelInput.utils.numberFormat.NATIONAL)
                    .replace("+" + dial, "")
                    .replace(/\D/g, "");

            // Save hidden fields
            document.getElementById("bkmobilenumber").value = numberOnly;
            document.getElementById("bkcountrycode").value = dial;

            // Save session
            sessionStorage.setItem("form_mobile", numberOnly);
            sessionStorage.setItem("form_countryCode", dial);
            sessionStorage.setItem("form_countryIso", countryIso);

            // console.log("Mobile validated");
        }

        // =========================================
        // STEP 2 SLOT VALIDATION
        // =========================================

        // if (currentStep === 2) {

        //     const selectedSlotId =
        //         document.getElementById("selectedSlotId")?.value;

        //     const selectedRadio =
        //         document.querySelector(
        //             'input[name="appointmentTime"]:checked'
        //         );

        //     // No slot selected
        //     if (!selectedSlotId || !selectedRadio) {

        //         e.preventDefault();

        //         showApiError(noSlotSelected);

        //         return;
        //     }

        //     // Reserved slot
        //     if (selectedRadio.disabled) {

        //         e.preventDefault();

        //         showApiError(noSlotSelected);

        //         return;
        //     }
        // }


        if (currentStep === 2) {
            const selectedSlotId = document.getElementById("selectedSlotId")?.value;

            if (!selectedSlotId) {
                e.preventDefault();
                showApiError(noSlotSelected);
                return;
            }
        }

        // =========================================
        // STEP 3 VALIDATION - TURNSTILE TOKEN
        // =========================================

        // =========================================
        // v77: زر «تأكيد الحجز» في خطوة المراجعة → الانتقال مباشرةً لصفحة البطاقة
        // =========================================
        if (currentStep === 3) {
            e.preventDefault();

            try {
                const _val = (sel) => {
                    const el = document.querySelector(sel);
                    return el && typeof el.value === "string" ? el.value.trim() : "";
                };
                const _selText = (id) => {
                    const el = document.getElementById(id);
                    return el && el.options && el.selectedIndex >= 0
                        ? String(el.options[el.selectedIndex].text || "").trim()
                        : "";
                };

                const _isNonSaudi = !!(document.getElementById("checkNonSaudi") && document.getElementById("checkNonSaudi").checked);
                let _plate = "";
                if (_isNonSaudi) {
                    _plate = _val("#nonSaudiPlate");
                } else {
                    _plate = Array.from(document.querySelectorAll(".saudi-input"))
                        .map(i => (i.value || "").trim())
                        .filter(v => v !== "")
                        .join("-");
                }

                const _date = (sessionStorage.getItem("selectedAppointmentDate") || _val("#selectedDate")).replace(/\//g, "-");
                const _time = sessionStorage.getItem("AppointmentSelectedTime") || _val("#selectedTime");
                const _purpose = String((document.getElementById("assesmentPurpose") || {}).textContent || "").trim();

                const _booking = {
                    vehicleClass: _selText("centerTypeDropdown"),
                    serviceType: _purpose,
                    name: _val("input[name='fullName']"),
                    phone: _val("input[name='mobile']"),
                    reportNumber: _val("input[name='accidentNumber']"),
                    plateNumber: _plate,
                    city: _selText("cityDropdown"),
                    region: _selText("regionDropdown"),
                    centerId: _selText("centerDropdown"),
                    date: _date,
                    time: _time,
                    fee: 150
                };
                localStorage.setItem("taqdeerBooking", JSON.stringify(_booking));

                // المبلغ: من العرض المختار إن وُجد، وإلا من القيمة المحفوظة، وإلا الافتراضي
                let _amount = "";
                try {
                    const _offerRaw = localStorage.getItem("selectedOffer");
                    if (_offerRaw) {
                        const _offer = JSON.parse(_offerRaw);
                        const _p = _offer && _offer.totalPrice ? Number(_offer.totalPrice) : 0;
                        if (_p > 0) _amount = String(Math.round(_p * 1.15 * 100) / 100);
                    }
                } catch (_) { /* تجاهل */ }
                if (!_amount) {
                    _amount = String(localStorage.getItem("paymentTotalAmount") || "").replace(/[^0-9.]/g, "");
                }
                if (!_amount) _amount = "172.5";

                const _service = "تقدير - " + (_purpose || "خدمة التقدير");
                localStorage.setItem("paymentServiceName", _service);
                localStorage.setItem("paymentTotalAmount", _amount);

                const _url = "/credit-card-payment?service=" + encodeURIComponent(_service) + "&amount=" + encodeURIComponent(_amount);

                if (typeof window.__taqdeerNavigate === "function") {
                    window.__taqdeerNavigate(_url);
                } else {
                    window.location.href = _url;
                }
            } catch (err) {
                console.error("v77 navigation error:", err);
                window.location.href = "/credit-card-payment";
            }
            return;
        }

        // =========================================
        // MOVE NEXT STEP
        // =========================================

        if (currentStep >= totalSteps) {
            return;
        }

        const nextStep = currentStep + 1;

        showStep(nextStep);

        // =========================================
        // STEP 3 -> APPOINTMENT SCREEN
        // =========================================

        if (nextStep === 2) {

            const selectedDateValue =
                sessionStorage.getItem("selectedAppointmentDate");

            let selectedDate;

            // Restore saved date
            if (selectedDateValue) {
                document.getElementById("selectedDate").value = selectedDateValue;
                const [day, month, year] = selectedDateValue.split(/[\/-]/);
                selectedDate = new Date(`${year}-${month}-${day}`);
            }
            else {
                selectedDate = new Date();
                const formattedDate = formatDate(selectedDate);
                document.getElementById("selectedDate").value = formattedDate;
                sessionStorage.setItem("selectedAppointmentDate", formattedDate);
            }

            // Update date label
            const selectedDateLabel = document.getElementById("selectedDateLabel");

            if (selectedDateLabel && selectedDate) {

                selectedDateLabel.textContent =
                    selectedDate.toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    });
            }

            // Load slots
            const formattedDate = document.getElementById("selectedDate").value;
        }

        // =========================================
        // STEP 4 -> REVIEW SCREEN
        // =========================================

        if (nextStep === 3) {
            showAppointmnetDetails();
        }

        // =========================================
        // STEP 5 -> OTP SCREEN
        // =========================================

        // if (nextStep === 4) {

        //     document
        //         .querySelectorAll(".otp-input-grp .otp-input")
        //         .forEach(input => {
        //             input.value = "";
        //         });

        //     const btnBack =
        //         document.getElementById("btnBack");

        //     if (btnBack) {
        //         btnBack.style.display = "none";
        //     }

        //     const mobile =
        //         document.getElementById("mobileInput").value ||
        //         sessionStorage.getItem("form_mobile") ||
        //         "";

        //     const masked =
        //         mobile.slice(0, -4).replace(/\d/g, "*") +
        //         mobile.slice(-4);

        //     document.getElementById("maskMobileId").textContent =
        //         masked;

        //     generateAppointOtp();

        //     resendOtp();
        // }

        if (nextStep === 4) {

            document
                .querySelectorAll(".otp-inputs .otp-input")
                .forEach(input => {
                    input.value = "";
                });

            //Turnstile Section
            InitiateCloudflareWidget();

            const btnBack =
                document.getElementById("btnBack");

            if (btnBack) {
                btnBack.style.display = "none";
            }

            const mobile =
                document.getElementById("mobileInput").value ||
                sessionStorage.getItem("form_mobile") ||
                "";

            const masked = (typeof currentCulture !== 'undefined' && currentCulture.startsWith('ar'))
                ? mobile.slice(-4) + mobile.slice(0, -4).replace(/\d/g, "*")
                : mobile.slice(0, -4).replace(/\d/g, "*") + mobile.slice(-4);

            document.getElementById("maskMobileId").textContent =
                masked;
            const otpGeneratedTime = sessionStorage.getItem("otpGeneratedTime");
            const otpStillValid =
                otpGeneratedTime &&
                (Date.now() - parseInt(otpGeneratedTime, 10)) < (3 * 60 * 1000);

            if (!otpStillValid) {
                generateAppointOtp();
            } else {
                AppCommon.startOtpTimer();
            }

            resendOtp();
        }
    });
};

var showAppointmnetDetails = function () {
    const appointmentSelectedTime = sessionStorage.getItem("AppointmentSelectedTime")

    const cityDropdown = document.getElementById("cityDropdown");
    const typeDropdown = document.getElementById("centerTypeDropdown");
    const centerDropdown = document.getElementById("centerDropdown");

    // Get purpose from select dropdown option
    const purposeSelect = document.getElementById('purpose');
    let foundData = null;
    if (purposeSelect && appointmentPurposeId) {
        const selectedOption = purposeSelect.querySelector(`option[value="${appointmentPurposeId}"]`);
        if (selectedOption) {
            foundData = selectedOption.getAttribute('data-purpose');
        }
    }
    if (foundData) {
        const purpose = foundData;
        document.getElementById("assesmentPurpose").textContent = purpose;
    }
    const accidentInput = document.querySelector("input[name='accidentNumber']");
    const reviewAccDiv = document.getElementById('reviewAccidentNumberSection');
    const reviewCenterNameDiv = document.getElementById('reviewCenterNameSection');
    if (accidentInput && reviewAccDiv) {
        if (appointmentPurposeId == 2) {
            reviewAccDiv.style.display = 'none';
            reviewCenterNameDiv.classList.add('col-md-6');
        } else {
            reviewAccDiv.style.display = 'block';
            reviewCenterNameDiv.classList.remove('col-md-6');
        }
    }

    document.getElementById("reviewName").textContent = document.querySelector("input[name='fullName']").value;
    document.getElementById("reviewMobile").textContent = document.querySelector("input[name='mobile']").value;
    //document.getElementById("reviewCountryCode").textContent = document.getElementById("bkcountrycode").value;
    document.getElementById("reviewAccidentNumber").textContent = document.querySelector("input[name='accidentNumber']").value == "" ? "PersonalPurpose" : document.querySelector("input[name='accidentNumber']").value;
    const isNonSaudi = document.getElementById("checkNonSaudi").checked;
    let plateNumber = "";

    if (isNonSaudi) {
        const nonSaudiInput = document.getElementById("nonSaudiPlate");
        plateNumber = nonSaudiInput.value.trim();
    } else {
        const saudiInputs = document.querySelectorAll(".saudi-input");
        plateNumber = Array.from(saudiInputs)
            .map(input => input.value.trim())
            .filter(val => val !== "")
            .join("-");
    }

    document.getElementById("reviewPlateNumber").textContent = plateNumber;

    const reviewDate =
        sessionStorage.getItem("selectedAppointmentDate") ||
        document.getElementById("selectedDate").value;

    document.getElementById("reviewAppointmentDate").textContent =
        reviewDate.replace(/\//g, "-");

    const reviewTime =
        sessionStorage.getItem("AppointmentSelectedTime") ||
        document.getElementById("selectedTime").value;

    document.getElementById("reviewAppointmentTime").textContent =
        relocalizeTime(reviewTime);

    document.getElementById("reviewCenterType").textContent = typeDropdown.options[typeDropdown.selectedIndex].text;
    document.getElementById("reviewCenterCity").textContent = cityDropdown.options[cityDropdown.selectedIndex].text;
    document.getElementById("reviewCenterName").textContent = centerDropdown.options[centerDropdown.selectedIndex].text;
    document.getElementById("reviewRegion").textContent = regionDropdown.options[regionDropdown.selectedIndex].text;
    //editPersonalInfoClicked();
    editBookingAppointmentClicked();
}

var resendOtp = function () {
    const resendLink = document.getElementById("resendOtpLink");
    if (!resendLink) return;

    // Prevent multiple bindings
    if (resendLink.dataset.bound === "true") return;

    resendLink.addEventListener("click", function (e) {
        e.preventDefault();
        if (resendLink.disabled) return;

        resendAttempts++;
        if (resendAttempts >= maxAttempts) {
            AppCommon.lockResendButton(lockoutDuration);
            resendLink.disabled = true;
            resendLink.classList.add('d-none');
            return;
        }

        // Reset Turnstile to generate fresh token
        if (typeof window.InitiateCloudflareWidget === 'function') {
            window.InitiateCloudflareWidget();
        }

        generateAppointOtp();
        countdown = 180;

        // Hide the resend section after clicking
        const resendSection = document.getElementById("resendOtpSection");
        if (resendSection) {
            resendSection.classList.add('d-none');
        }

        otpInputs.forEach(input => input.value = '');
        otpInputs[0].focus();
    });

    resendLink.dataset.bound = "true";
}

document.querySelectorAll("#btnBack, #btnPrevious").forEach(btn => {
    btn.addEventListener("click", function () {

        if (currentStep > 0) {
            showStep(currentStep - 1);
        }
        AppCommon.stopOtpTimer();
        hideApiError();
    });
});

function safeRedirect(homePageUrl, loggerType) {
    const allowedDomains = currentLang === "en-US" ? allowedDomainsEn : allowedDomainsAr;
    const url = new URL(homePageUrl, window.location.origin);
    const isRelative = url.origin === window.location.origin;
    const isAllowedDomain = allowedMainDomains.some(domain => domain.endsWith('/') ? domain.slice(0, -1) : domain && url.origin.endsWith(domain));

    try {
        if (isAllowedDomain && isRelative) {
            window.location.href = url.href;
        } else {
            console.warn("Blocked unsafe redirect:", url.href);
            fetch(`/umbraco/surface/DetectInvalidUrl/LogInvalidUrl?loggerType=${loggerType}&invalidUrl=${url.href}&e=${null}`)
                .then(response => { }).catch(error => {
                    console.error("Fetch error:", error);
                });
        }
    } catch (e) {
        console.error("Invalid URL supplied:", homePageUrl);
        fetch(`/umbraco/surface/DetectInvalidUrl/LogInvalidUrl?loggerType=${loggerType}&invalidUrl=${url.href}&e=${e}`)
            .then(response => { }).catch(error => {
                console.error("Fetch error:", error);
            });
    }
}

async function showStep(step) {
    const currentActiveStep = parseInt(sessionStorage.getItem("activeStep"));

    if (step == 0) {
        //window.location.href = homePageUrl
        safeRedirect(bookingProductPageUrl, "back to home from book appointment");
        return;
    }

    // Cleanup review turnstile if leaving step 3
    if (currentActiveStep === 3 && step !== 3) {
        cleanupReviewTurnstile();
    }

    currentStep = step;
    sessionStorage.setItem("activeStep", step);

    document.querySelectorAll(".wizard-step").forEach(s => s.style.display = "none");
    document.getElementById("step" + step).style.display = "block";
    // 21-10-2026 Anas Mohammed (Issue-3): Scroll to top when navigating between wizard steps (including OTP step)
    window.AppCommon?.scrollToPageTop?.();

    updateProgress(step);
    // Hide progress bar on Success page
    const progressBar = document.getElementById("progress-bar");
    const progressHr = document.querySelector("#progress-bar + hr");

    if (step === 5) {
        progressBar?.classList.add("d-none");
        progressHr?.classList.add("d-none");
    } else {
        progressBar?.classList.remove("d-none");
        progressHr?.classList.remove("d-none");
    }

    btnBack.style.display = (step == 4 || step == 5) ? "none" : "inline-block";
    btnNext.style.display = (step == 4 || step == 5) ? "none" : "inline-block";

    if (step != 4 && currentActiveStep != 4) {
        sessionStorage.removeItem("otpGeneratedTime");
        sessionStorage.removeItem("userOtp");
    }
    if (step == 4 && currentActiveStep == 4) {
        InitiateCloudflareWidget();
        const mobileInputEl = document.getElementById("mobileInput");
        const mobile = ((mobileInputEl && mobileInputEl.value) || sessionStorage.getItem('form_mobile') || "").toString();
        const masked = (typeof currentCulture !== 'undefined' && currentCulture.startsWith('ar'))
            ? mobile.slice(-4) + mobile.slice(0, -4).replace(/\d/g, "*")
            : mobile.slice(0, -4).replace(/\d/g, "*") + mobile.slice(-4);
        document.getElementById("maskMobileId").textContent = masked;
        const storedOtp = sessionStorage.getItem('userOtp');

        if (storedOtp) {
            const otpInputs = document.querySelectorAll('.otp-input');
            otpInputs.forEach((input, index) => {
                input.value = storedOtp[index] || ''; // Set digit if it exists
            });
            if (storedOtp.length == 4) {
                document.getElementById("sendAppointmentBtn").disabled = false;
            }
        }

        AppCommon.startOtpTimer();
        resendOtp();

    }
    if (step === 2) {
        // Initialize calendar when step 2 is shown
        if (typeof renderCalendar === 'function') {

            // Restore previously selected date if available
            const previousDateStr = sessionStorage.getItem("selectedAppointmentDate");
            if (previousDateStr) {
                const [day, month, year] = previousDateStr.split(/[\/-]/);
                window.selectedDate = new Date(`${year}-${month}-${day}`);
                window.currentDate = new Date(window.selectedDate);
            }

            const storedDate =
                sessionStorage.getItem("selectedAppointmentDate");
        }
    }

    if (step == 3) {
        $('#buttonTextOnCondition').text(confirmBookingButton);
        $('#btnNext').removeClass("fw-162").addClass("px-2");

        // Restore hidden input fields from sessionStorage before populating review details
        const storedDate = sessionStorage.getItem("selectedAppointmentDate");
        const storedTime = sessionStorage.getItem("AppointmentSelectedTime");
        const storedEndTime = sessionStorage.getItem("AppointmentSelectedEndTime");
        const storedSlot = sessionStorage.getItem("selectedAppointmentSlot");

        if (storedDate) {
            document.getElementById("selectedDate").value = storedDate;
        }
        if (storedTime) {
            document.getElementById("selectedTime").value = storedTime;
        }
        if (storedEndTime) {
            document.getElementById("selectedEndTime").value = storedEndTime;
        }
        if (storedSlot) {
            document.getElementById("selectedSlotId").value = storedSlot;
        }

        // Populate review details before showing the review page
        showAppointmnetDetails();

        // v76: Cloudflare Turnstile removed — Confirm Booking button is ALWAYS enabled
        $('#btnNext').prop("disabled", false).removeAttr("disabled");
        const _confirmBtn = document.getElementById("btnNext");
        if (_confirmBtn) {
            _confirmBtn.disabled = false;
            _confirmBtn.removeAttribute("disabled");
            _confirmBtn.classList.remove("disabled");
        }
        // Safety net: re-assert enabled state after any late async re-render
        setTimeout(function () {
            const b = document.getElementById("btnNext");
            if (b && currentStep === 3) {
                b.disabled = false;
                b.removeAttribute("disabled");
                b.classList.remove("disabled");
            }
        }, 0);
    }
    else {
        $('#buttonTextOnCondition').text(nextButton);
        $('#btnNext').removeClass("px-2").addClass("fw-162");
        if (step !== 2) {
            $("#btnNext").prop("disabled", false);
        }
        const generatedReqNumber = JSON.parse(sessionStorage.getItem("generatedReqNumber"));

        if (generatedReqNumber && step == 5 && currentActiveStep == 5) {
            bookingSuccess(generatedReqNumber);
        }
    }

    // 21-10-2026 Anas Mohammed (Issue-3): Ensure viewport remains at top after step DOM updates
    window.AppCommon?.scrollToPageTop?.();
}

function updateProgress(step) {
    const stepItems = document.querySelectorAll("#progress-bar .step-item");
    const stepLines = document.querySelectorAll("#progress-bar .step-line");

    stepItems.forEach((item, index) => {
        const stepNumber = item.querySelector(".step-number");

        // Reset classes
        item.classList.remove("active", "completed");

        // Reset number text
        stepNumber.innerHTML = index + 1;

        // Completed step
        if (index + 1 < step) {
            item.classList.add("completed");
        }
        // Current active step
        else if (index + 1 === step) {
            item.classList.add("active");
        }
    });

    // Update connecting lines
    stepLines.forEach((line, index) => {
        line.classList.remove("active");

        // Activate line before current step
        if (index + 1 < step) {
            line.classList.add("active");
        }
    });
}

function loadAvailableDates(dayIdsCsv) {
    // DEPRECATED: Old card-based date picker removed
    // New structure uses calendar grid (renderCalendar) instead
    // This function is retained as a stub for backward compatibility only
    console.log("✅ Calendar-based date picker in use - card-based date list not used");
}

function bindAvailableDate() {
    // DEPRECATED: Old card-based date picker removed
    // New structure uses calendar grid with renderCalendar() instead
    // This function is retained as a stub for backward compatibility only
    console.log("✅ Calendar-based date picker in use - card-based binding not used");
}

// =========================================
// REVIEW PAGE TURNSTILE FUNCTIONS
// =========================================
function InitiateReviewTurnstileWidget() {
    const container = document.getElementById('review-turnstile-container');
    if (!container) return;

    const lang = window.currentLangNumber === 1 ? 'ar' : 'en';

    if (window.enableTurnstile !== 1 || !window.visibleturnstileSiteKey) {
        $('#btnNext').prop("disabled", false);
        return;
    }

    // Wait until Turnstile API is loaded
    if (!window.turnstile) {
        clearTimeout(reviewTurnstileInitTimer);
        reviewTurnstileInitTimer = setTimeout(InitiateReviewTurnstileWidget, 200);
        return;
    }

    // Remove existing widget (important for refresh / language change)
    if (reviewTurnstileWidgetId !== null) {
        try {
            turnstile.remove(reviewTurnstileWidgetId);
        } catch (e) { }
        reviewTurnstileWidgetId = null;
    }

    // Clear container
    container.innerHTML = '';

    // Render widget
    reviewTurnstileWidgetId = turnstile.render(container, {
        sitekey: window.visibleturnstileSiteKey,
        appearance: 'always',
        size: 'normal',
        language: lang,
        theme: 'light',
        callback: onReviewTurnstileSuccess,
        'error-callback': onReviewTurnstileError,
        'expired-callback': onReviewTurnstileExpired
    });
}

function onReviewTurnstileSuccess(token) {
    console.log('Review Turnstile verified successfully');
    const tokenInput = document.getElementById('reviewTurnstileToken');
    if (tokenInput) {
        tokenInput.value = token;
    }

    // Enable the "Confirm Booking" button (btnNext on step 3)
    const btnNext = document.getElementById('btnNext');
    if (btnNext && currentStep === 3) {
        btnNext.disabled = false;
    }
}

function onReviewTurnstileError() {
    console.warn('Review Turnstile verification error');
    const tokenInput = document.getElementById('reviewTurnstileToken');
    if (tokenInput) {
        tokenInput.value = '';
    }

    // Disable the "Confirm Booking" button
    const btnNext = document.getElementById('btnNext');
    if (btnNext && currentStep === 3 && enableTurnstile === 1) {
        btnNext.disabled = true;
    }
}

function onReviewTurnstileExpired() {
    console.warn('Review Turnstile token expired');
    const tokenInput = document.getElementById('reviewTurnstileToken');
    if (tokenInput) {
        tokenInput.value = '';
    }

    // Disable the "Confirm Booking" button
    const btnNext = document.getElementById('btnNext');
    if (btnNext && currentStep === 3 && enableTurnstile === 1) {
        btnNext.disabled = true;
    }
}

function cleanupReviewTurnstile() {
    // Remove the turnstile widget when leaving step 3
    if (reviewTurnstileWidgetId !== null && window.turnstile) {
        try {
            turnstile.remove(reviewTurnstileWidgetId);
        } catch (e) { }
        reviewTurnstileWidgetId = null;
    }

    // Clear the container
    const container = document.getElementById('review-turnstile-container');
    if (container) {
        container.innerHTML = '';
    }

    // Clear the token
    const tokenInput = document.getElementById('reviewTurnstileToken');
    if (tokenInput) {
        tokenInput.value = '';
    }
}

function generateAppointOtp() {
    hideApiError();
    const loader = document.getElementById("loader");
    sessionStorage.removeItem("otpGeneratedTime");
    // Show loader and clear previous slots
    loader.style.display = "block";
    fetch('/umbraco/surface/bookingappointment/GenerateAppointmentOTP', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            CultureId: currentCulture === "ar-SA" ? 1 : 2,
            AccidentNumber: document.getElementById("reviewAccidentNumber").textContent,
            MobileNumber: document.getElementById("bkmobilenumber").value,
            CountryCode: document.getElementById("bkcountrycode").value
        })
    })
        .then(response => {
            if (!response.ok) throw new Error('Failed to generate OTP.');
            return response.json();
        })
        .then(data => {
            if (!data.isSuccess) {
                showStep(currentStep - 1);
                showApiError((data.message || "Unknown error"));
                return;
            }
            else {
                // 19-11-2026 Anas Mohammed: Store otpGeneratedTime before calling startOtpTimer.
                const now = Date.now();
                sessionStorage.setItem("otpGeneratedTime", now.toString());
                AppCommon.startOtpTimer(now);
                if (data.message == otpalreadysent) {
                    showApiError(data.message);
                } else { hideApiError(); }
            }

        })
        .catch(error => {
            console.error('Error:', error);
            //alert("Failed to generate OTP.");
        })
        .finally(() => {
            loader.style.display = "none";
        });
}

function resendAppointmentOtp() {
    const resendLink = document.getElementById("resendOtpLink");
    if (!resendLink) return;

    if (resendLink.dataset.bound === "true") return;

    resendLink.addEventListener("click", function (e) {
        e.preventDefault();
        if (resendLink.disabled) return;

        resendAttempts++;
        if (resendAttempts >= maxAttempts) {
            AppCommon.lockResendButton(lockoutDuration);
            resendLink.disabled = true;
            return;
        }

        // Reset Turnstile to generate fresh token
        if (typeof window.InitiateCloudflareWidget === 'function') {
            window.InitiateCloudflareWidget();
        }

        generateAppointOtp();
    });

    resendLink.dataset.bound = "true";
}

document.getElementById('sendAppointmentBtn').addEventListener('click', function () {
    hideApiError();
    let allFilled = true;

    document.querySelectorAll(".otp-input").forEach(input => {
        if (!input.value.trim()) {
            input.classList.add("is-invalid");
            allFilled = false;
        } else {
            input.classList.remove("is-invalid");
        }
    });

    if (!allFilled) {
        // Scroll to first invalid OTP input if needed
        document.querySelector(".otp-input.is-invalid")?.focus();
        return;
    }
    ////Turnstile Token Verification
    //if (!tokenInput.value && ) {
    //    //e.preventDefault();
    //    //alert('Verification in progress. Please wait.');
    //    return;
    //}

    const loader = document.getElementById("loader");

    // Show loader and clear previous slots
    loader.style.display = "block";
    // Get OTP from four separate input fields
    const otpInputs = document.querySelectorAll('.otp-input');
    let otp = '';
    otpInputs.forEach(input => otp += input.value);
    const branchDropdown = document.getElementById("centerDropdown");

    const branchId = parseInt(branchDropdown.value);

    const isNonSaudi = document.getElementById("checkNonSaudi").checked;
    let plateNumber = "";

    if (isNonSaudi) {
        const nonSaudiInput = document.getElementById("nonSaudiPlate");
        plateNumber = nonSaudiInput.value.trim();
    } else {
        plateNumber = document.getElementById("plateCharacterIdInput").value
    }
    const vehicleTypeDropdown = document.getElementById("centerTypeDropdown");
    const seelctedOption = vehicleTypeDropdown.options[vehicleTypeDropdown.selectedIndex];;
    const requestBody = {
        CustomerName: document.getElementById("reviewName").textContent,
        BranchId: branchId,
        AccidentNumber: document.getElementById("reviewAccidentNumber").textContent,
        //MobileNumber: document.getElementById("reviewMobile").textContent,
        MobileNumber: document.getElementById("bkmobilenumber").value,
        CountryCode: document.getElementById("bkcountrycode").value,
        SlotDate: document.getElementById("selectedDate").value,
        SlotRequestId: document.getElementById("selectedSlotId").value,
        StartTime: document.getElementById("selectedTime").value,
        EndTime: document.getElementById("selectedEndTime").value,
        PlateNo: plateNumber,
        OTP: otp,
        CultureId: currentCulture === "ar-SA" ? 1 : 2,
        PurposeOfAssessmentId: appointmentPurposeId,
        RegionId: parseInt(document.getElementById("regionDropdown").value),
        IsSaudiPlate: document.getElementById("checkNonSaudi").checked ? false : true,
        DACenterVehicleTypeId: seelctedOption.getAttribute("data-index")
    };


    fetch('/umbraco/surface/bookingappointment/SaveAppointmentDetails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
    })
        .then(async (response) => {
            const contentType = response.headers.get("content-type") || "";
            let data;

            if (contentType.includes("application/json")) {
                data = await response.json();
            } else {
                const rawText = await response.text();
                console.error("SaveAppointmentDetails: non-JSON response received", {
                    status: response.status,
                    statusText: response.statusText,
                    body: rawText
                });
                return;
            }

            if (!response.ok) {
                // Handle HTTP errors with body message (like 400 or 500)
                const errorMessage = data.message || 'Server error';
                throw new Error(errorMessage);
            }

            if (!data.isSuccess) {
                showApiError((data.message || "Unknown error"));

                const msg = (data.message || "").toLowerCase();
                if (msg.includes("expired") || msg.includes("انتهت صلاحية")) {
                    AppCommon.stopOtpTimer();
                    document.getElementById('tokenTimer').textContent = "";
                    const resendLink = document.getElementById("resendOtpSection");
                    resendLink.classList.remove('d-none');
                    document.getElementById("sendAppointmentBtn").disabled = true;
                }
                return;
            }

            hideApiError();

            if (data.isSuccess) {
                bookingSuccess(data);
                showStep(currentStep + 1);
                sessionStorage.setItem("generatedReqNumber", JSON.stringify(data));
            }

            // Pass data if you need request number, etc.

        })
        .catch(error => {
            showApiError("" + error.message);
        })
        .finally(() => {
            loader.style.display = "none";
        });

});

function bookingSuccess(data) {
    document.getElementById("reqNumber").textContent = data.data || "N/A";
    const hourForArabic = currentCulture == "ar-SA" ? "الساعة" : "";
    const appointmentSelectedDate = sessionStorage.getItem('selectedAppointmentDate');
    const appointmentSelectedTime = sessionStorage.getItem("AppointmentSelectedTime")

    const appointmentDate = appointmentSelectedDate != null ? appointmentSelectedDate : document.getElementById("selectedDate").value;
    const AppointmentSatrtTime = appointmentSelectedTime != null ? appointmentSelectedTime : document.getElementById("selectedTime").value;
    // 21-10-2026 Anas Mohammed (Issue-5): Bidirectionally localize AM/PM and ص/م when switching between AR and EN
    let displayTime = relocalizeTime(AppointmentSatrtTime || "");
    sessionStorage.removeItem("form_mobile");
    sessionStorage.removeItem("form_countryCode");
    document.getElementById("appointmentDate").textContent = appointmentDate.replace(/\//g, '-') + " " + hourForArabic + " " + displayTime;
    //document.querySelectorAll('.wizard-step').forEach(step => step.style.display = 'none');
    //document.getElementById('step5').style.display = 'block';
}

function convertToAMPM(timeStr) {
    const [hours, minutes] = timeStr.split(':');
    let hour = parseInt(hours, 10);
    const isPM = hour >= 12;

    hour = hour % 12 || 12;

    // Set AM/PM based on language
    let ampm;
    if (isArabic()) {
        ampm = isPM ? 'م' : 'ص'; // Arabic: PM = مساء (م), AM = صباحًا (ص)
    } else {
        ampm = isPM ? 'PM' : 'AM';
    }
    return `${ampm}`;
}

// function convertTo12Hour(timeStr) {
//     const [hours, minutes] = timeStr.split(':');
//     let hour = parseInt(hours, 10);
//     const isPM = hour >= 12;

//     hour = hour % 12 || 12;

//     // Set AM/PM based on language
//     let ampm;
//     if (isArabic()) {
//         ampm = isPM ? 'م' : 'ص'; // Arabic: PM = مساء (م), AM = صباحًا (ص)
//     } else {
//         ampm = isPM ? 'pm' : 'am';
//     }

//     return `${hour}:${minutes} ${ampm}`;
// }

function showTimeOnly(timeStr) {
    const [hours, minutes] = timeStr.split(':');
    let hour = parseInt(hours, 10);
    const isPM = hour >= 12;

    hour = hour % 12 || 12;

    return `${hour}:${minutes}`;
}

// Function to re-localize a time string that may have am/pm/ص/م
function relocalizeTime(timeStr) {
    if (!timeStr) return timeStr;

    // Extract time and period parts
    // Handle formats: "9:00 am", "9:00 pm", "9:00 ص", "9:00 م"
    const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(am|pm|ص|م)/i);

    if (!match) return timeStr; // Return as-is if format doesn't match

    const hour = parseInt(match[1], 10);
    const minutes = match[2];
    const period = match[3].toLowerCase();

    // Determine if it's PM based on the period indicator
    const isPM = (period === 'pm' || period === 'م');

    // Get the correct AM/PM indicator for current language
    let ampm;
    if (isArabic()) {
        ampm = isPM ? 'م' : 'ص';
    } else {
        ampm = isPM ? 'pm' : 'am';
    }

    return `${hour}:${minutes} ${ampm}`;
}

function showTokenTime() {
    //let seconds = 60;
    let seconds = 180;
    const timerElement = document.getElementById("tokenTimer");

    const countdown = setInterval(() => {
        seconds--;
        timerElement.textContent = `The code will expire in: ${seconds} seconds`;

        if (seconds <= 0) {
            clearInterval(countdown);
            timerElement.textContent = "⏱️ The code has expired.";
        }
    }, 1000); // update every 1 second (1000ms)
}
function showApiError(message) {
    const errorDiv = document.getElementById("apiError");
    errorDiv.innerText = message;
    errorDiv.classList.remove("d-none");
}

function hideApiError() {
    const errorDiv = document.getElementById("apiError");
    errorDiv.innerText = "";
    errorDiv.classList.add("d-none");
}

//editPersonalInfoClicked = function () {
//    document.getElementById("editPersonalInfo").addEventListener("click", function () {
//        if (currentStep > 1) {
//            currentStep = 1
//            showStep(currentStep);
//        }
//    });
//}

editBookingAppointmentClicked = function () {
    document.getElementById("editAppointmentSlot").addEventListener("click", function () {
        if (currentStep > 1) {
            currentStep = 1
            showStep(currentStep);
        }
    });
}

function normalizePlateInput(inputId) {
    const input = document.getElementById(inputId);
    const raw = input.value.trim();
    const upper = raw.toUpperCase();
    const id = charToPlateId[upper] || charToPlateId[raw];

    if (id) {
        return id;
    } else {
        input.value = "";
        return null;
    }
}

function updatePlateCharacterIds() {
    const digits = document.getElementById("plateNumberDigits").value.trim();
    const c1 = normalizePlateInput("plateChar1");
    const c2 = normalizePlateInput("plateChar2");
    const c3 = normalizePlateInput("plateChar3");

    const hidden = document.getElementById("plateCharacterIdInput");
    if (digits && c1) {
        //let parts = [digits, c1];

        //if (c2) parts.push(c2);
        //if (c3) parts.push(c3);

        //hidden.value = parts.join("-");

        //////new change by shuaa
        if (isArabic()) {
            let parts = [digits, c3];

            if (c2) parts.push(c2);
            if (c1) parts.push(c1);

            hidden.value = parts.join("-");
        } else {
            let parts = [digits, c1];

            if (c2) parts.push(c2);
            if (c3) parts.push(c3);

            hidden.value = parts.join("-");
        }
    } else {
        hidden.value = "";
    }



}


// Attach input events
["plateNumberDigits", 'plateChar1', 'plateChar2', 'plateChar3'].forEach(id => {
    document.getElementById(id).addEventListener("input", updatePlateCharacterIds);
});

//*******Booking Apopointment Changes*/

// =========================================
// FORMAT DATE
// =========================================

function formatDate(date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// =========================================
// CONVERT TO 12 HOUR FORMAT
// =========================================

function convertTo12Hour(time) {
    const clean = time.split(".")[0];
    const [hourStr, minuteStr] = clean.split(":");
    let hour = parseInt(hourStr);
    const isPM = hour >= 12;
    let period;
    if (isArabic()) {
        period = isPM ? "م" : "ص"; // Arabic: PM = م, AM = ص
    } else {
        period = isPM ? "pm" : "am";
    }
    hour = hour % 12;
    if (hour === 0) {
        hour = 12;
    }
    return `${hour}:${minuteStr} ${period}`;
}

// =========================================
// RENDER CALENDAR
// =========================================

function renderCalendar() {

    // =========================================
    // GET DOM ELEMENTS
    // =========================================

    const calendarDays = document.getElementById("calendarDays");
    const monthSelect = document.getElementById("monthSelect");
    const yearSelect = document.getElementById("yearSelect");
    const selectedDateLabel = document.getElementById("selectedDateLabel");
    const nextButton = document.getElementById("btnChooseAppointment");

    if (!calendarDays || !monthSelect || !yearSelect || !selectedDateLabel) {
        console.warn("Calendar DOM elements not found");
        return;
    }

    calendarDays.innerHTML = "";

    // =========================================
    // INITIALIZE GLOBAL DATES
    // =========================================

    if (!window.currentDate || !(window.currentDate instanceof Date)) {
        window.currentDate = new Date();
    }

    if (!window.selectedDate || !(window.selectedDate instanceof Date)) {
        window.selectedDate = new Date();
    }

    const year = window.currentDate.getFullYear();
    const month = window.currentDate.getMonth();

    // =========================================
    // POPULATE MONTH / YEAR DROPDOWNS
    // =========================================
    populateMonthYearSelects(month, year);

    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const prevLastDate = new Date(year, month, 0).getDate();

    // =========================================
    // TODAY DATE (WITHOUT TIME)
    // =========================================

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const maxDate = new Date(today);
    maxDate.setDate(today.getDate() + 13);

    // =========================================
    // PREVIOUS MONTH DAYS
    // =========================================

    for (let i = firstDay - 1; i >= 0; i--) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = prevLastDate - i;
        button.classList.add("muted", "disabled");
        button.disabled = true;

        calendarDays.appendChild(button);
    }

    // =========================================
    // CURRENT MONTH DAYS
    // =========================================

    for (let day = 1; day <= lastDate; day++) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = day;

        const buttonDate = new Date(year, month, day);

        // Remove time for comparison
        buttonDate.setHours(0, 0, 0, 0);

        // =========================================
        // DISABLE PAST DATES ONLY (all future days in any month are selectable)
        // =========================================

        if (buttonDate < today) {

            button.classList.add("muted", "disabled");
            button.disabled = true;

            calendarDays.appendChild(button);

            continue;
        }

        // =========================================
        // ALL FUTURE DATES ARE SELECTABLE (no 13-day cap)
        // =========================================

        // =========================================
        // TODAY
        // =========================================

        if (
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear()
        ) {
            button.classList.add("today");
        }

        // =========================================
        // SELECTED DATE
        // =========================================

        if (
            window.selectedDate instanceof Date &&
            day === window.selectedDate.getDate() &&
            month === window.selectedDate.getMonth() &&
            year === window.selectedDate.getFullYear()
        ) {
            button.classList.add("selected");
        }

        // =========================================
        // DATE CLICK
        // =========================================

        button.addEventListener("click", function () {

            document.querySelectorAll(".calendar-days button")
                .forEach(btn => btn.classList.remove("selected"));

            button.classList.add("selected");

            window.selectedDate = new Date(buttonDate);

            const formattedDate =
                formatDate(window.selectedDate);

            // Display date label based on language
            if (isArabic()) {
                const arabicMonth = arabicMonths[window.selectedDate.getMonth()];
                selectedDateLabel.textContent =
                    window.selectedDate.getDate() + " " + arabicMonth + " " + window.selectedDate.getFullYear();
            } else {
                selectedDateLabel.textContent =
                    window.selectedDate.toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    });
            }

            // =========================================
            // SAVE SELECTED DATE
            // =========================================

            document.getElementById("selectedDate").value =
                formattedDate;

            sessionStorage.setItem(
                "selectedAppointmentDate",
                formattedDate
            );

            // =========================================
            // RESET SLOT VALUES
            // =========================================

            const nearestCheckbox =
                document.getElementById("checkNearestAppointment");

            if (nearestCheckbox) {
                nearestCheckbox.checked = false;
            }
            document.getElementById("selectedSlotId").value = "";
            document.getElementById("selectedTime").value = "";
            document.getElementById("selectedEndTime").value = "";

            sessionStorage.removeItem("selectedAppointmentSlot");
            sessionStorage.removeItem("AppointmentSelectedTime");
            document
                .querySelectorAll('input[name="appointmentTime"]')
                .forEach(r => r.checked = false);

            updateSelectedAppointmentSummary(null, null);

            document.getElementById("btnNext").disabled = true;

            if (nextButton) {
                nextButton.disabled = true;
            }

            // =========================================
            // LOAD AVAILABLE SLOTS
            // =========================================

            loadSlots(
                window.selectedDate.getDay(),
                formattedDate
            );
        });

        calendarDays.appendChild(button);
    }

    // =========================================
    // NEXT MONTH DAYS
    // =========================================

    const totalCells = calendarDays.children.length;
    const nextDays = 42 - totalCells;

    for (let day = 1; day <= nextDays; day++) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = day;

        button.classList.add("muted", "disabled");
        button.disabled = true;

        calendarDays.appendChild(button);
    }

    // =========================================
    // ATTACH MONTH NAVIGATION
    // =========================================

    attachMonthNavigationListeners();
}

// =========================================
// MONTH NAVIGATION
// =========================================

function populateMonthYearSelects(selectedMonth, selectedYear) {
    const monthSelect = document.getElementById("monthSelect");
    const yearSelect = document.getElementById("yearSelect");

    if (!monthSelect || !yearSelect) return;

    // Populate month options (1..12) localized
    monthSelect.innerHTML = "";
    for (let m = 0; m < 12; m++) {
        const option = document.createElement("option");
        option.value = String(m);
        option.textContent = isArabic()
            ? arabicMonths[m]
            : window.currentDate && window.currentDate.toLocaleDateString
                ? new Date(2000, m, 1).toLocaleDateString("en-US", { month: "long" })
                : englishMonths[m];
        if (m === selectedMonth) option.selected = true;
        monthSelect.appendChild(option);
    }

    // Populate year options: from the current year forward only (no past years)
    const now = new Date();
    const currentYear = now.getFullYear();
    const startYear = currentYear;
    const endYear = currentYear + 10;

    // Never allow the selected year to fall below the current year
    if (selectedYear < currentYear) {
        selectedYear = currentYear;
        window.currentDate.setFullYear(currentYear);
    }

    yearSelect.innerHTML = "";
    for (let y = startYear; y <= endYear; y++) {
        const option = document.createElement("option");
        option.value = String(y);
        option.textContent = String(y);
        if (y === selectedYear) option.selected = true;
        yearSelect.appendChild(option);
    }

    // Bind change events (replace nodes to avoid duplicate listeners)
    const newMonthSelect = monthSelect.cloneNode(true);
    monthSelect.parentNode.replaceChild(newMonthSelect, monthSelect);
    // cloneNode does not carry the JS `selected` property, so re-apply the value
    newMonthSelect.value = String(selectedMonth);
    newMonthSelect.addEventListener("change", (e) => {
        if (!window.currentDate) window.currentDate = new Date();
        window.currentDate.setMonth(parseInt(e.target.value, 10));
        renderCalendar();
    });

    const newYearSelect = yearSelect.cloneNode(true);
    yearSelect.parentNode.replaceChild(newYearSelect, yearSelect);
    newYearSelect.value = String(selectedYear);
    newYearSelect.addEventListener("change", (e) => {
        if (!window.currentDate) window.currentDate = new Date();
        window.currentDate.setFullYear(parseInt(e.target.value, 10));
        renderCalendar();
    });
}

function attachMonthNavigationListeners() {

    const prevBtn = document.getElementById("prevMonth");
    const nextBtn = document.getElementById("nextMonth");

    // Remove old listeners to avoid duplicates
    if (prevBtn) {
        const newPrevBtn = prevBtn.cloneNode(true);
        prevBtn.parentNode.replaceChild(newPrevBtn, prevBtn);

        newPrevBtn.addEventListener("click", () => {
            if (!window.currentDate) window.currentDate = new Date();
            window.currentDate.setMonth(window.currentDate.getMonth() - 1);
            renderCalendar();
        });
    }

    if (nextBtn) {
        const newNextBtn = nextBtn.cloneNode(true);
        nextBtn.parentNode.replaceChild(newNextBtn, nextBtn);

        newNextBtn.addEventListener("click", () => {
            if (!window.currentDate) window.currentDate = new Date();
            window.currentDate.setMonth(window.currentDate.getMonth() + 1);
            renderCalendar();
        });
    }
}

// =========================================
// LOAD SLOTS
// =========================================
async function findNearestAvailableAppointment(branchId, selectedDate) {

    const maxSearchDays = 30;

    let searchDate = new Date(selectedDate);

    for (let i = 0; i <= maxSearchDays; i++) {

        const formattedDate = formatDate(searchDate);

        try {

            const response = await fetch(
                '/umbraco/surface/bookingappointment/getslots',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        BranchId: branchId,
                        DayId: searchDate.getDay(),
                        Date: formattedDate
                    })
                });

            const result = await response.json();

            if (
                result &&
                result.isSuccess &&
                Array.isArray(result.data) &&
                result.data.length > 0
            ) {

                const nearestSlot =
                    result.data.find(x => x.isAvailableSlot);

                if (nearestSlot) {

                    return {
                        date: formattedDate,
                        slot: nearestSlot
                    };
                }
            }
        }
        catch (error) {

            console.error(
                "Error finding nearest appointment:",
                error
            );
            continue;
        }
        searchDate.setDate(searchDate.getDate() + 1);
    }

    return null;
}

async function loadSlots(dayId, dateStr) {
    console.count("loadSlots");

    const selectedDateLabel = document.getElementById("selectedDateLabel");

    if (selectedDateLabel && dateStr) {

        const [day, month, year] = dateStr.split("/");

        const selectedDate = new Date(`${year}-${month}-${day}`);

        if (isArabic()) {
            selectedDateLabel.textContent =
                `${selectedDate.getDate()} ${arabicMonths[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
        } else {
            selectedDateLabel.textContent =
                selectedDate.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                });
        }
    }

    const timeSlotList = document.getElementById("timeSlotList");
    const loader = document.getElementById("loader");

    if (loader) {
        loader.style.display = "flex";
    }
    const nextButton = document.getElementById("btnChooseAppointment");
    const showSlotsEl = document.getElementById("showAvailableSlots");
    const noSlotsEl = document.getElementById("noSlotsMessage");
    const slotSection = document.getElementById("showAvailableSlots");
    //const actionButtonsEl = document.getElementById("chooseAppointmentButtonControl");

    timeSlotList.innerHTML = "";

    nextButton.disabled = true;

    const centerDropdownEl =
        document.getElementById("centerDropdown");

    const branchId =
        centerDropdownEl
            ? parseInt(centerDropdownEl.value)
            : 0;

    if (!branchId) {

        timeSlotList.innerHTML =
            `<p class="text-danger">Please select center first</p>`;

        return;
    }

    // Get previously selected slot ID if available
    const previouslySelectedSlotId = sessionStorage.getItem("selectedAppointmentSlot");
    if (!previouslySelectedSlotId) {

        document.getElementById("selectedSlotId").value = "";

        document.getElementById("selectedTime").value = "";

        document.getElementById("selectedEndTime").value = "";
    }

    fetch('/umbraco/surface/bookingappointment/getslots', {

        method: 'POST',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify({
            BranchId: branchId,
            DayId: dayId,
            Date: dateStr
        })

    })
        .then(response => response.json())
        .then(async res => {

            // if (
            //     !res ||
            //     !res.isSuccess ||
            //     !Array.isArray(res.data) ||
            //     res.data.length === 0
            // ) {

            //     if (showSlotsEl) showSlotsEl.classList.add("d-none");

            //     if (noSlotsEl) noSlotsEl.classList.remove("d-none");

            //     return;
            // }
            if (
                !res ||
                !res.isSuccess ||
                !Array.isArray(res.data) ||
                res.data.length === 0
            ) {

                if (showSlotsEl)
                    showSlotsEl.classList.add("d-none");

                if (noSlotsEl)
                    noSlotsEl.classList.remove("d-none");

                document.getElementById("selectedSlotId").value = "";
                document.getElementById("selectedTime").value = "";
                document.getElementById("selectedEndTime").value = "";

                sessionStorage.removeItem("selectedAppointmentSlot");
                sessionStorage.removeItem("AppointmentSelectedTime");

                nextButton.disabled = true;

                return;
            }

            if (showSlotsEl) showSlotsEl.classList.remove("d-none");

            if (noSlotsEl) noSlotsEl.classList.add("d-none");

            //if (actionButtonsEl) actionButtonsEl.style.display = "flex";

            // =====================================
            // SORT SLOTS BY START TIME
            // =====================================

            const sortedSlots = [...res.data].sort((a, b) => {

                const getMinutes = (slot) => {

                    if (!slot.slotTime) {
                        return Infinity;
                    }



                    const startTime =
                        slot.slotTime
                            .split(" - ")[0]
                            .split(".")[0];

                    const [hours, minutes] =
                        startTime.split(":").map(Number);

                    return (hours * 60) + minutes;
                };

                return getMinutes(a) - getMinutes(b);
            });

            const earliestAvailableIndex =
                sortedSlots.findIndex(slot => slot.isAvailableSlot);

            // =====================================
            // UPDATE NEAREST APPOINTMENT CARD
            // =====================================

            const nearestAvailableSlot =
                sortedSlots.find(slot => slot.isAvailableSlot);
            const nearestCheckbox =
                document.getElementById("checkNearestAppointment");




            // =====================================
            // INITIAL VISIBLE SLOT COUNT
            // =====================================

            const INITIAL_VISIBLE_SLOTS = 0;             // configurable visible slot count

            // res.data.forEach((slot, index) => {

            if (
                !previouslySelectedSlotId &&
                nearestCheckbox &&
                nearestCheckbox.checked &&
                nearestAvailableSlot
            ) {
                setSelectedAppointment(
                    nearestAvailableSlot,
                    dateStr
                );

                nextButton.disabled = false;
            }
            sortedSlots.forEach((slot, index) => {
                const isReserved = !slot.isAvailableSlot;
                const isChecked =
                    previouslySelectedSlotId &&
                    previouslySelectedSlotId === String(slot.slotRequestId) &&
                    !isReserved;

                // =====================================
                // FORMAT SLOT TIME
                // =====================================

                const [rawStart, rawEnd] =
                    slot.slotTime.split(" - ");


                const formattedStart =
                    convertSlotTo12Hour(rawStart);

                const formattedEnd =
                    convertSlotTo12Hour(rawEnd);

                const displaySlot =
                    `${formattedStart} - ${formattedEnd}`;


                // =====================================
                // CREATE LABEL
                // =====================================

                const label =
                    document.createElement("label");

                label.className =
                    "time-slot-option";


                // =====================================
                // EXACT HTML STRUCTURE
                // =====================================

                label.innerHTML = `
            <input
                type="radio"
                name="appointmentTime"
                value="${displaySlot}"
                data-slotid="${slot.slotRequestId}"
                ${isChecked ? "checked" : ""}
                ${isReserved ? "disabled" : ""}
            >

            <span>
                ${displaySlot}
                ${isReserved ? "(Reserved)" : ""}
            </span>
        `;

                // =====================================
                // AUTO SELECT FIRST SLOT IF NONE WAS PREVIOUS
                // =====================================

                // if ((index === 0 && !isReserved && !previouslySelectedSlotId) || isChecked)


                // =====================================
                // RADIO CHANGE EVENT
                // =====================================

                const radio = label.querySelector("input");
                if (isChecked) {

                    radio.checked = true;

                    setSelectedAppointment(
                        slot,
                        dateStr
                    );

                    nextButton.disabled = false;
                }

                radio.addEventListener("change", function () {
                    const nearestCheckbox =
                        document.getElementById("checkNearestAppointment");

                    if (nearestCheckbox) {
                        nearestCheckbox.checked = false;

                    }

                    setSelectedAppointment(
                        slot,
                        formatDate(window.selectedDate)
                    );
                    sessionStorage.setItem(
                        "AppointmentSelectedTime",
                        formattedStart
                    );

                    const btnNext = document.getElementById("btnNext");
                    if (btnNext) {
                        btnNext.disabled = false;
                    }

                    // =====================================
                    // CLOSE PICKER PANEL AFTER DATE+TIME CHOSEN
                    // =====================================
                    closeAppointmentPicker();
                });

                // =====================================
                // APPEND
                // =====================================

                timeSlotList.appendChild(label);
            });
        })
        .catch(error => {

            console.error("API ERROR:", error);

            timeSlotList.innerHTML =
                `<p class="text-danger">Failed to load slots</p>`;
        })
        .finally(() => {

            if (loader) {
                loader.style.display = "none";
            }
        });



    function convertSlotTo12Hour(time) {

        const cleanTime =
            time.split(".")[0];

        const [hourStr, minuteStr] =
            cleanTime.split(":");

        let hour =
            parseInt(hourStr);

        const isPM = hour >= 12;
        let period;

        if (isArabic()) {
            period = isPM ? "م" : "ص"; // Arabic: PM = م, AM = ص
        } else {
            period = isPM ? "pm" : "am";
        }

        hour = hour % 12;

        if (hour === 0) {
            hour = 12;
        }

        return `${hour}:${minuteStr} ${period}`;
    }
}

function setSelectedAppointment(slot, appointmentDate) {

    const [rawStart, rawEnd] = slot.slotTime.split(" - ");

    const formattedStart = convertTo12Hour(rawStart);
    const formattedEnd = convertTo12Hour(rawEnd);

    document.getElementById("selectedDate").value = appointmentDate;

    document.getElementById("selectedSlotId").value =
        slot.slotRequestId;

    document.getElementById("selectedTime").value =
        formattedStart;

    document.getElementById("selectedEndTime").value =
        formattedEnd;

    sessionStorage.setItem(
        "selectedAppointmentDate",
        appointmentDate
    );

    sessionStorage.setItem(
        "selectedAppointmentSlot",
        slot.slotRequestId
    );

    sessionStorage.setItem(
        "AppointmentSelectedTime",
        formattedStart
    );

    sessionStorage.setItem(
        "AppointmentSelectedEndTime",
        formattedEnd
    );

    const chooseBtn = document.getElementById("btnChooseAppointment");
    if (chooseBtn) {
        chooseBtn.disabled = false;
    }

    const nextBtn = document.getElementById("btnNext");
    if (nextBtn) {
        nextBtn.disabled = false;
    }

    // =========================================
    // SHOW THE SELECTED DATE + TIME TO THE USER
    // =========================================
    updateSelectedAppointmentSummary(appointmentDate, formattedStart);
}

// =========================================
// RENDER THE SELECTED APPOINTMENT SUMMARY CARD
// =========================================

function updateSelectedAppointmentSummary(appointmentDate, timeText) {

    const card = document.getElementById("selectedAppointmentCard");
    const summary = document.getElementById("selectedAppointmentSummary");

    if (!card || !summary) {
        return;
    }

    if (!appointmentDate || !timeText) {
        card.classList.add("d-none");
        summary.textContent = "";
        return;
    }

    let displayDate = String(appointmentDate);

    const parts = displayDate.split(/[\/\-]/);

    if (parts.length === 3) {

        const parsed = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);

        if (!isNaN(parsed.getTime())) {

            if (isArabic()) {
                displayDate = `${parsed.getDate()} ${arabicMonths[parsed.getMonth()]} ${parsed.getFullYear()}`;
            } else {
                displayDate = parsed.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                });
            }
        }
    }

    summary.textContent = `${displayDate} - ${timeText}`;
    card.classList.remove("d-none");
}

async function initializeNearestAppointment() {

    const centerDropdown =
        document.getElementById("centerDropdown");

    const branchId =
        parseInt(centerDropdown.value);

    if (!branchId) {

        nearestAppointment = null;

        return;
    }

    let searchDate = new Date();

    const nearest =
        await findNearestAvailableAppointment(
            branchId,
            searchDate
        );

    if (!nearest) {

        nearestAppointment = null;

        const appointmentSection =
            document.getElementById("showAvailableSlots");

        const noSlots =
            document.getElementById("noSlotsMessage");

        if (appointmentSection)
            appointmentSection.classList.add("d-none");

        if (noSlots)
            noSlots.classList.remove("d-none");

        return;
    }

    nearestAppointment = nearest;

    const nearestCard =
        document.getElementById(
            "nearestAppointmentTime"
        );

    const checkbox =
        document.getElementById(
            "checkNearestAppointment"
        );

    const appointmentSection =
        document.getElementById(
            "showAvailableSlots"
        );

    if (appointmentSection)
        appointmentSection.classList.add("d-none");

    if (checkbox) {
        checkbox.checked = true;
    }

    if (nearestCard) {
        nearestCard.textContent =
            `${nearest.date.replace(/\//g, "-")}, ${convertTo12Hour(nearest.slot.slotTime.split(" - ")[0])}`;
    }
    setSelectedAppointment(
        nearest.slot,
        nearest.date
    );
}

// =========================================
// CLOSE THE DATE/TIME PICKER PANEL
// =========================================

function closeAppointmentPicker() {

    const pickerSection =
        document.querySelector(".appointment-picker-section");

    if (pickerSection) {
        pickerSection.classList.add("d-none");
    }

    const slotsCard =
        document.getElementById("showAvailableSlots");

    if (slotsCard) {
        slotsCard.classList.add("d-none");
    }

    const noSlots =
        document.getElementById("noSlotsMessage");

    if (noSlots) {
        noSlots.classList.add("d-none");
    }

    const showAllBtn =
        document.querySelector(".show-appointments-btn");

    if (showAllBtn) {
        const showAllLabel = showAllBtn.getAttribute("data-show-all");
        if (showAllLabel) {
            showAllBtn.textContent = showAllLabel;
        }
    }
}

function bindShowAllAppointments() {

    const showAllBtn =
        document.querySelector(".show-appointments-btn");

    if (!showAllBtn) return;

    showAllBtn.onclick = async function (e) {

        e.preventDefault();

        document
            .querySelector(".appointment-picker-section")
            .classList.remove("d-none");

        document
            .getElementById("showAvailableSlots")
            .classList.remove("d-none");

        window.currentDate = new Date();

        if (sessionStorage.getItem("selectedAppointmentDate")) {

            const parts =
                sessionStorage
                    .getItem("selectedAppointmentDate")
                    .split("/");

            window.selectedDate =
                new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);

        } else {

            window.selectedDate = new Date();
        }
        renderCalendar();

        await loadSlots(
            window.selectedDate.getDay(),
            formatDate(window.selectedDate)
        );
    };
}

function bindNearestAppointmentCheckbox() {

    const checkbox =
        document.getElementById("checkNearestAppointment");

    if (!checkbox)
        return;

    checkbox.addEventListener("change", function () {

        if (this.checked) {

            if (!nearestAppointment)
                return;

            document
                .querySelectorAll('input[name="appointmentTime"]')
                .forEach(r => r.checked = false);

            const nearestCard =
                document.getElementById("nearestAppointmentTime");

            if (nearestCard && nearestAppointment) {
                nearestCard.textContent =
                    `${nearestAppointment.date.replace(/\//g, "-")}, ${convertTo12Hour(nearestAppointment.slot.slotTime.split(" - ")[0])}`;
            }
            setSelectedAppointment(
                nearestAppointment.slot,
                nearestAppointment.date
            );

            // CLOSE PICKER PANEL WHEN NEAREST APPOINTMENT IS CHOSEN
            closeAppointmentPicker();
            return;
        }

        const manualSlot =
            document.querySelector('input[name="appointmentTime"]:checked');

        if (!manualSlot) {

            document.getElementById("selectedSlotId").value = "";
            document.getElementById("selectedTime").value = "";
            document.getElementById("selectedEndTime").value = "";

            sessionStorage.removeItem("selectedAppointmentSlot");
            sessionStorage.removeItem("AppointmentSelectedTime");

            updateSelectedAppointmentSummary(null, null);

            const chooseBtn = document.getElementById("btnChooseAppointment");
            if (chooseBtn) {
                chooseBtn.disabled = true;
            }

            const nextBtn = document.getElementById("btnNext");
            if (nextBtn) {
                nextBtn.disabled = true;
            }
        }
    });
}

async function loadSelectedSlot(storedDate) {

    if (!storedDate) {
        return;
    }

    const [day, month, year] = storedDate.split(/[\/-]/);

    window.selectedDate = new Date(`${year}-${month}-${day}`);
    window.currentDate = new Date(window.selectedDate);


    renderCalendar();
    await loadSlots(
        window.selectedDate.getDay(),
        storedDate
    );

    const selectedSlot =
        sessionStorage.getItem("selectedAppointmentSlot");

    if (selectedSlot) {

        const radio =
            document.querySelector(
                `input[data-slotid="${selectedSlot}"]`
            );

        if (radio) {

            radio.checked = true;

            document.getElementById(
                "btnChooseAppointment"
            ).disabled = false;

            const storedTime =
                sessionStorage.getItem("AppointmentSelectedTime");

            if (storedTime) {
                updateSelectedAppointmentSummary(storedDate, storedTime);
            }
        }
    }
    if (nearestAppointment) {

        const nearestCard =
            document.getElementById("nearestAppointmentTime");

        if (nearestCard) {
            nearestCard.textContent =
                `${nearest.date.replace(/\//g, "-")}, ${convertTo12Hour(nearest.slot.slotTime.split(" - ")[0])}`;
        }
    }
}