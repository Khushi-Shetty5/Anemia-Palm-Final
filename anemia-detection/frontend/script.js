(() => {
  const API_URL = "http://localhost:8000/predict";

  let palmFile = null;
  let palmFingerprint = null;
  let lipFile = null;
  let lipFingerprint = null;
  let currentLanguage = "en";
  let lastResult = null;

  const i18n = {
    en: {
      title: "Non-Invasive AI-Based Anemia Risk Detection System",
      subtitle:
        "Upload palm and lip images to receive a non-invasive anemia risk screening.",
      voiceGuidance: "Voice Guidance",
      instructionsTitle: "How to Capture Images",
      instruction1: "Ensure good natural lighting and avoid strong shadows.",
      instruction2:
        "For palm image, open your hand fully and keep it close to the camera.",
      instruction3:
        "For lip image, keep your lips gently closed and look straight at the camera.",
      instruction4:
        "Avoid filters or beauty modes and keep the camera steady.",
      instLight: "Bright light",
      instPalm: "Palm open",
      instLips: "Lips clear",
      instNoFilter: "No filters",
      palmTitle: "Palm Image",
      palmHint: "Upload a clear photo of your palm (JPG or PNG, max 5MB).",
      uploadPalm: "Choose ✋",
      lipTitle: "Lip Image",
      lipHint: "Upload a clear photo of your lips (JPG or PNG, max 5MB).",
      uploadLip: "Choose 👄",
      analyzeButton: "Analyze Anemia Risk",
      resultTitle: "Screening Result",
      probabilityLabel: "Estimated Probability:",
      descriptionLabel: "Summary:",
      recommendationsLabel: "Recommendations:",
      disclaimer:
        "This is a screening tool only and does not replace professional medical diagnosis. Always consult a qualified healthcare provider for medical advice.",
      downloadReport: "Download Text Report",
      historyTitle: "Recent Screenings",
      historyHint: "Only stored on this device (last 5 results).",
      footerNote:
        "This system uses a placeholder AI model for demonstration. Actual clinical use requires validated medical models and approval.",
    },
    hi: {
      title: "गैर-आक्रामक एआई आधारित एनीमिया जोखिम जाँच प्रणाली",
      subtitle:
        "एनीमिया जोखिम की गैर-आक्रामक स्क्रीनिंग के लिए अपनी हथेली और होंठों की तस्वीर अपलोड करें।",
      voiceGuidance: "वॉइस मार्गदर्शन",
      instructionsTitle: "चित्र कैसे लें",
      instruction1:
        "अच्छी प्राकृतिक रोशनी रखें और गहरी छाया से बचें।",
      instruction2:
        "हथेली की तस्वीर के लिए अपना हाथ पूरा खोलें और कैमरे के पास रखें।",
      instruction3:
        "होंठों की तस्वीर के लिए होंठ सामान्य रूप से बंद रखें और सीधे कैमरे की ओर देखें।",
      instruction4:
        "फिल्टर या ब्यूटी मोड का उपयोग न करें और कैमरा स्थिर रखें।",
      instLight: "अच्छी रोशनी",
      instPalm: "हथेली खुली",
      instLips: "होंठ साफ",
      instNoFilter: "फिल्टर नहीं",
      palmTitle: "हथेली की तस्वीर",
      palmHint: "अपनी हथेली की साफ तस्वीर अपलोड करें (JPG या PNG, अधिकतम 5MB)।",
      uploadPalm: "चुनें ✋",
      lipTitle: "होंठों की तस्वीर",
      lipHint: "अपने होंठों की साफ तस्वीर अपलोड करें (JPG या PNG, अधिकतम 5MB)।",
      uploadLip: "चुनें 👄",
      analyzeButton: "एनीमिया जोखिम विश्लेषण करें",
      resultTitle: "स्क्रीनिंग परिणाम",
      probabilityLabel: "अनुमानित संभावना:",
      descriptionLabel: "सारांश:",
      recommendationsLabel: "सुझाव:",
      disclaimer:
        "यह केवल स्क्रीनिंग उपकरण है, यह चिकित्सीय निदान का विकल्प नहीं है। किसी भी समस्या के लिए हमेशा योग्य चिकित्सक से सलाह लें।",
      downloadReport: "टेक्स्ट रिपोर्ट डाउनलोड करें",
      historyTitle: "हाल की स्क्रीनिंग",
      historyHint: "केवल इस डिवाइस पर संग्रहीत (अधिकतम 5 परिणाम)।",
      footerNote:
        "यह प्रणाली प्रदर्शन के लिए प्लेसहोल्डर एआई मॉडल का उपयोग करती है। वास्तविक चिकित्सीय उपयोग के लिए सत्यापित मॉडल और स्वीकृति आवश्यक है।",
    },
  };

  function applyLanguage(lang) {
    currentLanguage = lang;
    const dict = i18n[lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });
  }

  function formatPercentage(prob) {
    return `${(prob * 100).toFixed(1)}%`;
  }

  function updateRiskBadge(riskLevel) {
    const badge = document.getElementById("riskBadge");
    badge.classList.remove(
      "risk-badge-neutral",
      "risk-badge-low",
      "risk-badge-moderate",
      "risk-badge-high"
    );

    const normalized = (riskLevel || "").toLowerCase();
    if (normalized.includes("low")) {
      badge.classList.add("risk-badge-low");
    } else if (normalized.includes("moderate")) {
      badge.classList.add("risk-badge-moderate");
    } else if (normalized.includes("high")) {
      badge.classList.add("risk-badge-high");
    } else {
      badge.classList.add("risk-badge-neutral");
    }
  }

  async function computeFileFingerprint(file) {
    const fallback = `sig:${file.name}|${file.size}|${file.lastModified}|${file.type}`;
    try {
      if (
        window.crypto &&
        window.crypto.subtle &&
        typeof file.arrayBuffer === "function"
      ) {
        const buffer = await file.arrayBuffer();
        const digest = await window.crypto.subtle.digest("SHA-256", buffer);
        const bytes = new Uint8Array(digest);
        let hex = "";
        for (let i = 0; i < bytes.length; i++) {
          hex += bytes[i].toString(16).padStart(2, "0");
        }
        return `sha256:${hex}`;
      }
    } catch {
      // Fall back to signature (works even on insecure contexts like file://).
    }
    return fallback;
  }

  function sameImageMessage() {
    return currentLanguage === "hi"
      ? "हथेली और होंठों के लिए अलग-अलग तस्वीरें चुनें (एक ही फोटो नहीं)।"
      : "Please choose different photos for palm and lips (not the same image).";
  }

  function clearErrors() {
    document.getElementById("palmError").textContent = "";
    document.getElementById("lipError").textContent = "";
    document.getElementById("overallError").textContent = "";
  }

  function validateFiles() {
    clearErrors();
    let isValid = true;

    if (!palmFile) {
      document.getElementById("palmError").textContent =
        currentLanguage === "hi"
          ? "कृपया हथेली की तस्वीर चुनें।"
          : "Please select a palm image.";
      isValid = false;
    } else if (!palmFile.type.startsWith("image/")) {
      document.getElementById("palmError").textContent =
        currentLanguage === "hi"
          ? "फ़ाइल एक मान्य छवि होनी चाहिए।"
          : "File must be a valid image.";
      isValid = false;
    } else if (palmFile.size > 5 * 1024 * 1024) {
      document.getElementById("palmError").textContent =
        currentLanguage === "hi"
          ? "फ़ाइल आकार 5MB से कम होना चाहिए।"
          : "File size must be less than 5MB.";
      isValid = false;
    } else if (!palmFingerprint) {
      isValid = false;
    }

    if (!lipFile) {
      document.getElementById("lipError").textContent =
        currentLanguage === "hi"
          ? "कृपया होंठों की तस्वीर चुनें।"
          : "Please select a lip image.";
      isValid = false;
    } else if (!lipFile.type.startsWith("image/")) {
      document.getElementById("lipError").textContent =
        currentLanguage === "hi"
          ? "फ़ाइल एक मान्य छवि होनी चाहिए।"
          : "File must be a valid image.";
      isValid = false;
    } else if (lipFile.size > 5 * 1024 * 1024) {
      document.getElementById("lipError").textContent =
        currentLanguage === "hi"
          ? "फ़ाइल आकार 5MB से कम होना चाहिए।"
          : "File size must be less than 5MB.";
      isValid = false;
    } else if (!lipFingerprint) {
      isValid = false;
    }

    if (
      palmFile &&
      lipFile &&
      palmFingerprint &&
      lipFingerprint &&
      palmFingerprint === lipFingerprint
    ) {
      const msg = sameImageMessage();
      document.getElementById("palmError").textContent = msg;
      document.getElementById("lipError").textContent = msg;
      document.getElementById("overallError").textContent = msg;
      isValid = false;
    }

    const analyzeBtn = document.getElementById("analyzeBtn");
    analyzeBtn.disabled = !isValid;

    return isValid;
  }

  function showPreview(file, imgElementId, containerId) {
    const container = document.getElementById(containerId);
    const img = document.getElementById(imgElementId);

    if (!file) {
      container.style.display = "none";
      img.src = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
      container.style.display = "block";
    };
    reader.readAsDataURL(file);
  }

  function setLoading(isLoading) {
    const btn = document.getElementById("analyzeBtn");
    const spinner = document.getElementById("analyzeSpinner");
    btn.disabled = isLoading;
    spinner.style.display = isLoading ? "inline-block" : "none";
  }

  function saveToHistory(entry) {
    try {
      const key = "anemiaHistory";
      const existing = localStorage.getItem(key);
      const history = existing ? JSON.parse(existing) : [];
      history.unshift(entry);
      const trimmed = history.slice(0, 5);
      localStorage.setItem(key, JSON.stringify(trimmed));
      renderHistory(trimmed);
    } catch {
      // If localStorage fails, history is simply not persisted.
    }
  }

  function loadHistory() {
    try {
      const key = "anemiaHistory";
      const existing = localStorage.getItem(key);
      if (!existing) {
        renderHistory([]);
        return;
      }
      const history = JSON.parse(existing);
      renderHistory(Array.isArray(history) ? history : []);
    } catch {
      renderHistory([]);
    }
  }

  function renderHistory(history) {
    const list = document.getElementById("historyList");
    list.innerHTML = "";
    if (!history || history.length === 0) {
      const li = document.createElement("li");
      li.textContent =
        currentLanguage === "hi"
          ? "अभी तक कोई परिणाम सहेजा नहीं गया है।"
          : "No screenings saved yet.";
      li.style.fontSize = "0.9rem";
      li.style.color = "#78909c";
      list.appendChild(li);
      return;
    }

    history.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const left = document.createElement("div");
      left.className = "history-left";

      const dateEl = document.createElement("span");
      dateEl.className = "history-date";
      dateEl.textContent = item.date;

      const summaryEl = document.createElement("span");
      summaryEl.className = "history-summary";
      summaryEl.textContent = `${item.probability} • ${item.description}`;

      left.appendChild(dateEl);
      left.appendChild(summaryEl);

      const right = document.createElement("span");
      right.className = "history-risk";
      const riskLower = (item.risk_level || "").toLowerCase();
      if (riskLower.includes("low")) {
        right.classList.add("low");
      } else if (riskLower.includes("moderate")) {
        right.classList.add("moderate");
      } else if (riskLower.includes("high")) {
        right.classList.add("high");
      }
      right.textContent = item.risk_level;

      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  function updateResultCard(data) {
    lastResult = data;
    const prob = typeof data.probability === "number" ? data.probability : 0;
    const probabilityText = formatPercentage(prob);

    document.getElementById("probabilityValue").textContent = probabilityText;
    document.getElementById("riskLevelLabel").textContent = data.risk_level;
    document.getElementById("descriptionValue").textContent = data.description;

    const list = document.getElementById("recommendationsList");
    list.innerHTML = "";
    if (Array.isArray(data.recommendations)) {
      data.recommendations.forEach((rec) => {
        const li = document.createElement("li");
        li.textContent = rec;
        list.appendChild(li);
      });
    }

    updateRiskBadge(data.risk_level);

    const card = document.getElementById("resultCard");
    card.classList.add("visible");

    const entry = {
      date: new Date().toLocaleString(),
      probability: probabilityText,
      risk_level: data.risk_level,
      description: data.description,
    };
    saveToHistory(entry);
  }

  function generateReportText() {
    if (!lastResult) {
      return "";
    }
    const lines = [];
    lines.push("Non-Invasive AI-Based Anemia Risk Detection System");
    lines.push("--------------------------------------------------");
    lines.push(`Date: ${new Date().toLocaleString()}`);
    lines.push("");
    lines.push(`Estimated Probability: ${formatPercentage(lastResult.probability)}`);
    lines.push(`Risk Level: ${lastResult.risk_level}`);
    lines.push("");
    lines.push("Summary:");
    lines.push(lastResult.description);
    lines.push("");
    lines.push("Recommendations:");
    (lastResult.recommendations || []).forEach((rec, index) => {
      lines.push(`${index + 1}. ${rec}`);
    });
    lines.push("");
    lines.push(
      "Note: This report is generated using a placeholder AI model and is for demonstration only. It is not a medical diagnosis."
    );
    return lines.join("\n");
  }

  function downloadReport() {
    if (!lastResult) {
      document.getElementById("overallError").textContent =
        currentLanguage === "hi"
          ? "कृपया पहले विश्लेषण चलाएँ, फिर रिपोर्ट डाउनलोड करें।"
          : "Please run an analysis before downloading the report.";
      return;
    }
    const text = generateReportText();
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anemia_screening_report.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function speakGuidance() {
    if (!("speechSynthesis" in window)) {
      document.getElementById("overallError").textContent =
        currentLanguage === "hi"
          ? "आपका ब्राउज़र वॉइस मार्गदर्शन का समर्थन नहीं करता।"
          : "Your browser does not support voice guidance.";
      return;
    }

    const dict = i18n[currentLanguage];
    const text =
      currentLanguage === "hi"
        ? "कृपया अच्छी रोशनी में अपनी हथेली और होंठों की साफ तस्वीर लें, दोनों छवियाँ चुनें और फिर एनीमिया जोखिम विश्लेषण बटन दबाएँ।"
        : "Please capture clear photos of your palm and lips in good lighting, select both images, and then press the Analyze Anemia Risk button.";

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentLanguage === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  async function sendPredictionRequest() {
    if (!validateFiles()) {
      return;
    }
    clearErrors();
    setLoading(true);

    const formData = new FormData();
    formData.append("palm_image", palmFile);
    formData.append("lip_image", lipFile);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let detailMessage =
          currentLanguage === "hi"
            ? "सर्वर से त्रुटि प्राप्त हुई।"
            : "Received an error from the server.";

        try {
          const errorData = await response.json();
          if (errorData && errorData.detail) {
            if (typeof errorData.detail === "string") {
              detailMessage = errorData.detail;
            } else if (typeof errorData.detail === "object") {
              const firstKey = Object.keys(errorData.detail)[0];
              if (firstKey) {
                detailMessage = errorData.detail[firstKey];
              }
            }
          }
        } catch {
          // Ignore JSON parse errors and use generic message.
        }

        document.getElementById("overallError").textContent = detailMessage;
        return;
      }

      const data = await response.json();
      if (
        typeof data.probability !== "number" ||
        typeof data.risk_level !== "string"
      ) {
        document.getElementById("overallError").textContent =
          currentLanguage === "hi"
            ? "अनपेक्षित प्रतिक्रिया प्राप्त हुई।"
            : "Received an unexpected response from the server.";
        return;
      }

      updateResultCard(data);
    } catch (error) {
      document.getElementById("overallError").textContent =
        currentLanguage === "hi"
          ? "नेटवर्क त्रुटि। कृपया सुनिश्चित करें कि सर्वर चल रहा है।"
          : "Network error. Please ensure the backend server is running.";
    } finally {
      setLoading(false);
    }
  }

  function init() {
    const palmInput = document.getElementById("palmInput");
    const lipInput = document.getElementById("lipInput");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const languageToggle = document.getElementById("languageToggle");
    const voiceGuidanceBtn = document.getElementById("voiceGuidanceBtn");
    const downloadReportBtn = document.getElementById("downloadReportBtn");

    applyLanguage(currentLanguage);
    loadHistory();

    async function handleSelection(kind, file, inputEl) {
      clearErrors();
      analyzeBtn.disabled = true;

      if (!file) {
        if (kind === "palm") {
          palmFile = null;
          palmFingerprint = null;
          showPreview(null, "palmPreview", "palmPreviewContainer");
        } else {
          lipFile = null;
          lipFingerprint = null;
          showPreview(null, "lipPreview", "lipPreviewContainer");
        }
        validateFiles();
        return;
      }

      if (!file.type || !file.type.startsWith("image/")) {
        const msg =
          currentLanguage === "hi"
            ? "फ़ाइल एक मान्य छवि होनी चाहिए।"
            : "File must be a valid image.";
        document.getElementById(kind === "palm" ? "palmError" : "lipError").textContent =
          msg;
        inputEl.value = "";
        if (kind === "palm") {
          palmFile = null;
          palmFingerprint = null;
          showPreview(null, "palmPreview", "palmPreviewContainer");
        } else {
          lipFile = null;
          lipFingerprint = null;
          showPreview(null, "lipPreview", "lipPreviewContainer");
        }
        validateFiles();
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        const msg =
          currentLanguage === "hi"
            ? "फ़ाइल आकार 5MB से कम होना चाहिए।"
            : "File size must be less than 5MB.";
        document.getElementById(kind === "palm" ? "palmError" : "lipError").textContent =
          msg;
        inputEl.value = "";
        if (kind === "palm") {
          palmFile = null;
          palmFingerprint = null;
          showPreview(null, "palmPreview", "palmPreviewContainer");
        } else {
          lipFile = null;
          lipFingerprint = null;
          showPreview(null, "lipPreview", "lipPreviewContainer");
        }
        validateFiles();
        return;
      }

      const fingerprint = await computeFileFingerprint(file);
      const otherFingerprint = kind === "palm" ? lipFingerprint : palmFingerprint;

      if (otherFingerprint && fingerprint === otherFingerprint) {
        const msg = sameImageMessage();
        document.getElementById(kind === "palm" ? "palmError" : "lipError").textContent =
          msg;
        document.getElementById("overallError").textContent = msg;
        inputEl.value = "";
        if (kind === "palm") {
          palmFile = null;
          palmFingerprint = null;
          showPreview(null, "palmPreview", "palmPreviewContainer");
        } else {
          lipFile = null;
          lipFingerprint = null;
          showPreview(null, "lipPreview", "lipPreviewContainer");
        }
        validateFiles();
        return;
      }

      if (kind === "palm") {
        palmFile = file;
        palmFingerprint = fingerprint;
        showPreview(palmFile, "palmPreview", "palmPreviewContainer");
      } else {
        lipFile = file;
        lipFingerprint = fingerprint;
        showPreview(lipFile, "lipPreview", "lipPreviewContainer");
      }

      validateFiles();
    }

    palmInput.addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      await handleSelection("palm", file || null, palmInput);
    });

    lipInput.addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      await handleSelection("lip", file || null, lipInput);
    });

    analyzeBtn.addEventListener("click", () => {
      if (!analyzeBtn.disabled) {
        sendPredictionRequest();
      }
    });

    languageToggle.addEventListener("click", () => {
      currentLanguage = currentLanguage === "en" ? "hi" : "en";
      applyLanguage(currentLanguage);
      loadHistory();
      validateFiles();
    });

    voiceGuidanceBtn.addEventListener("click", () => {
      speakGuidance();
    });

    downloadReportBtn.addEventListener("click", () => {
      downloadReport();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

