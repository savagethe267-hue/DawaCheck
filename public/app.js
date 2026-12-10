(function () {
  const PROTECTED_ROUTES = ['/scan', '/cabinet', '/history', '/dashboard', '/profile'];

  const state = {
    user: null,
    aiUsedToday: 0,
    dailyLimit: 20,
    samples: {},
    currentResult: null,
    lastImageFile: null,
    lastImageDataUrl: null,
    cameraStream: null,
    facingMode: 'environment',
    cabinetItems: [],
    selectedCabinetItem: null,
    historyPage: 1,
    historyTotalPages: 1,
    authChart: null,
    weeklyChart: null
  };

  const $ = (id) => document.getElementById(id);

  function showError(message) {
    $('error-banner-text').textContent = message;
    $('error-banner').classList.remove('hidden');
  }

  function hideError() {
    $('error-banner').classList.add('hidden');
  }

  function showToast(message) {
    $('toast-banner-text').textContent = message;
    $('toast-banner').classList.remove('hidden');
    setTimeout(() => $('toast-banner').classList.add('hidden'), 4500);
  }

  function hideToast() {
    $('toast-banner').classList.add('hidden');
  }

  function initTheme() {
    const saved = localStorage.getItem('dawacheck-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
      $('theme-icon').textContent = 'light_mode';
    }
    $('btn-theme-toggle').addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('dawacheck-theme', isDark ? 'dark' : 'light');
      $('theme-icon').textContent = isDark ? 'light_mode' : 'dark_mode';
    });
  }

  function updateHeaderUI() {
    const loggedIn = Boolean(state.user);
    $('nav-auth-desktop').classList.toggle('hidden', !loggedIn);
    $('nav-guest-desktop').classList.toggle('hidden', loggedIn);
    $('header-guest-actions').classList.toggle('hidden', loggedIn);
    $('header-user-actions').classList.toggle('hidden', !loggedIn);
    $('header-quota-pill').classList.toggle('hidden', !loggedIn);
    $('mobile-bottom-nav').classList.toggle('hidden', !loggedIn);

    if (loggedIn) {
      $('header-user-name').textContent = state.user.name;
      $('header-quota-text').textContent = `${state.aiUsedToday}/${state.dailyLimit}`;
    }
  }

  function highlightActiveNav(pathname) {
    document.querySelectorAll('.nav-link').forEach((link) => {
      const route = link.getAttribute('data-route');
      const isMatch = route === pathname || (route === '/history' && pathname.startsWith('/scans/'));
      if (isMatch) {
        link.classList.add('text-teal-700', 'dark:text-teal-300', 'border-teal-600', 'dark:border-teal-400');
        link.classList.remove('border-transparent');
      } else {
        link.classList.remove(
          'text-teal-700',
          'dark:text-teal-300',
          'border-teal-600',
          'dark:border-teal-400'
        );
        link.classList.add('border-transparent');
      }
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      const route = link.getAttribute('data-route');
      const isMatch = route === pathname || (route === '/history' && pathname.startsWith('/scans/'));
      link.classList.toggle('text-teal-700', isMatch);
      link.classList.toggle('dark:text-teal-300', isMatch);
    });
  }

  function showOnlyView(viewId) {
    document.querySelectorAll('.view-section').forEach((el) => el.classList.add('hidden'));
    $(viewId).classList.remove('hidden');
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, options);
    if (res.status === 401 && state.user) {
      state.user = null;
      updateHeaderUI();
      navigate('/login');
    }
    return res;
  }

  async function navigate(targetPath, replace = false) {
    hideError();
    const urlObj = new URL(targetPath, window.location.origin);
    const pathname = urlObj.pathname;
    const isScanDetail = /^\/scans\/[^/]+$/.test(pathname);
    const needsAuth = PROTECTED_ROUTES.includes(pathname) || isScanDetail;

    if (needsAuth && !state.user) {
      const nextUrl = `/login?next=${encodeURIComponent(pathname)}`;
      window.history.replaceState({}, '', nextUrl);
      showOnlyView('view-login');
      highlightActiveNav('/login');
      return;
    }

    if ((pathname === '/login' || pathname === '/register') && state.user) {
      window.history.replaceState({}, '', '/scan');
      await renderRoute('/scan');
      return;
    }

    if (replace) {
      window.history.replaceState({}, '', urlObj.pathname + urlObj.search);
    } else if (window.location.pathname + window.location.search !== urlObj.pathname + urlObj.search) {
      window.history.pushState({}, '', urlObj.pathname + urlObj.search);
    }

    await renderRoute(pathname);
  }

  async function renderRoute(pathname) {
    highlightActiveNav(pathname);

    if (pathname === '/') {
      showOnlyView('view-landing');
      await loadLandingSamples();
      return;
    }
    if (pathname === '/login') {
      showOnlyView('view-login');
      return;
    }
    if (pathname === '/register') {
      showOnlyView('view-register');
      return;
    }
    if (pathname === '/privacy') {
      showOnlyView('view-privacy');
      return;
    }
    if (pathname === '/scan') {
      showOnlyView('view-scan');
      return;
    }
    if (pathname.startsWith('/scans/')) {
      const scanId = pathname.split('/')[2];
      showOnlyView('view-scan');
      await loadSingleScan(scanId);
      return;
    }
    if (pathname === '/cabinet') {
      showOnlyView('view-cabinet');
      await loadCabinet();
      return;
    }
    if (pathname === '/history') {
      showOnlyView('view-history');
      await loadHistory();
      return;
    }
    if (pathname === '/dashboard') {
      showOnlyView('view-dashboard');
      await loadDashboard();
      return;
    }
    if (pathname === '/profile') {
      showOnlyView('view-profile');
      await loadProfile();
      return;
    }

    showOnlyView('view-landing');
  }

  async function refreshHealth() {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      state.dailyLimit = data.dailyLimit || 20;
      if (data.configured) {
        $('api-status-dot').className = 'w-2 h-2 rounded-full bg-emerald-500';
        $('api-status-text').textContent =
          `${data.provider.toUpperCase()} Vision · ${data.storageMode === 'mongodb' ? 'MongoDB' : 'Local DB'}`;
        $('api-key-banner').classList.add('hidden');
      } else {
        $('api-status-dot').className = 'w-2 h-2 rounded-full bg-amber-500';
        $('api-status-text').textContent =
          `Demo Mode · ${data.storageMode === 'mongodb' ? 'MongoDB' : 'Local DB'}`;
        $('api-key-banner').classList.remove('hidden');
      }
      updateHeaderUI();
    } catch (_err) {
      $('api-status-dot').className = 'w-2 h-2 rounded-full bg-rose-500';
      $('api-status-text').textContent = 'Offline';
    }
  }

  async function restoreSession() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        state.user = data.user;
        state.aiUsedToday = data.aiUsedToday || 0;
        state.dailyLimit = data.dailyLimit || 20;
      } else {
        state.user = null;
      }
    } catch (_err) {
      state.user = null;
    }
    updateHeaderUI();
  }

  async function loadLandingSamples() {
    if (Object.keys(state.samples).length === 0) {
      try {
        const res = await fetch('/api/samples');
        const data = await res.json();
        state.samples = data.samples || {};
      } catch (_err) {
        return;
      }
    }
    renderLandingSample('augmentin');
  }

  function renderLandingSample(key) {
    const sample = state.samples[key] || state.samples.augmentin;
    const container = $('landing-sample-preview');
    if (!sample || !container) return;

    document.querySelectorAll('.landing-sample-btn').forEach((btn) => {
      const active = btn.getAttribute('data-landing-sample') === key;
      btn.className = active
        ? 'landing-sample-btn px-3 py-1 rounded-full bg-teal-700 text-white font-label text-xs font-bold'
        : 'landing-sample-btn px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-label text-xs font-bold';
    });

    const isExpired = sample.expiry?.status === 'expired';
    const badgeClass = isExpired
      ? 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
      : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200';

    container.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="font-headline font-bold text-lg text-slate-900 dark:text-white"></h3>
          <p class="font-body text-xs text-slate-500 dark:text-slate-400"></p>
          <p class="font-mono text-xs text-slate-700 dark:text-slate-300 mt-1"></p>
        </div>
        <span class="px-2.5 py-1 rounded-full font-label text-xs font-bold ${badgeClass}"></span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <strong class="block font-label text-slate-900 dark:text-white mb-1">Purpose</strong>
          <p class="text-slate-600 dark:text-slate-300" data-field="purpose"></p>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <strong class="block font-label text-slate-900 dark:text-white mb-1">Recommended Dose</strong>
          <p class="text-slate-600 dark:text-slate-300" data-field="dose"></p>
        </div>
      </div>
    `;
    container.querySelector('h3').textContent = sample.medicineName;
    container.querySelector('p.text-xs').textContent = sample.genericComposition;
    container.querySelector('p.font-mono').textContent = sample.batchLine;
    container.querySelector('span.rounded-full').textContent =
      `${sample.authenticity.confidenceScore}% · ${sample.expiry.pillLabel}`;
    container.querySelector('[data-field="purpose"]').textContent = sample.purpose;
    container.querySelector('[data-field="dose"]').textContent = sample.dosage.instructions;
  }

  function getToneClasses(tone) {
    if (tone === 'success') {
      return {
        pill: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/70',
        bar: 'bg-gradient-to-r from-teal-600 to-emerald-500',
        text: 'text-emerald-700 dark:text-emerald-300'
      };
    }
    if (tone === 'warning') {
      return {
        pill: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border border-amber-200 dark:border-amber-800/70',
        bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
        text: 'text-amber-700 dark:text-amber-300'
      };
    }
    return {
      pill: 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border border-rose-200 dark:border-rose-800/70',
      bar: 'bg-gradient-to-r from-rose-600 to-red-500',
      text: 'text-rose-700 dark:text-rose-300'
    };
  }

  function parseMonthYear(str) {
    if (!str || typeof str !== 'string') return null;
    const m = str
      .trim()
      .toUpperCase()
      .match(/^([A-Z]{3})\s+(\d{4})$/);
    if (!m) return null;
    const months = {
      JAN: 0,
      FEB: 1,
      MAR: 2,
      APR: 3,
      MAY: 4,
      JUN: 5,
      JUL: 6,
      AUG: 7,
      SEP: 8,
      OCT: 9,
      NOV: 10,
      DEC: 11
    };
    const idx = months[m[1]];
    if (idx === undefined) return null;
    return new Date(Number(m[2]), idx, 15).getTime();
  }

  function computeShelfLife(data) {
    const status = data?.expiry?.status || 'unreadable';
    const tf = data?.expiry?.timeframeText || '';
    if (status === 'expired') return { pct: 6, label: tf || 'Expired', tone: 'danger' };
    if (status === 'unreadable') return { pct: 35, label: tf || 'Stamp unclear', tone: 'warning' };
    const mfgMs = parseMonthYear(data?.mfgDate);
    const expMs = parseMonthYear(data?.expDate);
    let pct = status === 'expiring_soon' ? 22 : 76;
    if (mfgMs && expMs && expMs > mfgMs) {
      pct = Math.max(12, Math.min(100, Math.round(((expMs - Date.now()) / (expMs - mfgMs)) * 100)));
    }
    if (status === 'expiring_soon')
      return { pct: Math.min(pct, 28), label: tf || 'Expiring soon', tone: 'warning' };
    return { pct, label: tf || 'Valid', tone: 'success' };
  }

  function renderReport(data) {
    if (!data) return;
    state.currentResult = data;
    $('report-empty-state').classList.add('hidden');
    $('report-content').classList.remove('hidden');

    $('report-retake-banner').classList.toggle('hidden', !data.needsRetake);

    const alerts = data?.cabinetCheck?.alerts || [];
    const cabinetBanner = $('report-cabinet-banner');
    if (alerts.length > 0 || data?.cabinetCheck?.tailoredAdvice) {
      cabinetBanner.classList.remove('hidden');
      const ul = $('report-cabinet-alerts');
      ul.innerHTML = '';
      alerts.forEach((a) => {
        const li = document.createElement('li');
        li.textContent = a;
        ul.appendChild(li);
      });
      $('report-cabinet-advice').textContent = data?.cabinetCheck?.tailoredAdvice || '';
    } else {
      cabinetBanner.classList.add('hidden');
    }

    $('result-image').src = data.imageUrl || '/assets/logo.png';
    $('result-image').onerror = () => {
      $('result-image').src = '/assets/logo.png';
    };
    $('result-name').textContent = data.medicineName || 'Medicine Strip';
    $('result-composition').textContent = data.genericComposition || '';
    $('result-batch').textContent = data.batchLine || '';

    const authStatus = data?.authenticity?.status || 'uncertain';
    const topToneKey =
      data?.expiry?.status === 'expired'
        ? 'danger'
        : authStatus === 'authentic'
          ? 'success'
          : authStatus === 'fake'
            ? 'danger'
            : 'warning';
    const topTone = getToneClasses(topToneKey);
    $('result-auth-badge').className =
      `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-xs font-bold ${topTone.pill}`;
    $('result-auth-badge-text').textContent = data?.authenticity?.badgeLabel || 'Checked';

    const score = Math.max(0, Math.min(100, Math.round(Number(data?.authenticity?.confidenceScore || 50))));
    const confTone = getToneClasses(
      authStatus === 'authentic' ? 'success' : authStatus === 'fake' ? 'danger' : 'warning'
    );
    $('result-confidence-value').textContent = `${score}% Confidence`;
    $('result-confidence-value').className = `font-mono font-bold tabular-nums ${confTone.text}`;
    $('result-confidence-bar').className = `h-full rounded-full transition-all duration-500 ${confTone.bar}`;
    $('result-confidence-bar').style.width = `${score}%`;

    $('result-category').textContent = data.category || 'Medicine';
    $('result-purpose').textContent = data.purpose || '';

    const aTone = getToneClasses(
      authStatus === 'authentic' ? 'success' : authStatus === 'fake' ? 'danger' : 'warning'
    );
    $('result-auth-pill').className = `font-label text-xs font-bold px-2.5 py-0.5 rounded-full ${aTone.pill}`;
    $('result-auth-pill').textContent = data?.authenticity?.pillLabel || 'Checked';
    $('result-auth-detail').textContent = data?.authenticity?.summary || '';

    const indList = $('result-auth-indicators');
    indList.innerHTML = '';
    (data?.authenticity?.indicators || []).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      indList.appendChild(li);
    });

    const eStatus = data?.expiry?.status || 'unreadable';
    const eTone = getToneClasses(
      eStatus === 'valid' ? 'success' : eStatus === 'expired' ? 'danger' : 'warning'
    );
    $('result-expiry-pill').className =
      `font-label text-xs font-bold px-2.5 py-0.5 rounded-full ${eTone.pill}`;
    $('result-expiry-pill').textContent = data?.expiry?.pillLabel || 'Check Stamp';
    const tf = data?.expiry?.timeframeText ? ` (${data.expiry.timeframeText})` : '';
    $('result-expiry-date').textContent = `${data?.expiry?.formattedDate || 'EXP: NOT VISIBLE'}${tf}`;
    $('result-expiry-note').textContent = data?.expiry?.note || '';

    const shelf = computeShelfLife(data);
    const shelfTone = getToneClasses(shelf.tone);
    $('result-expiry-shelf-label').textContent = shelf.label;
    $('result-expiry-shelf-label').className = `font-mono tabular-nums ${shelfTone.text}`;
    $('result-expiry-bar').className = `h-full rounded-full transition-all duration-500 ${shelfTone.bar}`;
    $('result-expiry-bar').style.width = `${shelf.pct}%`;

    $('result-dose-population').textContent = data?.dosage?.population || 'Adults';
    $('result-dose-detail').textContent = data?.dosage?.instructions || '';
    $('result-dose-max').textContent = data?.dosage?.maxDaily || 'CHECK LABEL';
    $('result-dose-warning').textContent = data?.dosage?.warning || 'Pharmacist check';

    const tagsEl = $('result-dose-tags');
    tagsEl.innerHTML = '';
    (data?.dosage?.scheduleTags || []).forEach((tag) => {
      const span = document.createElement('span');
      span.className =
        'px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-label text-[11px] font-bold text-slate-700 dark:text-slate-200';
      span.textContent = tag;
      tagsEl.appendChild(span);
    });

    $('result-disclaimer').textContent =
      data.disclaimer ||
      'Not medical advice. Confirm prescription medicines and unclear stamps with a licensed doctor or pharmacist.';

    // Feedback state
    if (data.feedback) {
      $('feedback-status-text').textContent =
        `Feedback recorded: ${data.feedback.wasCorrect ? 'Accurate' : 'Needs correction'}${data.feedback.comment ? ` — "${data.feedback.comment}"` : ''}`;
      $('feedback-status-text').classList.remove('hidden');
      $('feedback-comment-row').classList.add('hidden');
    } else {
      $('feedback-status-text').classList.add('hidden');
      $('feedback-comment-row').classList.add('hidden');
      $('feedback-comment-input').value = '';
    }
  }

  async function loadSingleScan(scanId) {
    hideError();
    $('report-empty-state').classList.add('hidden');
    try {
      const res = await apiFetch(`/api/scans/${encodeURIComponent(scanId)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        $('report-content').classList.add('hidden');
        $('report-empty-state').classList.remove('hidden');
        showError(data.error || 'Scan record not found.');
        return;
      }
      renderReport(data.scan);
    } catch (_err) {
      showError('Failed to load scan details.');
    }
  }

  // Image compression (max 1280 px wide per Section 13)
  function compressImageFile(file, maxDimension = 1280, quality = 0.85) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const rawDataUrl = ev.target?.result;
        if (typeof rawDataUrl !== 'string') return resolve({ file, dataUrl: null });
        const img = new Image();
        img.onload = () => {
          const longest = Math.max(img.width, img.height);
          if (longest <= maxDimension && file.size <= 1.2 * 1024 * 1024) {
            return resolve({ file, dataUrl: rawDataUrl });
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
              if (!blob) return resolve({ file, dataUrl: rawDataUrl });
              const compressedFile = new File(
                [blob],
                (file.name || 'strip').replace(/\.[^.]+$/, '') + '.jpg',
                {
                  type: 'image/jpeg'
                }
              );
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

  function showDropzonePreview(dataUrl) {
    state.lastImageDataUrl = dataUrl;
    $('dropzone-preview-img').src = dataUrl;
    $('dropzone-preview-wrap').classList.remove('hidden');
    $('dropzone-empty-icon').classList.add('hidden');
    $('btn-reanalyze').classList.remove('hidden');
  }

  function clearDropzonePreview() {
    state.lastImageFile = null;
    state.lastImageDataUrl = null;
    $('dropzone-preview-img').src = '';
    $('dropzone-preview-wrap').classList.add('hidden');
    $('dropzone-empty-icon').classList.remove('hidden');
    $('btn-reanalyze').classList.add('hidden');
    $('strip-file-input').value = '';
    $('strip-camera-fallback-input').value = '';
  }

  function setScanSteps(stage) {
    const setIcon = (id, stateName) => {
      const el = $(id);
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
      $('scan-status-text').textContent = 'Extracting strip identity & batch info...';
      setIcon('step-1-icon', 'active');
      setIcon('step-2-icon', 'idle');
      setIcon('step-3-icon', 'idle');
    } else if (stage === 2) {
      $('scan-status-text').textContent = 'Verifying schema & expiry stamp...';
      setIcon('step-1-icon', 'done');
      setIcon('step-2-icon', 'active');
      setIcon('step-3-icon', 'idle');
    } else if (stage === 3) {
      $('scan-status-text').textContent = 'Cross-checking Medicine Cabinet...';
      setIcon('step-1-icon', 'done');
      setIcon('step-2-icon', 'done');
      setIcon('step-3-icon', 'active');
    } else {
      $('scan-status-text').textContent = 'Verification complete';
      setIcon('step-1-icon', 'done');
      setIcon('step-2-icon', 'done');
      setIcon('step-3-icon', 'done');
    }
  }

  async function analyzeWithProgress(requestPromise, previewFallbackUrl) {
    hideError();
    if ($('dropzone-preview-wrap').classList.contains('hidden')) {
      showDropzonePreview(previewFallbackUrl || '/assets/logo.png');
    }
    setScanSteps(1);
    $('scan-overlay').classList.remove('hidden');
    $('btn-clear-preview').classList.add('hidden');
    const t1 = setTimeout(() => setScanSteps(2), 550);
    const t2 = setTimeout(() => setScanSteps(3), 1200);

    try {
      const res = await requestPromise;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === 'MISSING_API_KEY') $('api-key-banner').classList.remove('hidden');
        throw new Error(data.error || 'Analysis failed.');
      }
      setScanSteps(4);
      await new Promise((r) => setTimeout(r, 200));
      if (typeof data.aiUsedToday === 'number') {
        state.aiUsedToday = data.aiUsedToday;
        state.dailyLimit = data.dailyLimit || state.dailyLimit;
        updateHeaderUI();
      }
      renderReport(data.scan || data.result);
      showToast('Medicine strip verified and saved to your History.');
    } catch (err) {
      showError(err.message || 'Unable to verify strip image.');
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      $('scan-overlay').classList.add('hidden');
      $('btn-clear-preview').classList.remove('hidden');
    }
  }

  async function analyzeImageFile(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showError('Please upload a JPG, PNG, or WebP image file (max 5 MB).');
      return;
    }
    const prepared = await compressImageFile(file);
    state.lastImageFile = prepared.file;
    if (prepared.dataUrl) showDropzonePreview(prepared.dataUrl);

    const formData = new FormData();
    formData.append('image', prepared.file);
    formData.append('familyMember', $('scan-family-member').value || 'Self');
    formData.append('userNotes', $('scan-user-notes').value.trim());

    await analyzeWithProgress(
      apiFetch('/api/scans/analyze', { method: 'POST', body: formData }),
      prepared.dataUrl
    );
  }

  async function analyzeBase64Capture(dataUrl) {
    showDropzonePreview(dataUrl);
    await analyzeWithProgress(
      apiFetch('/api/scans/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: 'image/jpeg',
          familyMember: $('scan-family-member').value || 'Self',
          userNotes: $('scan-user-notes').value.trim()
        })
      }),
      dataUrl
    );
  }

  async function analyzeSample(sampleKey) {
    await analyzeWithProgress(
      apiFetch('/api/scans/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleKey,
          familyMember: $('scan-family-member').value || 'Self',
          userNotes: $('scan-user-notes').value.trim()
        })
      }),
      '/assets/logo.png'
    );
  }

  // Camera Modal
  function stopCamera() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((t) => t.stop());
      state.cameraStream = null;
    }
    $('camera-video').srcObject = null;
  }

  async function openCameraModal() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('strip-camera-fallback-input').click();
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: state.facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });
      state.cameraStream = stream;
      $('camera-video').srcObject = stream;
      $('camera-modal').classList.remove('hidden');
    } catch (_err) {
      $('strip-camera-fallback-input').click();
    }
  }

  function closeCameraModal() {
    stopCamera();
    $('camera-modal').classList.add('hidden');
  }

  function captureCameraFrame() {
    const video = $('camera-video');
    if (!video.videoWidth || !video.videoHeight) {
      showError('Camera feed is not ready yet.');
      return;
    }
    const canvas = $('camera-canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    closeCameraModal();
    analyzeBase64Capture(dataUrl);
  }

  // Feedback
  async function submitFeedback(wasCorrect, comment = '') {
    if (!state.currentResult?.id) return;
    try {
      const res = await apiFetch(`/api/scans/${encodeURIComponent(state.currentResult.id)}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wasCorrect, comment })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save feedback.');
      state.currentResult.feedback = data.feedback;
      $('feedback-status-text').textContent =
        `Thank you! Feedback saved (${wasCorrect ? 'Accurate' : 'Needs correction'}).`;
      $('feedback-status-text').classList.remove('hidden');
      $('feedback-comment-row').classList.add('hidden');
    } catch (err) {
      showError(err.message);
    }
  }

  // Medicine Cabinet CRUD
  async function loadCabinet() {
    hideError();
    $('cabinet-loading').classList.remove('hidden');
    $('cabinet-empty').classList.add('hidden');
    $('cabinet-grid').innerHTML = '';

    const params = new URLSearchParams({
      q: $('cabinet-search').value.trim(),
      status: $('cabinet-status-filter').value,
      familyMember: $('cabinet-member-filter').value
    });

    try {
      const res = await apiFetch(`/api/cabinet?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load Medicine Cabinet.');
      state.cabinetItems = data.items || [];
      renderCabinetGrid();
    } catch (err) {
      showError(err.message);
    } finally {
      $('cabinet-loading').classList.add('hidden');
    }
  }

  function renderCabinetGrid() {
    const grid = $('cabinet-grid');
    grid.innerHTML = '';
    if (state.cabinetItems.length === 0) {
      $('cabinet-empty').classList.remove('hidden');
      return;
    }
    $('cabinet-empty').classList.add('hidden');

    state.cabinetItems.forEach((item) => {
      const statusBadge =
        item.status === 'active'
          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
          : item.status === 'expired_disposed'
            ? 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
            : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300';

      const card = document.createElement('article');
      card.className =
        'p-4 rounded-2xl bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-3';
      card.innerHTML = `
        <div class="flex flex-col gap-1.5">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-headline font-bold text-base text-slate-900 dark:text-white"></h3>
            <span class="px-2.5 py-0.5 rounded-full font-label text-[11px] font-bold ${statusBadge}"></span>
          </div>
          <p class="font-body text-xs text-slate-500 dark:text-slate-400" data-field="comp"></p>
          <div class="flex flex-wrap gap-1.5 pt-1">
            <span class="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 font-label text-[11px] font-bold" data-field="member"></span>
            <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[11px]" data-field="exp"></span>
          </div>
          <p class="font-body text-xs text-slate-700 dark:text-slate-300 pt-1" data-field="schedule"></p>
        </div>
        <div class="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
          <button type="button" class="btn-cab-detail text-xs font-label font-bold text-teal-700 dark:text-teal-300 hover:underline">View Details</button>
          <div class="flex items-center gap-1.5">
            <button type="button" class="btn-cab-edit px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-label font-bold">Edit</button>
            <button type="button" class="btn-cab-delete px-2.5 py-1 rounded-full border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-label font-bold">Delete</button>
          </div>
        </div>
      `;
      card.querySelector('h3').textContent = item.medicineName;
      card.querySelector('span.rounded-full').textContent = item.status.replace('_', ' ');
      card.querySelector('[data-field="comp"]').textContent = item.genericComposition || item.category;
      card.querySelector('[data-field="member"]').textContent = item.familyMember || 'Self';
      card.querySelector('[data-field="exp"]').textContent = `EXP: ${item.expDate || 'N/A'}`;
      card.querySelector('[data-field="schedule"]').textContent = item.dosageSchedule || 'No schedule noted';

      card.querySelector('.btn-cab-detail').addEventListener('click', () => openCabinetDetail(item.id));
      card.querySelector('.btn-cab-edit').addEventListener('click', () => openCabinetModal(item));
      card.querySelector('.btn-cab-delete').addEventListener('click', () => deleteCabinetItem(item.id));
      grid.appendChild(card);
    });
  }

  function openCabinetModal(prefill = null) {
    $('cabinet-modal-title').textContent = prefill?.id ? 'Edit Cabinet Medicine' : 'Add Medicine to Cabinet';
    $('cab-id').value = prefill?.id || '';
    $('cab-linked-scan').value = prefill?.linkedScanId || '';
    $('cab-name').value = prefill?.medicineName || '';
    $('cab-composition').value = prefill?.genericComposition || '';
    $('cab-member').value = prefill?.familyMember || 'Self';
    $('cab-category').value = prefill?.category || 'Medicine';
    $('cab-exp').value = prefill?.expDate || '';
    $('cab-status').value = prefill?.status || 'active';
    $('cab-schedule').value = prefill?.dosageSchedule || '';
    $('cab-notes').value = prefill?.notes || '';
    $('cabinet-modal').classList.remove('hidden');
  }

  function closeCabinetModal() {
    $('cabinet-modal').classList.add('hidden');
  }

  async function saveCabinetForm(e) {
    e.preventDefault();
    const id = $('cab-id').value.trim();
    const payload = {
      medicineName: $('cab-name').value.trim(),
      genericComposition: $('cab-composition').value.trim(),
      familyMember: $('cab-member').value,
      category: $('cab-category').value.trim() || 'Medicine',
      expDate: $('cab-exp').value.trim() || 'UNREADABLE',
      status: $('cab-status').value,
      dosageSchedule: $('cab-schedule').value.trim(),
      notes: $('cab-notes').value.trim(),
      linkedScanId: $('cab-linked-scan').value.trim() || null
    };

    try {
      const url = id ? `/api/cabinet/${encodeURIComponent(id)}` : '/api/cabinet';
      const method = id ? 'PATCH' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save medicine.');
      closeCabinetModal();
      showToast(id ? 'Cabinet medicine updated.' : 'Medicine added to your Cabinet.');
      if (!$('view-cabinet').classList.contains('hidden')) {
        await loadCabinet();
      }
    } catch (err) {
      showError(err.message);
    }
  }

  async function openCabinetDetail(id) {
    try {
      const res = await apiFetch(`/api/cabinet/${encodeURIComponent(id)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Medicine not found.');
      const item = data.item;
      state.selectedCabinetItem = item;
      $('cab-detail-title').textContent = item.medicineName;
      const body = $('cab-detail-body');
      body.innerHTML = '';

      const rows = [
        ['Composition', item.genericComposition || 'Not specified'],
        ['Family Member', item.familyMember || 'Self'],
        ['Category', item.category || 'Medicine'],
        ['Expiry Stamp', item.expDate || 'UNREADABLE'],
        ['Schedule', item.dosageSchedule || 'None'],
        ['Status', item.status],
        [
          'Last Dose Logged',
          item.lastTakenAt ? new Date(item.lastTakenAt).toLocaleString() : 'Not logged yet'
        ],
        ['Notes', item.notes || '—']
      ];
      rows.forEach(([label, val]) => {
        const row = document.createElement('div');
        row.className = 'flex justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-1.5';
        const k = document.createElement('span');
        k.className = 'font-label text-xs font-bold text-slate-500';
        k.textContent = label;
        const v = document.createElement('span');
        v.className = 'text-right font-body text-xs sm:text-sm';
        v.textContent = val;
        row.appendChild(k);
        row.appendChild(v);
        body.appendChild(row);
      });

      $('cabinet-detail-modal').classList.remove('hidden');
    } catch (err) {
      showError(err.message);
    }
  }

  async function deleteCabinetItem(id) {
    try {
      const res = await apiFetch(`/api/cabinet/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to delete medicine.');
      showToast('Removed medicine from Cabinet.');
      await loadCabinet();
    } catch (err) {
      showError(err.message);
    }
  }

  // History (search, filter, pagination)
  async function loadHistory() {
    hideError();
    $('history-loading').classList.remove('hidden');
    $('history-empty').classList.add('hidden');
    $('history-grid').innerHTML = '';

    const params = new URLSearchParams({
      q: $('history-search').value.trim(),
      status: $('history-status-filter').value,
      category: $('history-category-filter').value,
      page: String(state.historyPage),
      limit: '6'
    });

    try {
      const res = await apiFetch(`/api/scans?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load scan history.');

      const items = data.items || [];
      state.historyPage = data.page || 1;
      state.historyTotalPages = data.totalPages || 1;

      if (items.length === 0) {
        $('history-empty').classList.remove('hidden');
        $('history-pagination').classList.add('hidden');
        return;
      }

      $('history-pagination').classList.remove('hidden');
      $('history-page-info').textContent =
        `Page ${state.historyPage} of ${state.historyTotalPages} (${data.total} total)`;
      $('btn-history-prev').disabled = state.historyPage <= 1;
      $('btn-history-next').disabled = state.historyPage >= state.historyTotalPages;

      items.forEach((scan) => {
        const isExpired = scan.expiry?.status === 'expired';
        const authStatus = scan.authenticity?.status;
        const tone =
          isExpired || authStatus === 'fake' ? 'danger' : authStatus === 'authentic' ? 'success' : 'warning';
        const pillCls = getToneClasses(tone).pill;

        const card = document.createElement('article');
        card.className =
          'p-4 rounded-2xl bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-3';
        card.innerHTML = `
          <div class="flex flex-col gap-1.5">
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-headline font-bold text-base text-slate-900 dark:text-white truncate"></h3>
              <span class="shrink-0 px-2.5 py-0.5 rounded-full font-label text-[11px] font-bold ${pillCls}"></span>
            </div>
            <p class="font-body text-xs text-slate-500 dark:text-slate-400" data-field="meta"></p>
            <p class="font-mono text-[11px] text-slate-700 dark:text-slate-300" data-field="exp"></p>
          </div>
          <div class="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
            <button type="button" class="btn-scan-open text-xs font-label font-bold text-teal-700 dark:text-teal-300 hover:underline">Open Report</button>
            <button type="button" class="btn-scan-delete text-xs font-label font-bold text-rose-600 dark:text-rose-300 hover:underline">Delete</button>
          </div>
        `;
        card.querySelector('h3').textContent = scan.medicineName;
        card.querySelector('span.rounded-full').textContent = isExpired
          ? 'Expired'
          : scan.authenticity?.pillLabel || 'Checked';
        card.querySelector('[data-field="meta"]').textContent =
          `${scan.category} · ${scan.familyMember || 'Self'} · ${new Date(scan.createdAt).toLocaleDateString()}`;
        card.querySelector('[data-field="exp"]').textContent =
          scan.expiry?.formattedDate || 'EXP: NOT VISIBLE';

        card.querySelector('.btn-scan-open').addEventListener('click', () => navigate(`/scans/${scan.id}`));
        card.querySelector('.btn-scan-delete').addEventListener('click', async () => {
          const delRes = await apiFetch(`/api/scans/${encodeURIComponent(scan.id)}`, { method: 'DELETE' });
          if (delRes.ok) {
            showToast('Scan deleted.');
            await loadHistory();
          }
        });
        $('history-grid').appendChild(card);
      });
    } catch (err) {
      showError(err.message);
    } finally {
      $('history-loading').classList.add('hidden');
    }
  }

  // Insights Dashboard with Chart.js
  async function loadDashboard() {
    hideError();
    $('dashboard-loading').classList.remove('hidden');
    try {
      const res = await apiFetch('/api/stats');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load dashboard stats.');
      const s = data.stats;

      $('stat-total-scans').textContent = String(s.totalScans);
      $('stat-active-cabinet').textContent = String(s.activeCabinetCount);
      $('stat-ai-quota').textContent = `${s.aiUsedToday} / ${s.dailyLimit}`;
      $('stat-feedback-accuracy').textContent =
        s.feedbackSummary?.accuracyPct !== null ? `${s.feedbackSummary.accuracyPct}%` : 'No ratings yet';

      const alertsEl = $('dashboard-expiry-alerts');
      alertsEl.innerHTML = '';
      if (!s.expiringAlerts || s.expiringAlerts.length === 0) {
        alertsEl.innerHTML =
          '<p class="font-body text-sm text-slate-500">No expired or expiring-soon medicines flagged.</p>';
      } else {
        s.expiringAlerts.forEach((a) => {
          const row = document.createElement('div');
          row.className =
            'flex items-center justify-between gap-3 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs sm:text-sm';
          row.innerHTML = `<span class="font-bold"></span><span class="font-mono text-xs"></span>`;
          row.querySelector('span.font-bold').textContent = a.medicineName;
          row.querySelector('span.font-mono').textContent =
            `${a.formattedDate} (${a.timeframeText || a.status})`;
          alertsEl.appendChild(row);
        });
      }

      if (window.Chart) {
        if (state.authChart) state.authChart.destroy();
        state.authChart = new window.Chart($('chart-authenticity'), {
          type: 'doughnut',
          data: {
            labels: ['Authentic', 'Suspicious', 'Fake', 'Uncertain'],
            datasets: [
              {
                data: [
                  s.statusCounts.authentic || 0,
                  s.statusCounts.suspicious || 0,
                  s.statusCounts.fake || 0,
                  s.statusCounts.uncertain || 0
                ],
                backgroundColor: ['#0F766E', '#D97706', '#BE123C', '#64748B']
              }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });

        if (state.weeklyChart) state.weeklyChart.destroy();
        state.weeklyChart = new window.Chart($('chart-weekly'), {
          type: 'bar',
          data: {
            labels: (s.weeklyTrend || []).map((d) => d.label),
            datasets: [
              {
                label: 'Scans',
                data: (s.weeklyTrend || []).map((d) => d.count),
                backgroundColor: '#0D9488',
                borderRadius: 6
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
          }
        });
      }
    } catch (err) {
      showError(err.message);
    } finally {
      $('dashboard-loading').classList.add('hidden');
    }
  }

  // Profile
  async function loadProfile() {
    try {
      const res = await apiFetch('/api/profile');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load profile.');
      state.user = data.user;
      state.aiUsedToday = data.aiUsedToday || 0;
      state.dailyLimit = data.dailyLimit || 20;
      $('profile-name').value = data.user.name;
      $('profile-email').value = data.user.email;
      $('profile-language').value = data.user.preferredLanguage || 'en';
      $('profile-alert-days').value = String(data.user.expiryAlertDays || 60);
      $('profile-quota-detail').textContent = `${state.aiUsedToday} / ${state.dailyLimit} scans used today`;
      updateHeaderUI();
    } catch (err) {
      showError(err.message);
    }
  }

  function bindEvents() {
    $('btn-dismiss-error').addEventListener('click', hideError);
    $('btn-dismiss-toast').addEventListener('click', hideToast);
    $('btn-recheck-env').addEventListener('click', refreshHealth);
    $('btn-api-status').addEventListener('click', refreshHealth);

    // SPA links
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-route]');
      if (!link) return;
      e.preventDefault();
      navigate(link.getAttribute('data-route'));
    });

    document.querySelectorAll('.landing-sample-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderLandingSample(btn.getAttribute('data-landing-sample')));
    });

    $('btn-fill-demo').addEventListener('click', () => {
      $('login-email').value = 'demo@dawacheck.app';
      $('login-password').value = 'DawaCheck@2026';
    });

    $('btn-landing-demo-login').addEventListener('click', async () => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'demo@dawacheck.app', password: 'DawaCheck@2026' })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Demo login failed.');
        state.user = data.user;
        await restoreSession();
        navigate('/scan');
      } catch (err) {
        showError(err.message);
      }
    });

    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();
      const btn = $('btn-login-submit');
      btn.disabled = true;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: $('login-email').value.trim(),
            password: $('login-password').value
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Login failed.');
        state.user = data.user;
        await restoreSession();
        const nextParam = new URLSearchParams(window.location.search).get('next');
        navigate(nextParam && nextParam.startsWith('/') ? nextParam : '/scan');
      } catch (err) {
        showError(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    $('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();
      const btn = $('btn-register-submit');
      btn.disabled = true;
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: $('register-name').value.trim(),
            email: $('register-email').value.trim(),
            password: $('register-password').value,
            preferredLanguage: $('register-language').value
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Registration failed.');
        state.user = data.user;
        await restoreSession();
        showToast('Account created! Welcome to DawaCheck.');
        navigate('/scan');
      } catch (err) {
        showError(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    $('btn-logout').addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      state.user = null;
      state.currentResult = null;
      updateHeaderUI();
      showToast('You have been logged out.');
      navigate('/');
    });

    // Scanner actions
    $('btn-take-photo').addEventListener('click', openCameraModal);
    $('btn-upload-photo').addEventListener('click', () => $('strip-file-input').click());
    $('btn-clear-preview').addEventListener('click', clearDropzonePreview);
    $('btn-reanalyze').addEventListener('click', () => {
      if (state.lastImageFile) analyzeImageFile(state.lastImageFile);
      else if (state.lastImageDataUrl) analyzeBase64Capture(state.lastImageDataUrl);
    });
    $('strip-file-input').addEventListener('change', (e) => {
      if (e.target.files?.[0]) analyzeImageFile(e.target.files[0]);
    });
    $('strip-camera-fallback-input').addEventListener('change', (e) => {
      if (e.target.files?.[0]) analyzeImageFile(e.target.files[0]);
    });

    const dz = $('dropzone');
    ['dragenter', 'dragover'].forEach((evt) =>
      dz.addEventListener(evt, (e) => {
        e.preventDefault();
        dz.classList.add('drag-active', 'ring-2', 'ring-teal-500/50');
      })
    );
    ['dragleave', 'drop'].forEach((evt) =>
      dz.addEventListener(evt, (e) => {
        e.preventDefault();
        dz.classList.remove('drag-active', 'ring-2', 'ring-teal-500/50');
      })
    );
    dz.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) analyzeImageFile(file);
    });

    document.addEventListener('paste', (e) => {
      if ($('view-scan').classList.contains('hidden')) return;
      for (const item of e.clipboardData?.items || []) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            analyzeImageFile(file);
            break;
          }
        }
      }
    });

    $('btn-close-camera').addEventListener('click', closeCameraModal);
    $('btn-capture-frame').addEventListener('click', captureCameraFrame);
    $('btn-switch-camera').addEventListener('click', () => {
      state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
      openCameraModal();
    });
    $('btn-camera-use-file').addEventListener('click', () => {
      closeCameraModal();
      $('strip-file-input').click();
    });

    document.querySelectorAll('.sample-trigger').forEach((btn) => {
      btn.addEventListener('click', () => analyzeSample(btn.getAttribute('data-sample')));
    });

    $('btn-add-to-cabinet').addEventListener('click', () => {
      if (!state.currentResult) return;
      openCabinetModal({
        medicineName: state.currentResult.medicineName,
        genericComposition: state.currentResult.genericComposition,
        familyMember: state.currentResult.familyMember || 'Self',
        category: state.currentResult.category || 'Medicine',
        expDate: state.currentResult.expDate || 'UNREADABLE',
        status: state.currentResult.expiry?.status === 'expired' ? 'expired_disposed' : 'active',
        dosageSchedule: state.currentResult.dosage?.instructions || '',
        linkedScanId: state.currentResult.id
      });
    });

    $('btn-fb-yes').addEventListener('click', () => submitFeedback(true));
    $('btn-fb-no').addEventListener('click', () => {
      $('feedback-comment-row').classList.remove('hidden');
      $('feedback-comment-input').focus();
    });
    $('btn-fb-save-comment').addEventListener('click', () => {
      submitFeedback(false, $('feedback-comment-input').value.trim());
    });

    // Cabinet events
    $('btn-open-add-cabinet').addEventListener('click', () => openCabinetModal());
    $('btn-close-cabinet-modal').addEventListener('click', closeCabinetModal);
    $('btn-cancel-cabinet-modal').addEventListener('click', closeCabinetModal);
    $('cabinet-form').addEventListener('submit', saveCabinetForm);
    $('cabinet-search').addEventListener('input', loadCabinet);
    $('cabinet-status-filter').addEventListener('change', loadCabinet);
    $('cabinet-member-filter').addEventListener('change', loadCabinet);
    $('btn-close-cab-detail').addEventListener('click', () =>
      $('cabinet-detail-modal').classList.add('hidden')
    );
    $('btn-cab-detail-edit').addEventListener('click', () => {
      $('cabinet-detail-modal').classList.add('hidden');
      if (state.selectedCabinetItem) openCabinetModal(state.selectedCabinetItem);
    });
    $('btn-cab-detail-taken').addEventListener('click', async () => {
      if (!state.selectedCabinetItem) return;
      const res = await apiFetch(`/api/cabinet/${encodeURIComponent(state.selectedCabinetItem.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markTaken: true })
      });
      if (res.ok) {
        showToast('Dose intake logged.');
        await openCabinetDetail(state.selectedCabinetItem.id);
        await loadCabinet();
      }
    });

    // History events
    $('history-search').addEventListener('input', () => {
      state.historyPage = 1;
      loadHistory();
    });
    $('history-status-filter').addEventListener('change', () => {
      state.historyPage = 1;
      loadHistory();
    });
    $('history-category-filter').addEventListener('change', () => {
      state.historyPage = 1;
      loadHistory();
    });
    $('btn-history-prev').addEventListener('click', () => {
      if (state.historyPage > 1) {
        state.historyPage -= 1;
        loadHistory();
      }
    });
    $('btn-history-next').addEventListener('click', () => {
      if (state.historyPage < state.historyTotalPages) {
        state.historyPage += 1;
        loadHistory();
      }
    });

    // Profile events
    $('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();
      try {
        const res = await apiFetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: $('profile-name').value.trim(),
            preferredLanguage: $('profile-language').value,
            expiryAlertDays: Number($('profile-alert-days').value)
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not update profile.');
        state.user = data.user;
        updateHeaderUI();
        showToast('Profile preferences updated.');
      } catch (err) {
        showError(err.message);
      }
    });

    window.addEventListener('popstate', () => {
      navigate(window.location.pathname, true);
    });
  }

  async function init() {
    initTheme();
    bindEvents();
    await Promise.all([refreshHealth(), restoreSession()]);
    await navigate(window.location.pathname || '/', true);
  }

  init();
})();
