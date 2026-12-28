$(document).ready(function () {
    let iti;
    let uploadedFiles = [];
    const maxFileSize = 2 * 1024 * 1024; // 2MB
    const maxFiles = 5;

    const phoneInput = document.querySelector("#contact-phone");
    const phoneError = $('#phoneError');
    const contactForm = document.getElementById('contactUsForm');
    const fileInput = $('#contact-files-input');
    const browseFilesButton = $('#contact-browse-files');
    const selectedFilesContainer = $('#selected-files');
    const submitBtn = $('#btnSubmitContactUs');
    const categorySelect = document.getElementById('contact-category');

    function setupEnhancedSelect(nativeSelect, config) {
        if (!nativeSelect || nativeSelect.dataset.enhancedPurposeSelect === "true") {
            return;
        }

        const settings = {
            existingDropdown: null,
            syncOnInit: true,
            watchProgrammaticValue: true,
            dropdownGroup: null,
            ...config
        };

        nativeSelect.classList.add("purpose-native-select");

        let dropdown = settings.existingDropdown;
        let dropdownButton;
        let selectedText;
        let dropdownMenu;

        if (!dropdown) {
            dropdown = document.createElement("div");
            dropdown.className = "purpose-dropdown";

            dropdown.innerHTML = `
                <button type="button" class="purpose-dropdown-button" aria-expanded="false">
                    <span class="purpose-selected-text"></span>
                    <span class="purpose-arrow"></span>
                </button>
                <div class="purpose-dropdown-menu"></div>
            `;

            nativeSelect.insertAdjacentElement("afterend", dropdown);
        }

        dropdownButton = dropdown.querySelector(".purpose-dropdown-button");
        selectedText = dropdown.querySelector(".purpose-selected-text");
        dropdownMenu = dropdown.querySelector(".purpose-dropdown-menu");

        if (!dropdownButton || !selectedText || !dropdownMenu) {
            return;
        }

        if (settings.dropdownGroup) {
            dropdown.dataset.dropdownGroup = settings.dropdownGroup;
        }

        function closeOtherDropdownsInGroup() {
            if (!settings.dropdownGroup) {
                return;
            }

            document
                .querySelectorAll(`.purpose-dropdown.open[data-dropdown-group="${settings.dropdownGroup}"]`)
                .forEach(function (openDropdown) {
                    if (openDropdown === dropdown) {
                        return;
                    }

                    openDropdown.classList.remove("open");
                    const openDropdownButton = openDropdown.querySelector(".purpose-dropdown-button");
                    if (openDropdownButton) {
                        openDropdownButton.setAttribute("aria-expanded", "false");
                    }
                });
        }

        function getCurrentOption() {
            const selectedOption = nativeSelect.options[nativeSelect.selectedIndex];
            return selectedOption || nativeSelect.options[0] || null;
        }

        function updateSelectedText() {
            const currentOption = getCurrentOption();
            const text = currentOption ? currentOption.textContent.trim() : "";
            const hasValue = currentOption && currentOption.value !== "";

            selectedText.textContent = text;
            selectedText.style.color = hasValue ? "#161616" : "#6C737F";
        }

        function updateSelectedState() {
            const selectedIndex = nativeSelect.selectedIndex;

            dropdownMenu
                .querySelectorAll(".purpose-option")
                .forEach(function (item) {
                    item.classList.toggle("selected", parseInt(item.dataset.optionIndex, 10) === selectedIndex);
                });
        }

        function renderOptions() {
            dropdownMenu.innerHTML = "";

            Array.from(nativeSelect.options).forEach(function (option, optionIndex) {
                if (option.value === "" || option.hidden || option.disabled) {
                    return;
                }

                const optionButton = document.createElement("button");
                optionButton.type = "button";
                optionButton.className = "purpose-option";
                optionButton.dataset.value = option.value;
                optionButton.dataset.optionIndex = optionIndex.toString();
                optionButton.textContent = option.textContent.trim();

                if (nativeSelect.selectedIndex === optionIndex) {
                    optionButton.classList.add("selected");
                }

                optionButton.addEventListener("click", function () {
                    nativeSelect.selectedIndex = parseInt(this.dataset.optionIndex, 10);

                    nativeSelect.dispatchEvent(
                        new Event("change", {
                            bubbles: true
                        })
                    );

                    updateSelectedText();
                    updateSelectedState();

                    dropdown.classList.remove("open");
                    dropdownButton.setAttribute("aria-expanded", "false");
                });

                dropdownMenu.appendChild(optionButton);
            });
        }

        dropdownButton.addEventListener("click", function () {
            const shouldOpen = !dropdown.classList.contains("open");
            if (shouldOpen) {
                closeOtherDropdownsInGroup();
            }

            const isOpen = dropdown.classList.toggle("open");
            dropdownButton.setAttribute("aria-expanded", isOpen ? "true" : "false");

            if (isOpen) {
                renderOptions();
                updateSelectedText();
                updateSelectedState();
            }
        });

        nativeSelect.addEventListener("change", function () {
            updateSelectedText();
            updateSelectedState();
        });

        const observer = new MutationObserver(function () {
            renderOptions();
            updateSelectedText();
            updateSelectedState();
        });

        observer.observe(nativeSelect, {
            childList: true,
            subtree: true,
            characterData: true
        });

        if (settings.watchProgrammaticValue) {
            let lastValue = nativeSelect.value;

            const valueWatcher = setInterval(function () {
                if (!document.body.contains(nativeSelect)) {
                    clearInterval(valueWatcher);
                    return;
                }

                if (nativeSelect.value !== lastValue) {
                    lastValue = nativeSelect.value;
                    updateSelectedText();
                    updateSelectedState();
                }
            }, 200);
        }

        renderOptions();

        if (settings.syncOnInit) {
            updateSelectedText();
            updateSelectedState();
        }

        nativeSelect.dataset.enhancedPurposeSelect = "true";
    }

    function hasValidationErrors() {
        if (!contactForm) return false;

        const errorMessages = contactForm.querySelectorAll('.formErrorMessage');
        for (const message of errorMessages) {
            const text = (message.textContent || '').trim();
            if (text && !message.classList.contains('d-none')) {
                return true;
            }
        }

        return !!contactForm.querySelector('.is-invalid, [aria-invalid="true"]');
    }

    function updateSubmitButtonState() {
        if (!submitBtn.length || submitBtn.data('submitting')) return;
        submitBtn.prop('disabled', hasValidationErrors());
    }

    // Initialize custom validation for other fields
    if (typeof setupStep1Validation === 'function') {
        setupStep1Validation("#contact-form-step");
    }

    setupEnhancedSelect(categorySelect, {
        existingDropdown: categorySelect ? categorySelect.parentElement?.querySelector('.purpose-dropdown') : null
    });

    if (phoneInput && window.intlTelInput) {
        const culture = (typeof currentCulture !== 'undefined' && currentCulture === 'ar-SA') ? 'ar' : 'en';
        const displayNames = new Intl.DisplayNames([culture], { type: "region" });

        const i18n = {
            searchPlaceholder: culture === 'ar' ? "بحث" : "Search"
        };
        const allCountries = window.intlTelInput.getCountryData();
        allCountries.forEach(c => {
            i18n[c.iso2] = displayNames.of(c.iso2.toUpperCase());
        });

        iti = window.intlTelInput(phoneInput, {
            nationalMode: true,
            autoPlaceholder: "off",
            initialCountry: "sa",
            placeholderNumberType: "MOBILE",
            loadUtils: () => import("https://cdn.jsdelivr.net/npm/intl-tel-input@25.12.5/build/js/utils.js"),
            i18n: i18n
        });

        phoneInput.addEventListener("beforeinput", e => {
            if (e.data && /\D/.test(e.data)) {
                e.preventDefault();
            }
        });
    }

    function setCountryCode() {
        if (!iti) return;
        const countryCode = iti.getSelectedCountryData().dialCode;
        $('#bkcountrycode').val(countryCode || '');
    }

    function validatePhone() {
        if (!phoneInput || !iti) return true;
        const errorBox = document.getElementById("phoneError");
        const mobileEl = phoneInput;

        clearPhoneError(mobileEl, errorBox);

        if (!mobileEl.value.trim()) {
            showPhoneError(
                mobileEl,
                errorBox,
                $(phoneInput).data('required-message') || 'This field is required'
            );
            return false;
        }
        if (/[^0-9\s()+-]/.test(mobileEl.value)) {
            showPhoneError(
                mobileEl,
                errorBox,
                $(phoneInput).data('error-message') || 'Mobile Number is Invalid'
            );
            return false;
        }

        const numberType = iti.getNumberType();
        const isValid = iti.isValidNumber();
        const isMobileType = numberType === intlTelInput.utils.numberType.MOBILE ||
            numberType === intlTelInput.utils.numberType.FIXED_LINE_OR_MOBILE;

        if (!(isValid && isMobileType)) {
            showPhoneError(
                mobileEl,
                errorBox,
                $(phoneInput).data('error-message') || 'Mobile Number is Invalid'
            );
            return false;
        } else {
            clearPhoneError(
                mobileEl,
                errorBox
            );
            return true;
        }
    }

    function handleFiles(files) {
        selectedFilesContainer.empty();
        $('#fileError').addClass('d-none').text('');

        if (uploadedFiles.length + files.length > maxFiles) {
            $('#fileError').removeClass('d-none').text(`You can upload a maximum of ${maxFiles} files.`);
            return;
        }

        $.each(files, function (i, file) {
            if (file.size > maxFileSize) {
                $('#fileError').removeClass('d-none').text(`${file.name}: File size exceeded`);
                return true;
            }

            const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
            if (!validTypes.includes(file.type)) {
                $('#fileError').removeClass('d-none').text(`${file.name}: File type not supported`);
                return true;
            }

            uploadedFiles.push(file);
            // 21-10-2026 Anas Mohammed (Issue-11): Use .text() when rendering selected filenames to prevent DOM XSS
            selectedFilesContainer.append($('<div class="mb-2"></div>').text(file.name));
        });
    }

    browseFilesButton.on('click', function () {
        fileInput.click();
    });

    fileInput.on('change', function (e) {
        const files = e.target.files;
        if (files && files.length) {
            handleFiles(files);
        }
        this.value = '';
    });

    if (phoneInput) {
        phoneInput.addEventListener("blur", function () {
            validatePhone();
            updateSubmitButtonState();
        });

        phoneInput.addEventListener("input", function () {
            validatePhone();
            updateSubmitButtonState();
        });
    }

    if (contactForm) {
        const observer = new MutationObserver(updateSubmitButtonState);
        observer.observe(contactForm, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class', 'aria-invalid']
        });

        contactForm.addEventListener('input', function () {
            setTimeout(updateSubmitButtonState, 0);
        });

        contactForm.addEventListener('change', function () {
            setTimeout(updateSubmitButtonState, 0);
        });

        updateSubmitButtonState();

        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();

            // Check custom validation (FirstName, LastName, Email, Category, Message)
            if (window.validateStep1 && !window.validateStep1()) {
                console.warn("Custom validation failed");
                updateSubmitButtonState();
                return;
            }

            if (!validatePhone()) {
                updateSubmitButtonState();
                return;
            }

            setCountryCode();

            const apiResponse = $('#apiResponse');

            const isArabic = typeof currentCulture !== 'undefined' && currentCulture === 'ar-SA';
            let submittingText = submitBtn.data('submitting-text');
            if (!submittingText || (isArabic && submittingText === 'Submitting...')) {
                submittingText = isArabic ? 'جاري الإرسال...' : 'Submitting...';
            }
            submitBtn.data('submitting', true).prop('disabled', true).text(submittingText);
            apiResponse.addClass('d-none').removeClass('alert alert-success alert-danger').text('');

            const formData = new FormData(contactForm);

            // Append uploaded files if they are not already in the form data
            // Since we use a hidden file input that might not be synced with our uploadedFiles array
            // we should clear any 'Documents' from formData and append from our array
            formData.delete('Documents');
            uploadedFiles.forEach(file => {
                formData.append('Documents', file);
            });

            fetch('/umbraco/surface/contactus/submit', {
                method: 'POST',
                body: formData
            })
                .then(response => response.json())
                .then(data => {
                    if (data.isSuccess) {
                        const successMsg = contactForm.getAttribute('data-success-message') || data.message;
                        apiResponse.addClass('alert alert-success').removeClass('d-none').text(successMsg);
                        contactForm.reset();
                        uploadedFiles = [];
                        selectedFilesContainer.empty();
                        if (iti) {
                            iti.setCountry('sa');
                        }
                    } else {
                        // 21-10-2026 Anas Mohammed (Issue-11): Safely extract array or dictionary validation errors and render via .text() to prevent XSS
                        let errorList = [];
                        if (Array.isArray(data?.errors)) {
                            errorList = data.errors;
                        } else if (data?.errors && typeof data.errors === 'object') {
                            errorList = Object.values(data.errors).flat();
                        }
                        const errorMsg = errorList.length > 0
                            ? errorList.join('\n')
                            : (data?.message || (typeof currentCulture !== 'undefined' && currentCulture === 'ar-SA'
                                ? 'حدث خطأ. يرجى المحاولة مرة أخرى لاحقاً.'
                                : 'An error occurred. Please try again later.'));
                        apiResponse.addClass('alert alert-danger').removeClass('d-none').text(errorMsg);
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    const isArabic = typeof currentCulture !== 'undefined' && currentCulture === 'ar-SA';
                    const errorText = isArabic ? 'حدث خطأ. يرجى المحاولة مرة أخرى لاحقاً.' : 'An error occurred. Please try again later.';
                    apiResponse.addClass('alert alert-danger').removeClass('d-none').text(errorText);
                })
                .finally(() => {
                    const isArabic = typeof currentCulture !== 'undefined' && currentCulture === 'ar-SA';
                    let defaultText = submitBtn.data('default-text');
                    if (!defaultText || (isArabic && defaultText === 'Submit')) {
                        defaultText = isArabic ? 'إرسال' : 'Submit';
                    }
                    submitBtn.data('submitting', false).text(defaultText);
                    updateSubmitButtonState();
                });
        });
    }

    // Copy contact values (phone/email) to clipboard when copy-icon is clicked
    $(document).on('click', 'img[alt="copy-icon"]', function () {
        var $icon = $(this); // حفظ العنصر اللي اتضغط عليه
        var $valueSpan = $icon.closest('.contact-item').find('.contact-value');

        if ($valueSpan.length) {
            var text = $valueSpan.text().trim();
            navigator.clipboard.writeText(text).then(function () {

                // 1. إنشاء عنصر النص "Copied" ووضعه بعد الأيقونة مباشرة
                var $feedback = $('<span class="copy-feedback" style="color: green; margin-left: 8px; font-size: 14px;">Copied!</span>');
                $icon.after($feedback);

                // 2. إخفاء الكلمة وحذفها تماماً بعد ثانية واحدة (1000 مللي ثانية)
                setTimeout(function () {
                    $feedback.fadeOut(300, function () {
                        $(this).remove();
                    });
                }, 1000);

            }).catch(function (err) {
                console.error('Copy failed', err);
            });
        }
    });
});
