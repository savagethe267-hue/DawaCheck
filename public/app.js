(function () {
  const VISITOR_STORAGE_KEY = 'dawacheck_visitor_scans';

  const SAMPLE_PREVIEWS = {
    augmentin: 'https://lh3.googleusercontent.com/aida/ALJJyrC9Rt-L2u0J5xm-7eVqzsgUQ_aO83XwrPLJhS413AiW3KdYU8XdE-YH4KF-OrnrsI8KE49kHZzGtt7Wy65UvLwve0JGqU-bCau1JRsQdyr7nSFLRM2p8uN6QspQrPZMD_0zYk-0nAk56YXkxgWJPRI7mQXP5i9mTRzIZpg_NY__k8qtrhJnfls-qQctpOGLAk0z4_tTb1Ud7BRS2HwkC-dMk4VXCK0rZQi4xFAQoKK1TAvBGeK4DHmAO317AcYE85w_Gig',
    pand: 'https://lh3.googleusercontent.com/aida/ALJJyrCnrFKfLkiwsUv5_l5OWxg0GMEPSTRO3t23--59JvR7WMdsKlwefpfN4x_XOTVPkujlzImpJLXop_IM8W7C7gVU-QQEuPg1-vxHlJ-5WbHHYbLKW1kviylGFyKm9pEjHidg8fIYrOiyo875203H-PMPc6Upa0nwBLOO7P3M9i63ecPL8b6-R4vptDRmrsKtpAUpXPunEaP07LoQKCCfLdML1nK8K6BygxmB-vHaKuZm8xaTSnvybJAaVUhJC_bk'
  };

  const state = {
    currentResult: null,
    lastImageFile: null,
    lastImageDataUrl: null,
    cameraStream: null,
    facingMode: 'environment',
    adminChecks: [],
    visitorScans: [],
    adminPin: null
  };

  const els = {
    apiStatusBtn: document.getElementById('btn-api-status'),
    apiStatusDot: document.getElementById('api-status-dot'),
    apiStatusText: document.getElementById('api-status-text'),
    apiKeyBanner: document.getElementById('api-key-banner'),
    recheckEnvBtn: document.getElementById('btn-recheck-env'),
    errorBanner: document.getElementById('error-banner'),
    errorBannerText: document.getElementById('error-banner-text'),
    dismissErrorBtn: document.getElementById('btn-dismiss-error'),
    adminToggleBtn: document.getElementById('btn-admin-toggle'),
    adminLockIcon: document.getElementById('admin-lock-icon'),
    adminLockLabel: document.getElementById('admin-lock-label'),
    adminHistoryBadge: document.getElementById('admin-history-badge'),
    themeToggleBtn: document.getElementById('btn-theme-toggle'),
    themeIcon: document.getElementById('theme-icon'),
    familyChecksCount: document.getElementById('family-checks-count'),

    dropzone: document.getElementById('dropzone'),
    dropzonePreviewWrap: document.getElementById('dropzone-preview-wrap'),
    dropzonePreviewImg: document.getElementById('dropzone-preview-img'),
    dropzoneEmptyIcon: document.getElementById('dropzone-empty-icon'),
    clearPreviewBtn: document.getElementById('btn-clear-preview'),
    reanalyzeBtn: document.getElementById('btn-reanalyze'),
    scanOverlay: document.getElementById('scan-overlay'),
    scanStatusText: document.getElementById('scan-status-text'),
    step1Icon: document.getElementById('step-1-icon'),
    step2Icon: document.getElementById('step-2-icon'),
    step3Icon: document.getElementById('step-3-icon'),

    fileInput: document.getElementById('strip-file-input'),
    cameraFallbackInput: document.getElementById('strip-camera-fallback-input'),
    takePhotoBtn: document.getElementById('btn-take-photo'),
    uploadPhotoBtn: document.getElementById('btn-upload-photo'),

    resultCardsGrid: document.getElementById('result-cards-grid'),
    reportEmptyState: document.getElementById('report-empty-state'),
    reportContent: document.getElementById('report-content'),
    resultImage: document.getElementById('result-image'),
    resultName: document.getElementById('result-name'),
    resultAuthBadge: document.getElementById('result-auth-badge'),
    resultAuthBadgeIcon: document.getElementById('result-auth-badge-icon'),
    resultAuthBadgeText: document.getElementById('result-auth-badge-text'),
    resultComposition: document.getElementById('result-composition'),
    resultBatch: document.getElementById('result-batch'),
    resultConfidenceValue: document.getElementById('result-confidence-value'),
    resultConfidenceBar: document.getElementById('result-confidence-bar'),
    resultCategory: document.getElementById('result-category'),
    resultPurpose: document.getElementById('result-purpose'),
    resultAuthIconWrap: document.getElementById('result-auth-icon-wrap'),
    resultAuthIcon: document.getElementById('result-auth-icon'),
    resultAuthPill: document.getElementById('result-auth-pill'),
    resultAuthDetail: document.getElementById('result-auth-detail'),
    resultAuthIndicators: document.getElementById('result-auth-indicators'),
    resultExpiryIconWrap: document.getElementById('result-expiry-icon-wrap'),
    resultExpiryIcon: document.getElementById('result-expiry-icon'),
    resultExpiryPill: document.getElementById('result-expiry-pill'),
    resultExpiryDate: document.getElementById('result-expiry-date'),
    resultExpiryNote: document.getElementById('result-expiry-note'),
    resultExpiryShelfLabel: document.getElementById('result-expiry-shelf-label'),
    resultExpiryBar: document.getElementById('result-expiry-bar'),
    resultDosePopulation: document.getElementById('result-dose-population'),
    resultDoseTags: document.getElementById('result-dose-tags'),
    resultDoseDetail: document.getElementById('result-dose-detail'),
    resultDoseMax: document.getElementById('result-dose-max'),
    resultDoseWarning: document.getElementById('result-dose-warning'),
    resultDisclaimer: document.getElementById('result-disclaimer'),
    saveCabinetBtn: document.getElementById('btn-save-cabinet'),

    visitorChecksSection: document.getElementById('visitor-checks-section'),
    visitorChecksSubtitle: document.getElementById('visitor-checks-subtitle'),
    visitorChecksGrid: document.getElementById('visitor-checks-grid'),

    recentChecksSubtitle: document.getElementById('recent-checks-subtitle'),
    recentChecksLockNotice: document.getElementById('recent-checks-lock-notice'),
    btnNoticeUnlock: document.getElementById('btn-notice-unlock'),
    recentChecksGrid: document.getElementById('recent-checks-grid'),

    adminModal: document.getElementById('admin-modal'),
    adminPinForm: document.getElementById('admin-pin-form'),
    adminPinInput: document.getElementById('admin-pin-input'),
    adminPinError: document.getElementById('admin-pin-error'),
    closeAdminBtn: document.getElementById('btn-close-admin'),
    cancelAdminBtn: document.getElementById('btn-cancel-admin'),

    cameraModal: document.getElementById('camera-modal'),
    cameraVideo: document.getElementById('camera-video'),
    cameraCanvas: document.getElementById('camera-canvas'),
    closeCameraBtn: document.getElementById('btn-close-camera'),
    switchCameraBtn: document.getElementById('btn-switch-camera'),
    cameraUseFileBtn: document.getElementById('btn-camera-use-file'),
    captureFrameBtn: document.getElementById('btn-capture-frame')
  };

  function showError(message) {
    els.errorBannerText.textContent = message;
    els.errorBanner.classList.remove('hidden');
  }

  function hideError() {
    els.errorBanner.classList.add('hidden');
  }

  function initTheme() {
    const saved = localStorage.getItem('dawacheck-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
      els.themeIcon.textContent = 'light_mode';
    }
    els.themeToggleBtn.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('dawacheck-theme', isDark ? 'dark' : 'light');
      els.themeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
    });
  }

  function loadVisitorScans() {
    try {
      const raw = localStorage.getItem(VISITOR_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function persistVisitorScans(list) {
    const capped = list.slice(0, 12);
    try {
      localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(capped));
    } catch (_err) {
      const slim = capped.map((item, idx) => (
        idx > 1 && typeof item.imageUrl === 'string' && item.imageUrl.startsWith('data:')
          ? { ...item, imageUrl: '/assets/logo.png' }
          : item
      ));
      try {
        localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(slim));
      } catch (_err2) {
        // Ignore if storage is completely blocked
      }
    }
    state.visitorScans = capped;
  }

  function saveVisitorScan(scan) {
    if (!scan || !scan.medicineName) return;
    const entry = {
      ...scan,
      id: scan.id || `local-${Date.now()}`,
      scope: 'visitor'
    };
    const next = [entry, ...state.visitorScans.filter((item) => item.id !== entry.id)];
    persistVisitorScans(next);
    renderVisitorScans();
  }

  function deleteVisitorScan(id) {
    const next = state.visitorScans.filter((item) => item.id !== id);
    persistVisitorScans(next);
    renderVisitorScans();
  }

  function isAdminUnlocked() {
    return Boolean(state.adminPin);
  }

  function updateAdminUI() {
    const unlocked = isAdminUnlocked();
    if (unlocked) {
      els.adminLockIcon.textContent = 'lock_open';
      els.adminLockLabel.textContent = 'Admin Unlocked';
      els.adminToggleBtn.className = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 transition-colors';
      els.adminToggleBtn.title = 'Click to lock Admin mode';
      els.adminHistoryBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 font-label text-[11px] font-bold';
      els.adminHistoryBadge.innerHTML = '<span class="material-symbols-outlined text-xs" aria-hidden="true">verified_user</span><span>Admin Unlocked</span>';
      els.recentChecksLockNotice.classList.add('hidden');
    } else {
      els.adminLockIcon.textContent = 'lock';
      els.adminLockLabel.textContent = 'Admin';
      els.adminToggleBtn.className = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors';
      els.adminToggleBtn.title = 'Admin Lock / Unlock Delete Access';
      els.adminHistoryBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-label text-[11px] font-bold';
      els.adminHistoryBadge.innerHTML = '<span class="material-symbols-outlined text-xs" aria-hidden="true">shield_lock</span><span>Protected</span>';
    }

    renderAdminChecks(state.adminChecks);
    updateSaveButtonState(state.currentResult);
  }

  function updateSaveButtonState(data) {
    if (!data) return;
    if (isAdminUnlocked()) {
      const inAdmin = state.adminChecks.some((c) => c.id === data.id && data.savedToCabinet);
      els.saveCabinetBtn.textContent = inAdmin ? 'Saved to Family Checks' : 'Save to Family Checks';
      els.saveCabinetBtn.disabled = inAdmin;
    } else {
      const inLocal = state.visitorScans.some((c) => c.id === data.id);
      els.saveCabinetBtn.textContent = inLocal ? 'Saved to My Scans' : 'Save to My Scans';
      els.saveCabinetBtn.disabled = inLocal;
    }
  }

  async function refreshHealth() {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (data.configured) {
        els.apiStatusDot.className = 'w-2 h-2 rounded-full bg-emerald-500';
        els.apiStatusText.textContent = `${data.provider.toUpperCase()} Vision Ready`;
        els.apiKeyBanner.classList.add('hidden');
      } else {
        els.apiStatusDot.className = 'w-2 h-2 rounded-full bg-amber-500';
        els.apiStatusText.textContent = 'Add Key in .env';
        els.apiKeyBanner.classList.remove('hidden');
      }
    } catch (_err) {
      els.apiStatusDot.className = 'w-2 h-2 rounded-full bg-rose-500';
      els.apiStatusText.textContent = 'Server Offline';
    }
  }

  function getToneClasses(tone) {
    if (tone === 'success') {
      return {
        pill: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/70',
        iconWrap: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        bar: 'bg-gradient-to-r from-teal-600 to-emerald-500',
        text: 'text-emerald-700 dark:text-emerald-300'
      };
    }
    if (tone === 'warning') {
      return {
        pill: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border border-amber-200 dark:border-amber-800/70',
        iconWrap: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
        bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
        text: 'text-amber-700 dark:text-amber-300'
      };
    }
    return {
      pill: 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border border-rose-200 dark:border-rose-800/70',
      iconWrap: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
      bar: 'bg-gradient-to-r from-rose-600 to-red-500',
      text: 'text-rose-700 dark:text-rose-300'
    };
  }

  function authTone(result) {
    if (result?.expiry?.status === 'expired' && result?.authenticity?.status === 'authentic') {
      return 'danger';
    }
    const status = result?.authenticity?.status;
    if (status === 'authentic') return 'success';
    if (status === 'suspicious' || status === 'uncertain') return 'warning';
    return 'danger';
  }

  function expiryTone(status) {
    if (status === 'valid') return 'success';
    if (status === 'expiring_soon' || status === 'unreadable') return 'warning';
    return 'danger';
  }

  function computeConfidence(data) {
    const raw = Number(data?.authenticity?.confidenceScore);
    const status = data?.authenticity?.status;
    let score = Number.isFinite(raw)
      ? Math.max(0, Math.min(100, Math.round(raw)))
      : (status === 'authentic' ? 94 : status === 'suspicious' ? 54 : status === 'fake' ? 18 : 42);

    const tone = status === 'authentic' ? 'success' : status === 'fake' ? 'danger' : 'warning';
    const label = status === 'authentic'
      ? `${score}% Visual Match`
      : status === 'fake'
        ? `${score}% Authenticity Match (High Risk)`
        : `${score}% Confidence (Review Recommended)`;
    return { score, tone, label };
  }

  function parseMonthYear(str) {
    if (!str || typeof str !== 'string') return null;
    const m = str.trim().toUpperCase().match(/^([A-Z]{3})\s+(\d{4})$/);
    if (!m) return null;
    const months = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
    const idx = months[m[1]];
    if (idx === undefined) return null;
    return new Date(Number(m[2]), idx, 15).getTime();
  }

  function computeShelfLife(data) {
    const status = data?.expiry?.status || 'unreadable';
    const tf = data?.expiry?.timeframeText || '';
    if (status === 'expired') {
      return { pct: 6, label: tf || 'Expired', tone: 'danger' };
    }
    if (status === 'unreadable') {
      return { pct: 38, label: tf || 'Stamp unclear', tone: 'warning' };
    }

    const mfgMs = parseMonthYear(data?.mfgDate);
    const expMs = parseMonthYear(data?.expDate);
    const nowMs = Date.now();
    let pct;
    if (mfgMs && expMs && expMs > mfgMs) {
      pct = Math.round(((expMs - nowMs) / (expMs - mfgMs)) * 100);
      pct = Math.max(12, Math.min(100, pct));
    } else {
      pct = status === 'expiring_soon' ? 22 : 76;
    }

    if (status === 'expiring_soon') {
      return { pct: Math.min(pct, 28), label: tf || 'Expiring soon', tone: 'warning' };
    }
    return { pct, label: tf || 'Valid', tone: 'success' };
  }

  function inferScheduleTags(data) {
    const explicit = data?.dosage?.scheduleTags;
    if (Array.isArray(explicit) && explicit.length > 0) {
      return explicit;
    }
    const text = `${data?.dosage?.instructions || ''} ${data?.dosage?.population || ''}`.toLowerCase();
    const tags = [];
    if (text.includes('do not take') || text.includes('expired')) {
      return ['Do Not Take'];
    }
    if (text.includes('morning') || text.includes('breakfast') || text.includes('once daily') || text.includes('every 12 hours')) {
      tags.push('Morning');
    }
    if (text.includes('evening') || text.includes('night') || text.includes('bedtime') || text.includes('every 12 hours')) {
      tags.push('Evening');
    }
    if (text.includes('before breakfast') || text.includes('empty stomach')) {
      tags.push('Before Breakfast');
    } else if (text.includes('meal') || text.includes('food')) {
      tags.push('With Meal');
    }
    if (tags.length === 0) {
      tags.push('As Directed');
    }
    return tags.slice(0, 4);
  }

  function getTagSvg(tag) {
    const t = tag.toLowerCase();
    if (t.includes('morning')) {
      return '<svg class="w-3.5 h-3.5 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    }
    if (t.includes('evening') || t.includes('night') || t.includes('bed')) {
      return '<svg class="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    }
    if (t.includes('meal') || t.includes('breakfast') || t.includes('food')) {
      return '<svg class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';
    }
    if (t.includes('do not')) {
      return '<svg class="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>';
    }
    return '<svg class="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
  }

  function triggerCardsReveal() {
    const cards = els.resultCardsGrid.querySelectorAll('.report-card');
    cards.forEach((card) => {
      card.classList.remove('reveal-card');
      void card.offsetWidth;
      card.classList.add('reveal-card');
    });
  }

  function clearReportToEmpty() {
    state.currentResult = null;
    els.reportContent.classList.add('hidden');
    els.reportEmptyState.classList.remove('hidden');
  }

  function renderReport(data) {
    if (!data) return;
    state.currentResult = data;
    els.reportEmptyState.classList.add('hidden');
    els.reportContent.classList.remove('hidden');

    els.resultImage.src = data.imageUrl || '/assets/logo.png';
    els.resultImage.onerror = () => {
      els.resultImage.src = '/assets/logo.png';
    };

    els.resultName.textContent = data.medicineName || 'Medicine Strip';
    els.resultComposition.textContent = data.genericComposition || '';
    els.resultBatch.textContent = data.batchLine || '';

    const topTone = getToneClasses(authTone(data));
    els.resultAuthBadge.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-xs font-bold ${topTone.pill}`;
    els.resultAuthBadgeIcon.textContent = data?.expiry?.status === 'expired'
      ? 'warning'
      : data?.authenticity?.status === 'authentic'
        ? 'verified'
        : data?.authenticity?.status === 'fake'
          ? 'gpp_bad'
          : 'help';
    els.resultAuthBadgeText.textContent = data?.authenticity?.badgeLabel || 'Checked';

    // Authenticity Confidence Meter
    const conf = computeConfidence(data);
    const confTone = getToneClasses(conf.tone);
    els.resultConfidenceValue.textContent = conf.label;
    els.resultConfidenceValue.className = `font-mono font-bold tabular-nums ${confTone.text}`;
    els.resultConfidenceBar.className = `h-full rounded-full transition-all duration-500 ${confTone.bar}`;
    els.resultConfidenceBar.style.width = `${conf.score}%`;

    // 1. Purpose
    els.resultCategory.textContent = data.category || 'Medicine';
    els.resultPurpose.textContent = data.purpose || '';

    // 2. Real or Fake
    const aTone = getToneClasses(
      data?.authenticity?.status === 'authentic'
        ? 'success'
        : data?.authenticity?.status === 'fake'
          ? 'danger'
          : 'warning'
    );
    els.resultAuthIconWrap.className = `w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${aTone.iconWrap}`;
    els.resultAuthIcon.textContent = data?.authenticity?.status === 'authentic'
      ? 'verified_user'
      : data?.authenticity?.status === 'fake'
        ? 'gpp_bad'
        : 'policy';
    els.resultAuthPill.className = `font-label text-xs font-bold px-2.5 py-0.5 rounded-full ${aTone.pill}`;
    els.resultAuthPill.textContent = data?.authenticity?.pillLabel || 'Checked';
    els.resultAuthDetail.textContent = data?.authenticity?.summary || '';

    els.resultAuthIndicators.innerHTML = '';
    const indicators = data?.authenticity?.indicators || [];
    if (indicators.length > 0) {
      els.resultAuthIndicators.classList.remove('hidden');
      indicators.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        els.resultAuthIndicators.appendChild(li);
      });
    } else {
      els.resultAuthIndicators.classList.add('hidden');
    }

    // 3. Expiry Status + Shelf-Life Progress Bar
    const eStatus = data?.expiry?.status || 'unreadable';
    const eTone = getToneClasses(expiryTone(eStatus));
    els.resultExpiryIconWrap.className = `w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 ${eTone.iconWrap}`;
    els.resultExpiryIcon.textContent = eStatus === 'valid'
      ? 'event_available'
      : eStatus === 'expired'
        ? 'event_busy'
        : 'event_note';
    els.resultExpiryPill.className = `font-label text-xs font-bold px-2.5 py-0.5 rounded-full ${eTone.pill}`;
    els.resultExpiryPill.textContent = data?.expiry?.pillLabel || 'Check Stamp';

    const expDateStr = data?.expiry?.formattedDate || 'EXP: NOT VISIBLE';
    const timeframe = data?.expiry?.timeframeText ? ` (${data.expiry.timeframeText})` : '';
    els.resultExpiryDate.textContent = `${expDateStr}${timeframe}`;
    els.resultExpiryNote.textContent = data?.expiry?.note || '';

    const shelf = computeShelfLife(data);
    const shelfTone = getToneClasses(shelf.tone);
    els.resultExpiryShelfLabel.textContent = shelf.label;
    els.resultExpiryShelfLabel.className = `font-mono tabular-nums ${shelfTone.text}`;
    els.resultExpiryBar.className = `h-full rounded-full transition-all duration-500 ${shelfTone.bar}`;
    els.resultExpiryBar.style.width = `${shelf.pct}%`;

    // 4. Correct Dose + Time-of-Day Pills
    els.resultDosePopulation.textContent = data?.dosage?.population || 'Adults';
    els.resultDoseDetail.textContent = data?.dosage?.instructions || '';
    els.resultDoseMax.textContent = data?.dosage?.maxDaily || 'CHECK LABEL';
    els.resultDoseWarning.textContent = data?.dosage?.warning || 'Allergy check';

    const doseTags = inferScheduleTags(data);
    els.resultDoseTags.innerHTML = '';
    doseTags.forEach((tag) => {
      const pill = document.createElement('span');
      const isWarningTag = tag.toLowerCase().includes('do not');
      pill.className = isWarningTag
        ? 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 font-label text-[11px] font-bold'
        : 'inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-label text-[11px] font-bold shadow-2xs';
      pill.innerHTML = `${getTagSvg(tag)}<span></span>`;
      pill.querySelector('span').textContent = tag;
      els.resultDoseTags.appendChild(pill);
    });

    els.resultDisclaimer.textContent = data.disclaimer || 'AI Pharmacist guidance supports safe household use. Confirm prescription medicines with your doctor.';
    updateSaveButtonState(data);
    triggerCardsReveal();
  }

  function formatTimestamp(isoString) {
    if (!isoString) return 'Recently verified';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return 'Recently verified';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function resolveVerificationMeta(item) {
    if (item.verificationStatus && item.verificationTone) {
      return { text: item.verificationStatus, tone: item.verificationTone };
    }
    const isExpired = item?.expiry?.status === 'expired';
    const isFakeOrSuspicious = item?.authenticity?.status === 'fake' || item?.authenticity?.status === 'suspicious';
    if (isExpired) return { text: 'Expired', tone: 'danger' };
    if (item?.authenticity?.status === 'fake') return { text: 'Suspected Fake', tone: 'danger' };
    if (isFakeOrSuspicious || item?.authenticity?.status === 'uncertain') {
      return { text: item?.authenticity?.pillLabel || 'Needs Check', tone: 'warning' };
    }
    if (item?.expiry?.status === 'expiring_soon') return { text: 'Expiring Soon', tone: 'warning' };
    return { text: 'Authentic', tone: 'success' };
  }

  function getStatusBadgeClasses(tone) {
    if (tone === 'danger') {
      return 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200';
    }
    if (tone === 'warning') {
      return 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200';
    }
    return 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200';
  }

  function showRecentLockNotice(cardEl) {
    els.recentChecksLockNotice.classList.remove('hidden');
    if (cardEl) {
      cardEl.classList.add('ring-2', 'ring-amber-400/70');
      setTimeout(() => cardEl.classList.remove('ring-2', 'ring-amber-400/70'), 900);
    }
  }

  function createAdminSummaryCard(item) {
    const unlocked = isAdminUnlocked() && !item.locked;
    const card = document.createElement('article');
    card.className = unlocked
      ? 'h-full flex flex-col justify-between gap-3 p-4 rounded-xl bg-white/90 dark:bg-slate-900/75 border border-slate-200/90 dark:border-slate-700/80 shadow-xs hover:shadow-md hover:border-teal-500 dark:hover:border-teal-400 transition-all cursor-pointer'
      : 'h-full flex flex-col justify-between gap-3 p-4 rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-700/80 shadow-xs transition-all cursor-not-allowed';
    card.tabIndex = 0;
    if (!unlocked) {
      card.title = 'Prescription details locked — Admin PIN required';
    }

    const statusMeta = resolveVerificationMeta(item);
    const badgeTone = getStatusBadgeClasses(statusMeta.tone);
    const timestampText = formatTimestamp(item.checkedAt);

    const deleteButtonMarkup = unlocked
      ? `<button type="button" class="delete-check-btn w-7 h-7 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors" title="Remove from history" aria-label="Remove check">
           <span class="material-symbols-outlined text-base" aria-hidden="true">delete</span>
         </button>`
      : '';

    const footerLockMarkup = unlocked
      ? `<span class="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-label text-[11px] font-bold">
           <span class="material-symbols-outlined text-xs" aria-hidden="true">open_in_new</span>
           <span>View full report</span>
         </span>`
      : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-label text-[11px] font-bold" title="Prescription details locked — Admin PIN required">
           <span class="material-symbols-outlined text-xs" aria-hidden="true">lock</span>
           <span>Details locked</span>
         </span>`;

    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex flex-col gap-1">
          <h3 class="font-title text-sm font-bold text-slate-900 dark:text-white truncate"></h3>
          <span class="inline-flex self-start px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 font-label text-[11px] font-bold"></span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="status-pill inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-[11px] font-bold ${badgeTone}"></span>
          ${deleteButtonMarkup}
        </div>
      </div>
      <div class="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
        <span class="timestamp-text font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums"></span>
        ${footerLockMarkup}
      </div>
    `;

    card.querySelector('h3').textContent = item.medicineName;
    card.querySelector('span.bg-teal-500\\/10').textContent = item.category || 'Medicine';
    card.querySelector('span.status-pill').textContent = statusMeta.text;
    card.querySelector('span.timestamp-text').textContent = timestampText;

    const handleCardSelect = (e) => {
      if (e.target.closest('.delete-check-btn')) return;
      if (!unlocked) {
        showRecentLockNotice(card);
        return;
      }
      renderReport(item);
      document.getElementById('report-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    card.addEventListener('click', handleCardSelect);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleCardSelect(e);
      }
    });

    if (unlocked) {
      const delBtn = card.querySelector('.delete-check-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await deleteAdminCheckById(item.id);
        });
      }
    }

    return card;
  }

  function createCheckCard(item, { allowDelete, onDelete }) {
    const card = document.createElement('article');
    card.className = 'h-full flex flex-col justify-between gap-2.5 p-4 rounded-xl bg-white/90 dark:bg-slate-900/75 border border-slate-200/90 dark:border-slate-700/80 shadow-xs hover:shadow-md hover:border-teal-500 dark:hover:border-teal-400 transition-all cursor-pointer';
    card.tabIndex = 0;

    const statusMeta = resolveVerificationMeta(item);
    const badgeTone = getStatusBadgeClasses(statusMeta.tone);
    const isExpired = item?.expiry?.status === 'expired';
    const expToneClass = isExpired
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-slate-500 dark:text-slate-400';

    const expLabel = item?.expiry?.formattedDate
      ? `${item.expiry.formattedDate.replace('EXP: ', 'EXP ')} · ${isExpired ? 'Do Not Use' : 'Safe'}`
      : 'EXP CHECKED';

    const deleteButtonMarkup = allowDelete
      ? `<button type="button" class="delete-check-btn w-7 h-7 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors" title="Remove from history" aria-label="Remove check">
           <span class="material-symbols-outlined text-base" aria-hidden="true">delete</span>
         </button>`
      : '';

    card.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-title text-sm font-bold text-slate-900 dark:text-white truncate"></h3>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-[11px] font-bold ${badgeTone}"></span>
          ${deleteButtonMarkup}
        </div>
      </div>
      <p class="font-body text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2"></p>
      <span class="font-mono text-xs tabular-nums ${expToneClass}"></span>
    `;

    card.querySelector('h3').textContent = item.medicineName;
    card.querySelector('span.rounded-full').textContent = statusMeta.text;
    card.querySelector('p').textContent = `${item?.dosage?.instructions || item.purpose || ''}`;
    card.querySelector('span.font-mono').textContent = expLabel;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.delete-check-btn')) return;
      renderReport(item);
      document.getElementById('report-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        renderReport(item);
      }
    });

    if (allowDelete && onDelete) {
      const delBtn = card.querySelector('.delete-check-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await onDelete(item.id);
        });
      }
    }

    return card;
  }

  function renderVisitorScans() {
    const scans = state.visitorScans || [];
    els.visitorChecksGrid.innerHTML = '';
    if (scans.length === 0) {
      els.visitorChecksSection.classList.add('hidden');
      return;
    }

    els.visitorChecksSection.classList.remove('hidden');
    els.visitorChecksSubtitle.textContent = `${scans.length} local scan${scans.length === 1 ? '' : 's'} saved in browser`;
    scans.forEach((item) => {
      els.visitorChecksGrid.appendChild(
        createCheckCard(item, {
          allowDelete: true,
          onDelete: (id) => deleteVisitorScan(id)
        })
      );
    });
  }

  function renderAdminChecks(checks) {
    state.adminChecks = checks || [];
    els.familyChecksCount.textContent = String(state.adminChecks.length);
    els.recentChecksSubtitle.textContent = `Showing ${state.adminChecks.length} verified strip${state.adminChecks.length === 1 ? '' : 's'}`;
    els.recentChecksGrid.innerHTML = '';

    if (state.adminChecks.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'col-span-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center font-body text-sm text-slate-500 dark:text-slate-400';
      empty.textContent = 'No saved family checks yet.';
      els.recentChecksGrid.appendChild(empty);
      return;
    }

    state.adminChecks.forEach((item) => {
      els.recentChecksGrid.appendChild(createAdminSummaryCard(item));
    });
  }

  async function loadChecks() {
    try {
      const headers = isAdminUnlocked() ? { 'x-admin-pin': state.adminPin } : {};
      const res = await fetch('/api/checks', { headers });
      const data = await res.json();
      const checks = data.checks || [];
      renderAdminChecks(checks);
      if (!state.currentResult && state.visitorScans.length > 0) {
        renderReport(state.visitorScans[0]);
      }
    } catch (_err) {
      showError('Could not load recent medicine checks from server.');
    }
  }

  async function deleteAdminCheckById(id) {
    if (!isAdminUnlocked()) {
      openAdminModal();
      return;
    }
    try {
      const res = await fetch(`/api/checks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-pin': state.adminPin }
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        state.adminPin = null;
        updateAdminUI();
        showError(data.error || 'Admin session expired or invalid PIN.');
        return;
      }
      if (!res.ok) {
        showError(data.error || 'Failed to delete check record.');
        return;
      }
      renderAdminChecks(data.checks || []);
      if (state.currentResult && state.currentResult.id === id) {
        clearReportToEmpty();
      } else {
        updateSaveButtonState(state.currentResult);
      }
    } catch (_err) {
      showError('Failed to delete check record.');
    }
  }

  function openAdminModal() {
    els.adminPinError.classList.add('hidden');
    els.adminPinError.textContent = '';
    els.adminPinInput.value = '';
    els.adminModal.classList.remove('hidden');
    setTimeout(() => els.adminPinInput.focus(), 40);
  }

  function closeAdminModal() {
    els.adminModal.classList.add('hidden');
    els.adminPinInput.value = '';
  }

  async function handleAdminPinSubmit(e) {
    e.preventDefault();
    const pin = els.adminPinInput.value.trim();
    if (!pin) return;

    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin
        },
        body: JSON.stringify({ pin })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        els.adminPinError.textContent = data.error || 'Incorrect Admin PIN.';
        els.adminPinError.classList.remove('hidden');
        els.adminPinInput.select();
        return;
      }
      state.adminPin = pin;
      closeAdminModal();
      await loadChecks();
      updateAdminUI();
    } catch (_err) {
      els.adminPinError.textContent = 'Unable to verify Admin PIN.';
      els.adminPinError.classList.remove('hidden');
    }
  }

  function setScanSteps(stage) {
    const icon = (el, stateName) => {
      if (stateName === 'done') {
        el.textContent = 'check_circle';
        el.className = 'material-symbols-outlined text-sm text-emerald-400';
      } else if (stateName === 'active') {
        el.textContent = 'pending';
        el.className = 'material-symbols-outlined text-sm text-teal-300 animate-pulse';
      } else {
        el.textContent = 'radio_button_unchecked';
        el.className = 'material-symbols-outlined text-sm text-slate-400';
      }
    };

    if (stage === 1) {
      els.scanStatusText.textContent = 'Reading medicine name & composition...';
      icon(els.step1Icon, 'active');
      icon(els.step2Icon, 'idle');
      icon(els.step3Icon, 'idle');
    } else if (stage === 2) {
      els.scanStatusText.textContent = 'Reading batch & expiry...';
      icon(els.step1Icon, 'done');
      icon(els.step2Icon, 'active');
      icon(els.step3Icon, 'idle');
    } else if (stage === 3) {
      els.scanStatusText.textContent = 'Verifying packaging authenticity & dose...';
      icon(els.step1Icon, 'done');
      icon(els.step2Icon, 'done');
      icon(els.step3Icon, 'active');
    } else {
      els.scanStatusText.textContent = 'Verification complete';
      icon(els.step1Icon, 'done');
      icon(els.step2Icon, 'done');
      icon(els.step3Icon, 'done');
    }
  }

  function showDropzonePreview(dataUrl) {
    state.lastImageDataUrl = dataUrl;
    els.dropzonePreviewImg.src = dataUrl;
    els.dropzonePreviewImg.onerror = () => {
      els.dropzonePreviewImg.src = '/assets/logo.png';
    };
    els.dropzonePreviewWrap.classList.remove('hidden');
    els.dropzoneEmptyIcon.classList.add('hidden');
    els.reanalyzeBtn.classList.remove('hidden');
  }

  function clearDropzonePreview() {
    state.lastImageFile = null;
    state.lastImageDataUrl = null;
    els.dropzonePreviewImg.src = '';
    els.dropzonePreviewWrap.classList.add('hidden');
    els.dropzoneEmptyIcon.classList.remove('hidden');
    els.reanalyzeBtn.classList.add('hidden');
    els.fileInput.value = '';
    els.cameraFallbackInput.value = '';
  }

  async function analyzeWithProgress(requestPromise, previewFallbackUrl) {
    hideError();
    if (els.dropzonePreviewWrap.classList.contains('hidden')) {
      showDropzonePreview(previewFallbackUrl || '/assets/logo.png');
    }
    setScanSteps(1);
    els.scanOverlay.classList.remove('hidden');
    els.clearPreviewBtn.classList.add('hidden');
    const t1 = setTimeout(() => setScanSteps(2), 550);
    const t2 = setTimeout(() => setScanSteps(3), 1200);

    try {
      const res = await requestPromise;
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'MISSING_API_KEY') {
          els.apiKeyBanner.classList.remove('hidden');
        }
        throw new Error(data.error || 'Analysis failed.');
      }
      setScanSteps(4);
      await new Promise((r) => setTimeout(r, 260));
      if (data.result?.scope === 'visitor') {
        saveVisitorScan(data.result);
      }
      renderReport(data.result);
      refreshHealth();
    } catch (err) {
      showError(err.message || 'Unable to verify strip image.');
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      els.scanOverlay.classList.add('hidden');
      els.clearPreviewBtn.classList.remove('hidden');
    }
  }

  function compressImageFile(file, maxDimension = 1600, quality = 0.88) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const rawDataUrl = ev.target?.result;
        if (typeof rawDataUrl !== 'string') {
          resolve({ file, dataUrl: null });
          return;
        }
        const img = new Image();
        img.onload = () => {
          const longest = Math.max(img.width, img.height);
          if (longest <= maxDimension && file.size <= 1.8 * 1024 * 1024) {
            resolve({ file, dataUrl: rawDataUrl });
            return;
          }
          const scale = Math.min(1, maxDimension / longest);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressedUrl = canvas.toDataURL('image/jpeg', quality);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve({ file, dataUrl: rawDataUrl });
                return;
              }
              const compressedFile = new File([blob], (file.name || 'strip').replace(/\.[^.]+$/, '') + '.jpg', {
                type: 'image/jpeg'
              });
              resolve({ file: compressedFile, dataUrl: compressedUrl });
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = () => resolve({ file, dataUrl: rawDataUrl });
        img.src = rawDataUrl;
      };
      reader.onerror = () => resolve({ file, dataUrl: null });
      reader.readAsDataURL(file);
    });
  }

  async function analyzeImageFile(file) {
    if (!file) return;
    const prepared = await compressImageFile(file);
    state.lastImageFile = prepared.file;
    if (prepared.dataUrl) {
      showDropzonePreview(prepared.dataUrl);
    }

    const formData = new FormData();
    formData.append('image', prepared.file);

    await analyzeWithProgress(
      fetch('/api/analyze', {
        method: 'POST',
        body: formData
      }),
      prepared.dataUrl
    );
  }

  async function analyzeBase64Capture(dataUrl) {
    showDropzonePreview(dataUrl);
    await analyzeWithProgress(
      fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType: 'image/jpeg' })
      }),
      dataUrl
    );
  }

  async function analyzeSample(sampleKey) {
    const sampleImg = SAMPLE_PREVIEWS[sampleKey] || '/assets/logo.png';
    showDropzonePreview(sampleImg);
    await analyzeWithProgress(
      fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleKey })
      }),
      sampleImg
    );
  }

  function stopCamera() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((t) => t.stop());
      state.cameraStream = null;
    }
    els.cameraVideo.srcObject = null;
  }

  async function openCameraModal() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      els.cameraFallbackInput.click();
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: state.facingMode },
          width: { ideal: 1600 },
          height: { ideal: 1200 }
        },
        audio: false
      });
      state.cameraStream = stream;
      els.cameraVideo.srcObject = stream;
      els.cameraModal.classList.remove('hidden');
    } catch (_err) {
      els.cameraFallbackInput.click();
    }
  }

  function closeCameraModal() {
    stopCamera();
    els.cameraModal.classList.add('hidden');
  }

  function captureCameraFrame() {
    const video = els.cameraVideo;
    if (!video.videoWidth || !video.videoHeight) {
      showError('Camera feed is not ready yet. Please try again.');
      return;
    }
    const canvas = els.cameraCanvas;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    closeCameraModal();
    analyzeBase64Capture(dataUrl);
  }

  async function saveCurrentResult() {
    if (!state.currentResult) return;

    if (!isAdminUnlocked()) {
      saveVisitorScan({ ...state.currentResult, savedToCabinet: true });
      updateSaveButtonState(state.currentResult);
      return;
    }

    try {
      const res = await fetch('/api/checks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': state.adminPin
        },
        body: JSON.stringify(state.currentResult)
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        state.adminPin = null;
        updateAdminUI();
        showError(data.error || 'Admin authorization failed.');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Failed to save to family checks.');
      state.currentResult = data.check;
      renderAdminChecks(data.checks || []);
      if (state.currentResult && state.currentResult.id === id) {
        clearReportToEmpty();
      } else {
        updateSaveButtonState(state.currentResult);
      }
    } catch (err) {
      showError(err.message);
    }
  }

  function bindEvents() {
    els.dismissErrorBtn.addEventListener('click', hideError);
    els.recheckEnvBtn.addEventListener('click', refreshHealth);
    els.apiStatusBtn.addEventListener('click', refreshHealth);

    els.adminToggleBtn.addEventListener('click', async () => {
      if (isAdminUnlocked()) {
        const viewingAdminRecord = state.currentResult
          && state.currentResult.scope !== 'visitor'
          && state.adminChecks.some((c) => c.id === state.currentResult.id);
        state.adminPin = null;
        if (viewingAdminRecord) {
          clearReportToEmpty();
        }
        await loadChecks();
        updateAdminUI();
      } else {
        openAdminModal();
      }
    });
    els.btnNoticeUnlock.addEventListener('click', openAdminModal);
    els.closeAdminBtn.addEventListener('click', closeAdminModal);
    els.cancelAdminBtn.addEventListener('click', closeAdminModal);
    els.adminPinForm.addEventListener('submit', handleAdminPinSubmit);

    els.takePhotoBtn.addEventListener('click', openCameraModal);
    els.uploadPhotoBtn.addEventListener('click', () => els.fileInput.click());
    els.clearPreviewBtn.addEventListener('click', clearDropzonePreview);

    els.reanalyzeBtn.addEventListener('click', () => {
      if (state.lastImageFile) {
        analyzeImageFile(state.lastImageFile);
      } else if (state.lastImageDataUrl) {
        analyzeBase64Capture(state.lastImageDataUrl);
      }
    });

    els.fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        analyzeImageFile(e.target.files[0]);
      }
    });
    els.cameraFallbackInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        analyzeImageFile(e.target.files[0]);
      }
    });

    ['dragenter', 'dragover'].forEach((evtName) => {
      els.dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        els.dropzone.classList.add('drag-active', 'ring-2', 'ring-teal-500/50');
      });
    });
    ['dragleave', 'drop'].forEach((evtName) => {
      els.dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        els.dropzone.classList.remove('drag-active', 'ring-2', 'ring-teal-500/50');
      });
    });
    els.dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('image/')) {
        analyzeImageFile(file);
      } else if (file) {
        showError('Please drop a valid image file (JPG, PNG, or WebP).');
      }
    });

    document.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            analyzeImageFile(file);
            break;
          }
        }
      }
    });

    els.closeCameraBtn.addEventListener('click', closeCameraModal);
    els.captureFrameBtn.addEventListener('click', captureCameraFrame);
    els.switchCameraBtn.addEventListener('click', () => {
      state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
      openCameraModal();
    });
    els.cameraUseFileBtn.addEventListener('click', () => {
      closeCameraModal();
      els.fileInput.click();
    });

    document.querySelectorAll('.sample-trigger').forEach((card) => {
      const run = () => {
        const key = card.getAttribute('data-sample');
        if (key) analyzeSample(key);
      };
      card.addEventListener('click', run);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          run();
        }
      });
    });

    els.saveCabinetBtn.addEventListener('click', saveCurrentResult);
  }

  state.visitorScans = loadVisitorScans();
  initTheme();
  bindEvents();
  renderVisitorScans();
  updateAdminUI();
  refreshHealth();
  loadChecks();
})();
