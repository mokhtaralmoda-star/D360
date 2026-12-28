const feedbackScriptConfig = document.getElementById('feedbackScriptConfig');
const FEEDBACK_COOLDOWN_HOURS = parseInt(
    feedbackScriptConfig?.dataset.feedbackCooldownHours ?? '24',
    10
);
const ALREADY_SUBMITTED_MESSAGE =
    feedbackScriptConfig?.dataset.feedbackAlreadySubmittedMessage ??
    'You have already submitted feedback.';

function saveFeedbackCookie(pageId) {
    setCookieInHours(`twa_feedback_${pageId}`,
        'Submitted',
        FEEDBACK_COOLDOWN_HOURS
    );
}

document.addEventListener('DOMContentLoaded', function () {
    var feedbackNo = document.getElementById('feedbackNo');
    var feedbackYes = document.getElementById('feedbackYes');
    var feedbackForm = document.getElementById('pageFeedbackForm');
    var closeBtn = document.getElementById('closeFeedbackForm');
    var submitBtn = document.getElementById('submitFeedback');
    var feedbackStats = document.getElementById('feedbackStats');
    var feedbackSuccess = document.getElementById('feedbackSuccess');
    const validation = document.getElementById('feedbackValidation');
    const reasonValidationMessage = document.getElementById('reasonValidationMessage');
    const genderValidationMessage = document.getElementById('genderValidationMessage');

    function hideFieldValidationMessages() {
        if (reasonValidationMessage)
            reasonValidationMessage.classList.add('d-none');
        if (genderValidationMessage)
            genderValidationMessage.classList.add('d-none');
    }

    loadFeedbackStats();

    const pageId = document.getElementById('feedbackPageId').value;
    const cookieValue = getCookie(`twa_feedback_${pageId}`);
    if (cookieValue === 'Submitted') {
        feedbackSuccess.classList.remove('d-none');
        feedbackStats.classList.remove('d-none');
        feedbackYes.classList.add('d-none');
        feedbackNo.classList.add('d-none');
        document.querySelector('.feedback-question span').classList.add('d-none');
        if (feedbackForm) {
            feedbackForm.classList.add('d-none');
        }

        if (closeBtn) {
            closeBtn.classList.add('d-none');
        }
    }

    if (feedbackNo) {
        feedbackNo.addEventListener('click', function () {
            document.getElementById('feedbackIsUseful').value = 'false';
            loadFeedbackReasons();
            validation.classList.add('d-none');
            validation.innerText = '';
            hideFieldValidationMessages();
            feedbackNo.classList.add('active');
            feedbackYes.classList.remove('active');
            if (feedbackForm) {
                feedbackForm.classList.remove('d-none');
                if (feedbackStats)
                    feedbackStats.classList.add('d-none');
                if (feedbackSuccess)
                    feedbackSuccess.classList.add('d-none');
                if (closeBtn)
                    closeBtn.classList.remove('d-none');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.classList.add('feedback-submit');
                }
            }
        });
    }

    if (feedbackYes) {
        feedbackYes.addEventListener('click', function () {
            document.getElementById('feedbackIsUseful').value = 'true';
            loadFeedbackReasons();
            validation.classList.add('d-none');
            validation.innerText = '';
            hideFieldValidationMessages();
            feedbackYes.classList.add('active');
            feedbackNo.classList.remove('active');
            if (feedbackForm) {
                feedbackForm.classList.remove('d-none');
                if (feedbackStats)
                    feedbackStats.classList.add('d-none');
                if (feedbackSuccess)
                    feedbackSuccess.classList.add('d-none');
                if (closeBtn)
                    closeBtn.classList.remove('d-none');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.classList.add('feedback-submit');
                }
            }
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', function () {
            if (feedbackForm) {
                feedbackForm.classList.add('d-none');
                if (feedbackStats)
                    feedbackStats.classList.remove('d-none');
                if (feedbackSuccess)
                    feedbackSuccess.classList.add('d-none');
                loadFeedbackStats();
                if (closeBtn)
                    closeBtn.classList.add('d-none');
                feedbackYes.classList.remove('active');
                feedbackNo.classList.remove('active');
                feedbackYes.classList.remove('d-none');
                feedbackNo.classList.remove('d-none');
                document.querySelector('.feedback-question span').classList.remove('d-none');
                document.getElementById('feedbackIsUseful').value = '';
                document.getElementById('feedbackComment').value = '';
                document.getElementById('feedbackReasonsContainer').innerHTML = '';
                document.querySelectorAll('input[name="gender"]')
                    .forEach(x => x.checked = false);
                validation.classList.add('d-none');
                validation.innerText = '';
                hideFieldValidationMessages();
            }
        });
    }

    if (submitBtn) {
        submitBtn.addEventListener('click', function (e) {
            e.preventDefault();
            if (submitBtn.disabled)
                return;
            const pageId = document.getElementById('feedbackPageId').value;
            const cookieValue = getCookie(`twa_feedback_${pageId}`);
            if (cookieValue === 'Submitted') {
                validation.innerHTML = ALREADY_SUBMITTED_MESSAGE;
                validation.classList.remove('d-none');
                return;
            }
            validation.classList.add('d-none');
            validation.innerText = '';
            hideFieldValidationMessages();
            submitBtn.disabled = true;
            const serviceId = document.getElementById('feedbackServiceId').value;

            var commentEl = document.getElementById('feedbackComment');
            var comment = commentEl ? commentEl.value : '';
            var reasons = [];

            document.querySelectorAll('#feedbackReasonsContainer input[type="checkbox"]:checked')
                .forEach(function (el) { reasons.push(el.value); });

            var gender = document.querySelector('input[name="gender"]:checked');
            var genderVal = gender ? gender.value : '';
            const hasReasonError = reasons.length === 0;
            const hasGenderError = !genderVal;

            if (hasReasonError && reasonValidationMessage) {
                reasonValidationMessage.classList.remove('d-none');
            }

            if (hasGenderError && genderValidationMessage) {
                genderValidationMessage.classList.remove('d-none');
            }

            if (hasReasonError || hasGenderError) {
                submitBtn.disabled = false;
                return;
            }

            var payload = {
                FeedbackId: 0,
                PageId: parseInt(document.getElementById('feedbackPageId').value),
                PageUrl: window.location.href,
                IsUseful: document.getElementById('feedbackIsUseful').value === 'true',
                Gender: genderVal,
                FeedbackText: comment,
                ReasonIds: reasons.join(','),
                UserIdentifier: getUserIdentifier(),
                UserIpAddress: '',
                BrowserFingerprint: getBrowserFingerprint(),
                CultureId: parseInt(document.getElementById('feedbackCultureId').value)
            };
            const loader = document.getElementById('loader');
            if (loader)
                loader.style.display = 'block';

            fetch('/umbraco/surface/DamageAssesment/SaveFeedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
                .then(response => response.json())
                .then(async data => {
                    if (data.isSuccess || data.IsSuccess) {
                        saveFeedbackCookie(pageId);
                        if (feedbackForm) {
                            feedbackForm.classList.add('d-none');
                            if (feedbackStats)
                                feedbackStats.classList.remove('d-none');
                            if (closeBtn)
                                closeBtn.classList.add('d-none');
                            await loadFeedbackStats();
                            if (feedbackSuccess) {
                                feedbackSuccess.classList.remove('d-none');
                            }
                            if (feedbackStats) {
                                feedbackStats.classList.remove('d-none');
                            }
                            document.querySelector('.feedback-question span').classList.add('d-none');
                            feedbackYes.classList.remove('active');
                            feedbackNo.classList.remove('active');
                            feedbackYes.classList.add('d-none');
                            feedbackNo.classList.add('d-none');
                            document.getElementById('feedbackIsUseful').value = '';
                            document.getElementById('feedbackComment').value = '';
                            document.getElementById('feedbackReasonsContainer').innerHTML = '';
                            document.querySelectorAll('#feedbackReasonsContainer input[type="checkbox"]')
                                .forEach(x => x.checked = false);

                            document.querySelectorAll('input[name="gender"]')
                                .forEach(x => x.checked = false);
                        }
                    }
                })
                .catch(error => { console.error('Feedback save failed', error); })
                .finally(() => {
                    if (loader)
                        loader.style.display = 'none';
                    if (submitBtn)
                        submitBtn.disabled = false;
                });
        });
    }
});

async function loadFeedbackReasons() {
    try {
        const response = await fetch('/umbraco/surface/DamageAssesment/GetFeedbackMaster');
        const result = await response.json();
        const container = document.getElementById('feedbackReasonsContainer');
        if (!container)
            return;
        container.innerHTML = '';
        const reasons = result.data || result.Data || [];
        const isUseful = document.getElementById('feedbackIsUseful').value;
        const filteredReasons = reasons.filter(item => {
            const itemIsUseful = item.isUseful ?? item.IsUseful;
            return String(itemIsUseful) === String(isUseful);
        });
        filteredReasons.forEach(function (item) {
            const text = document.getElementById('feedbackCultureId').value == '1'
                ? item.arabicName || item.ArabicName
                : item.englishName || item.EnglishName;
            const id = item.feedbackID || item.FeedbackID || item.FeedbackId;
            container.insertAdjacentHTML(
                'beforeend',
                `<div class="checkbox-option d-flex align-items-center gap-2 mb-3">
                     <div class="checkbox-control">
                         <input class="custom-checkbox custom-checkbox-input" type="checkbox" value="${id}" id="reason_${id}" />
                         <label class="custom-checkbox-label" for="reason_${id}"></label>
                     </div>
                     <span class="checkbox-text">
                         ${text}
                     </span>
                </div>`
            );
        });
    }
    catch (error) { console.error('Error loading feedback reasons', error); }
}

async function loadFeedbackStats() {
    try {
        const pageId = document.getElementById('feedbackPageId').value;
        const serviceId = document.getElementById('feedbackServiceId').value;
        const cultureId = document.getElementById('feedbackCultureId').value;

        const response = await fetch(
            `/umbraco/surface/DamageAssesment/GetTWAPageFeedbackRating?pageId=${encodeURIComponent(pageId)}&serviceId=${encodeURIComponent(serviceId)}&cultureId=${encodeURIComponent(cultureId)}`
        );

        const result = await response.json();

        if (!result.data)
            return;

        const percentage = result.data.usefulCountPercentage || 0;
        const count = result.data.feedbackCount || 0;
        const template = document.getElementById('feedbackTemplate').value;

        const text = template.replace('{0}', percentage)
            .replace('{1}', count);
        document.getElementById('feedbackStats').innerText = text;
    }
    catch (error) {
        console.error('Feedback Stats Error', error);
    }
}

function getBrowserFingerprint() {
    const userAgent = navigator.userAgent;
    if (userAgent.includes('Edg'))
        return 'Microsoft Edge';
    if (userAgent.includes('Chrome'))
        return 'Google Chrome';
    if (userAgent.includes('Firefox'))
        return 'Mozilla Firefox';
    if (userAgent.includes('Safari'))
        return 'Safari';
    return 'Unknown Browser';
}

function getUserIdentifier() {
    let userId = localStorage.getItem('twa-user-id');
    if (!userId) {
        userId = crypto.randomUUID();
        localStorage.setItem('twa-user-id', userId);
    }
    return userId;
}