let isVoiceEnabled = false;
let lastAnnouncedSection = null;
let currentlyHighlighted = null;
let currentSection = null;

// ---------------- ANNOUNCER ----------------
function announce(element) {
    if (!element) return;

    const msg = getSpeakText(element);

    let finalMessage = "";

    const section = getCurrentSection(element);

    if (section && currentSection !== section) {

        currentSection = section;

        const title = getSectionTitle(section);

        if (title) {
            finalMessage = `Entering: ${title} section`;
        }
    }

    if (msg) {
        finalMessage = finalMessage
            ? `${finalMessage}. ${msg}`
            : msg;
    }

    if (!finalMessage) return;

    if (lastAnnouncedSection !== finalMessage) {
        executeVoiceAnnouncer(finalMessage);
        lastAnnouncedSection = finalMessage;
    }
}
function getCurrentSection(element) {
    if (!element) return null;

    return (
        element.closest(".voice-section") ||
        element.closest(".review-card") ||
        element.closest(".accordion-item") ||
        element.closest(".modal") ||
        element.closest("section")
    );
}

function getSectionTitle(section) {
    if (!section) return null;

    const heading = section.querySelector("h1,h2,h3,h4,h5,h6");

    return heading ? heading.innerText.trim() : null;
}

function getSpeakText(element) {

    if (!element) return "";

    // 1. data-speak
    const speakElement = element.closest("[data-speak]");
    if (speakElement) {
        return speakElement.getAttribute("data-speak");
    }

    // 2. Label
    if (element.id) {
        const label = document.querySelector(`label[for="${element.id}"]`);
        if (label) {
            return `Entering: ${label.innerText.trim()}`;
        }
    }

    // 3. aria-label
    if (element.getAttribute("aria-label")) {
        return `Entering: ${element.getAttribute("aria-label")}`;
    }

    // 4. placeholder
    if (element.placeholder) {
        return `Entering: ${element.placeholder}`;
    }

    // 5. button text
    if (element.tagName === "BUTTON" || element.tagName === "A") {
        const text = element.innerText.trim();
        if (text) {
            return `Entering: ${text}`;
        }
    }

    return "";
}

// ---------------- SINGLE HIGHLIGHT CONTROLLER ----------------
function setHighlight(element) {
    if (!isVoiceEnabled || !element) return;

    // remove previous highlight
    if (currentlyHighlighted && currentlyHighlighted !== element) {
        currentlyHighlighted.classList.remove("voice-highlight");
    }

    // set new highlight
    currentlyHighlighted = element;
    currentlyHighlighted.classList.add("voice-highlight");
}

// ---------------- TAB / KEYBOARD ----------------
function handleGlobalFocus(event) {

    if (!isVoiceEnabled) return;

    const element = event.target;

    announce(element);

    const speakElement = element.closest("[data-speak]");

    if (speakElement) {
        setHighlight(speakElement);
    }
}

// ---------------- MOUSE HOVER ----------------
function handleGlobalMouseOver(event) {

    if (!isVoiceEnabled) return;

    const element = event.target;

    if (element.contains?.(event.relatedTarget)) return;

    announce(element);

    const speakElement = element.closest("[data-speak]");

    if (speakElement) {
        setHighlight(speakElement);
    }
}

// ---------------- MOUSE OUT ----------------
function handleGlobalMouseOut(event) {
    if (!isVoiceEnabled) return;

    const element = event.target;

    const next = event.relatedTarget;

    if (!next || !element.contains(next)) {
        lastAnnouncedSection = null;
    }
}

// ---------------- CLICK RESET ----------------
function handleGlobalClick(event) {
    if (!event.target.closest("[data-speak]")) {
        lastAnnouncedSection = null;
        currentSection = null;
    }
}

// ---------------- TOGGLE ----------------
function toggleVoiceAssistant(buttonElement) {
    isVoiceEnabled = !isVoiceEnabled;

    buttonElement.classList.toggle("voice-active", isVoiceEnabled);
    document.body.classList.toggle("voice-assistant-active", isVoiceEnabled);

    if (isVoiceEnabled) {
        executeVoiceAnnouncer("Voice assistant enabled.");

        document.addEventListener("focusin", handleGlobalFocus);
        document.addEventListener("mouseover", handleGlobalMouseOver);
        document.addEventListener("mouseout", handleGlobalMouseOut);
        document.addEventListener("click", handleGlobalClick);

        // optional UX improvement
        window.scrollTo({ top: 0, behavior: "smooth" });

        const first = document.querySelector(".how-know-btn");
        if (first) {
            setTimeout(() => first.focus(), 300);
        }

    } else {
        window.speechSynthesis.cancel();

        document.removeEventListener("focusin", handleGlobalFocus);
        document.removeEventListener("mouseover", handleGlobalMouseOver);
        document.removeEventListener("mouseout", handleGlobalMouseOut);
        document.removeEventListener("click", handleGlobalClick);

        if (currentlyHighlighted) {
            currentlyHighlighted.classList.remove("voice-highlight");
            currentlyHighlighted = null;
        }

        lastAnnouncedSection = null;
        currentSection = null;
    }
}

// ---------------- SPEECH ENGINE ----------------
function executeVoiceAnnouncer(textToSpeak) {
    if (!textToSpeak) return;

    window.speechSynthesis.cancel();

    const voiceRequest = new SpeechSynthesisUtterance(textToSpeak);
    voiceRequest.volume = 1;
    voiceRequest.rate = 0.95;
    voiceRequest.pitch = 1;

    window.speechSynthesis.speak(voiceRequest);
}