(function () {
  const VISITOR_STORAGE_KEY = 'dawacheck_visitor_scans';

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

    fileInput: document.getElementById('strip-file-input'),
    cameraFallbackInput: document.getElementById('strip-camera-fallback-input'),
    takePhotoBtn: document.getElementById('btn-take-photo'),
    uploadPhotoBtn: document.getElementById('btn-upload-photo'),

    resultImage: document.getElementById('result-image'),
    resultName: document.getElementById('result-name'),
    resultAuthBadge: document.getElementById('result-auth-badge'),
    resultAuthBadgeIcon: document.getElementById('result-auth-badge-icon'),
    resultAuthBadgeText: document.getElementById('result-auth-badge-text'),
    resultComposition: document.getElementById('result-composition'),
    resultBatch: document.getElementById('result-batch'),
    resultCategory: document.getElementById('result-category'),
    resultPurpose: document.getElementById('result-purpose'),
    resultAuthIcon: document.getElementById('result-auth-icon'),
    resultAuthPill: document.getElementById('result-auth-pill'),
    resultAuthDetail: document.getElementById('result-auth-detail'),
    resultAuthIndicators: document.getElementById('result-auth-indicators'),
    resultExpiryIcon: document.getElementById('result-expiry-icon'),
    resultExpiryPill: document.getElementById('result-expiry-pill'),
    resultExpiryDate: document.getElementById('result-expiry-date'),
    resultExpiryNote: document.getElementById('result-expiry-note'),
    resultDosePopulation: document.getElementById('result-dose-population'),
    resultDoseDetail: document.getElementById('result-dose-detail'),
    resultDoseMax: document.getElementById('result-dose-max'),
    resultDoseWarning: document.getElementById('result-dose-warning'),
    resultDisclaimer: document.getElementById('result-disclaimer'),
    saveCabinetBtn: document.getElementById('btn-save-cabinet'),

    visitorChecksSection: document.getElementById('visitor-checks-section'),
    visitorChecksSubtitle: document.getElementById('visitor-checks-subtitle'),
    visitorChecksGrid: document.getElementById('visitor-checks-grid'),

    recentChecksSubtitle: document.getElementById('recent-checks-subtitle'),
    recentChecksGrid: document.getElementById('recent-checks-grid'),

    scanModal: document.getElementById('scan-modal'),
    step1Icon: document.getElementById('step-1-icon'),
    step2Icon: document.getElementById('step-2-icon'),
    step3Icon: document.getElementById('step-3-icon'),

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
    if (saved === 'dark') {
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
      // If quota exceeded due to inline data URLs, strip large base64 previews from older entries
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
      els.adminToggleBtn.className = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-success/40 bg-success-container text-on-success-container transition-colors duration-state-change';
      els.adminToggleBtn.title = 'Click to lock Admin mode';
      els.adminHistoryBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm';
      els.adminHistoryBadge.innerHTML = '<span class="material-symbols-outlined text-label-md" aria-hidden="true">verified_user</span><span>Admin Unlocked</span>';
    } else {
      els.adminLockIcon.textContent = 'lock';
      els.adminLockLabel.textContent = 'Admin';
      els.adminToggleBtn.className = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change';
      els.adminToggleBtn.title = 'Admin Lock / Unlock Delete Access';
      els.adminHistoryBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm';
      els.adminHistoryBadge.innerHTML = '<span class="material-symbols-outlined text-label-md" aria-hidden="true">shield_lock</span><span>Protected</span>';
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
        els.apiStatusDot.className = 'w-2 h-2 rounded-full bg-success';
        els.apiStatusText.textContent = `${data.provider.toUpperCase()} Vision Ready`;
        els.apiKeyBanner.classList.add('hidden');
      } else {
        els.apiStatusDot.className = 'w-2 h-2 rounded-full bg-warning';
        els.apiStatusText.textContent = 'Add Key in .env';
        els.apiKeyBanner.classList.remove('hidden');
      }
    } catch (_err) {
      els.apiStatusDot.className = 'w-2 h-2 rounded-full bg-light-error';
      els.apiStatusText.textContent = 'Server Offline';
    }
  }

  function getToneClasses(tone) {
    if (tone === 'success') {
      return {
        pill: 'bg-success-container text-on-success-container',
        icon: 'text-success'
      };
    }
    if (tone === 'warning') {
      return {
        pill: 'bg-warning-container text-on-warning-container',
        icon: 'text-warning'
      };
    }
    return {
      pill: 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container',
      icon: 'text-light-error dark:text-dark-error'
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

  function renderReport(data) {
    if (!data) return;
    state.currentResult = data;

    els.resultImage.src = data.imageUrl || '/assets/logo.png';
    els.resultImage.onerror = () => {
      els.resultImage.src = '/assets/logo.png';
    };

    els.resultName.textContent = data.medicineName || 'Medicine Strip';
    els.resultComposition.textContent = data.genericComposition || '';
    els.resultBatch.textContent = data.batchLine || '';

    const topTone = getToneClasses(authTone(data));
    els.resultAuthBadge.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md ${topTone.pill}`;
    els.resultAuthBadgeIcon.textContent = data?.expiry?.status === 'expired'
      ? 'warning'
      : data?.authenticity?.status === 'authentic'
        ? 'verified'
        : data?.authenticity?.status === 'fake'
          ? 'gpp_bad'
          : 'help';
    els.resultAuthBadgeText.textContent = data?.authenticity?.badgeLabel || 'Checked';

    els.resultCategory.textContent = data.category || 'Medicine';
    els.resultPurpose.textContent = data.purpose || '';

    const aTone = getToneClasses(
      data?.authenticity?.status === 'authentic'
        ? 'success'
        : data?.authenticity?.status === 'fake'
          ? 'danger'
          : 'warning'
    );
    els.resultAuthIcon.className = `material-symbols-outlined ${aTone.icon}`;
    els.resultAuthIcon.textContent = data?.authenticity?.status === 'authentic'
      ? 'verified_user'
      : data?.authenticity?.status === 'fake'
        ? 'gpp_bad'
        : 'policy';
    els.resultAuthPill.className = `font-label text-label-md px-2.5 py-0.5 rounded-full ${aTone.pill}`;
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

    const eStatus = data?.expiry?.status || 'unreadable';
    const eTone = getToneClasses(expiryTone(eStatus));
    els.resultExpiryIcon.className = `material-symbols-outlined ${eTone.icon}`;
    els.resultExpiryIcon.textContent = eStatus === 'valid'
      ? 'event_available'
      : eStatus === 'expired'
        ? 'event_busy'
        : 'event_note';
    els.resultExpiryPill.className = `font-label text-label-md px-2.5 py-0.5 rounded-full ${eTone.pill}`;
    els.resultExpiryPill.textContent = data?.expiry?.pillLabel || 'Check Stamp';

    const expDateStr = data?.expiry?.formattedDate || 'EXP: NOT VISIBLE';
    const timeframe = data?.expiry?.timeframeText ? ` (${data.expiry.timeframeText})` : '';
    els.resultExpiryDate.textContent = `${expDateStr}${timeframe}`;
    els.resultExpiryNote.textContent = data?.expiry?.note || '';

    els.resultDosePopulation.textContent = data?.dosage?.population || 'Adults';
    els.resultDoseDetail.textContent = data?.dosage?.instructions || '';
    els.resultDoseMax.textContent = data?.dosage?.maxDaily || 'CHECK LABEL';
    els.resultDoseWarning.textContent = data?.dosage?.warning || 'Allergy check';

    els.resultDisclaimer.textContent = data.disclaimer || 'AI Pharmacist guidance supports safe household use. Confirm prescription medicines with your doctor.';
    updateSaveButtonState(data);
  }

  function createCheckCard(item, { allowDelete, onDelete }) {
    const card = document.createElement('article');
    card.className = 'h-full flex flex-col justify-between gap-gutter-sm p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change cursor-pointer';
    card.tabIndex = 0;

    const isExpired = item?.expiry?.status === 'expired';
    const isFakeOrSuspicious = item?.authenticity?.status === 'fake' || item?.authenticity?.status === 'suspicious';
    let badgeText = 'Authentic';
    let badgeTone = 'bg-success-container text-on-success-container';
    if (isExpired) {
      badgeText = 'Expired';
      badgeTone = 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container';
    } else if (item?.authenticity?.status === 'fake') {
      badgeText = 'Suspected Fake';
      badgeTone = 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container';
    } else if (isFakeOrSuspicious || item?.authenticity?.status === 'uncertain') {
      badgeText = item?.authenticity?.pillLabel || 'Needs Check';
      badgeTone = 'bg-warning-container text-on-warning-container';
    }

    const expToneClass = isExpired
      ? 'text-light-error dark:text-dark-error'
      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant';

    const expLabel = item?.expiry?.formattedDate
      ? `${item.expiry.formattedDate.replace('EXP: ', 'EXP ')} · ${isExpired ? 'Do Not Use' : 'Safe'}`
      : 'EXP CHECKED';

    const deleteButtonMarkup = allowDelete
      ? `<button type="button" class="delete-check-btn w-7 h-7 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40" title="Remove from history" aria-label="Remove check">
           <span class="material-symbols-outlined text-body-lg" aria-hidden="true">delete</span>
         </button>`
      : '';

    card.innerHTML = `
      <div class="flex items-center justify-between gap-gutter-sm">
        <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate"></h3>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-md ${badgeTone}"></span>
          ${deleteButtonMarkup}
        </div>
      </div>
      <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2"></p>
      <span class="font-mono text-mono-sm tabular-nums ${expToneClass}"></span>
    `;

    card.querySelector('h3').textContent = item.medicineName;
    card.querySelector('span.rounded-full').textContent = badgeText;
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
      empty.className = 'col-span-full rounded-lg border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
      empty.textContent = 'No saved family checks yet.';
      els.recentChecksGrid.appendChild(empty);
      return;
    }

    const canDeleteAdmin = isAdminUnlocked();
    state.adminChecks.forEach((item) => {
      els.recentChecksGrid.appendChild(
        createCheckCard(item, {
          allowDelete: canDeleteAdmin,
          onDelete: (id) => deleteAdminCheckById(id)
        })
      );
    });
  }

  async function loadChecks() {
    try {
      const res = await fetch('/api/checks');
      const data = await res.json();
      const checks = data.checks || [];
      renderAdminChecks(checks);
      if (!state.currentResult) {
        if (state.visitorScans.length > 0) {
          renderReport(state.visitorScans[0]);
        } else if (checks.length > 0) {
          renderReport(checks[0]);
        }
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
      updateSaveButtonState(state.currentResult);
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
        el.className = 'material-symbols-outlined text-success';
      } else if (stateName === 'active') {
        el.textContent = 'pending';
        el.className = 'material-symbols-outlined text-light-primary dark:text-dark-primary animate-pulse';
      } else {
        el.textContent = 'radio_button_unchecked';
        el.className = 'material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant';
      }
    };

    if (stage === 1) {
      icon(els.step1Icon, 'active');
      icon(els.step2Icon, 'idle');
      icon(els.step3Icon, 'idle');
    } else if (stage === 2) {
      icon(els.step1Icon, 'done');
      icon(els.step2Icon, 'active');
      icon(els.step3Icon, 'idle');
    } else if (stage === 3) {
      icon(els.step1Icon, 'done');
      icon(els.step2Icon, 'done');
      icon(els.step3Icon, 'active');
    } else {
      icon(els.step1Icon, 'done');
      icon(els.step2Icon, 'done');
      icon(els.step3Icon, 'done');
    }
  }

  async function analyzeWithProgress(requestPromise) {
    hideError();
    setScanSteps(1);
    els.scanModal.classList.remove('hidden');
    const t1 = setTimeout(() => setScanSteps(2), 600);
    const t2 = setTimeout(() => setScanSteps(3), 1300);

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
      await new Promise((r) => setTimeout(r, 220));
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
      els.scanModal.classList.add('hidden');
    }
  }

  function showDropzonePreview(dataUrl) {
    state.lastImageDataUrl = dataUrl;
    els.dropzonePreviewImg.src = dataUrl;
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
      })
    );
  }

  async function analyzeBase64Capture(dataUrl) {
    showDropzonePreview(dataUrl);
    await analyzeWithProgress(
      fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType: 'image/jpeg' })
      })
    );
  }

  async function analyzeSample(sampleKey) {
    await analyzeWithProgress(
      fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleKey })
      })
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
      updateSaveButtonState(state.currentResult);
    } catch (err) {
      showError(err.message);
    }
  }

  function bindEvents() {
    els.dismissErrorBtn.addEventListener('click', hideError);
    els.recheckEnvBtn.addEventListener('click', refreshHealth);
    els.apiStatusBtn.addEventListener('click', refreshHealth);

    els.adminToggleBtn.addEventListener('click', () => {
      if (isAdminUnlocked()) {
        state.adminPin = null;
        updateAdminUI();
      } else {
        openAdminModal();
      }
    });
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
        els.dropzone.classList.add('border-light-primary', 'bg-light-surface-container-low');
      });
    });
    ['dragleave', 'drop'].forEach((evtName) => {
      els.dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        els.dropzone.classList.remove('border-light-primary', 'bg-light-surface-container-low');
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
