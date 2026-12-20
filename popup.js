(() => {
  'use strict';

  const PRESETS = {
    balanced: {
      label: 'Balanced',
      settings: {
        enabled: true,
        disableAmbientMode: true,
        disableHoverPreviews: true,
        disableAnimations: false,
        disableBlurAndShadows: false,
        optimizeRendering: true,
        trimLongSessionMemory: false,
        autoCollapseLiveChat: true,
        stopChannelTrailers: true,
        cleanPlayerOverlays: false,
        blockStoryboards: false,
        blockTelemetry: true,
        optimizeThumbnails: true,
        optimizeAvatars: true,
        useSystemFont: false,
        codecMode: 'auto',
        disable60fps: false,
        turboLogo: true
      }
    },
    turbo: {
      label: 'Turbo',
      settings: {
        enabled: true,
        disableAmbientMode: true,
        disableHoverPreviews: true,
        disableAnimations: true,
        disableBlurAndShadows: true,
        optimizeRendering: true,
        trimLongSessionMemory: true,
        autoCollapseLiveChat: true,
        stopChannelTrailers: true,
        cleanPlayerOverlays: false,
        blockStoryboards: false,
        blockTelemetry: true,
        optimizeThumbnails: true,
        optimizeAvatars: true,
        useSystemFont: false,
        codecMode: 'auto',
        disable60fps: false,
        turboLogo: true
      }
    },
    ultra: {
      label: 'Ultra Lite',
      settings: {
        enabled: true,
        disableAmbientMode: true,
        disableHoverPreviews: true,
        disableAnimations: true,
        disableBlurAndShadows: true,
        optimizeRendering: true,
        trimLongSessionMemory: true,
        autoCollapseLiveChat: true,
        stopChannelTrailers: true,
        cleanPlayerOverlays: true,
        blockStoryboards: true,
        blockTelemetry: true,
        optimizeThumbnails: true,
        optimizeAvatars: true,
        useSystemFont: true,
        codecMode: 'h264',
        disable60fps: true,
        turboLogo: true
      }
    }
  };

  const DEFAULT_SETTINGS = { ...PRESETS.turbo.settings };

  const DEFAULT_STATS = {
    blockedRequests: 0,
    savedBytes: 0,
    optimizedImages: 0
  };

  const FEATURE_KEYS = [
    'disable60fps',
    'stopChannelTrailers',
    'cleanPlayerOverlays',
    'blockTelemetry',
    'optimizeThumbnails',
    'optimizeAvatars',
    'useSystemFont',
    'blockStoryboards',
    'autoCollapseLiveChat',
    'optimizeRendering',
    'trimLongSessionMemory',
    'turboLogo',
    'disableAmbientMode',
    'disableHoverPreviews',
    'disableAnimations',
    'disableBlurAndShadows'
  ];

  const ALL_KEYS = ['enabled', ...FEATURE_KEYS];

  const CODEC_HINTS = {
    auto: "Uses YouTube's default codec selection (including 4K/HDR).",
    'no-av1': 'Disables AV1; uses VP9 & H.264 for lower CPU usage.',
    h264: 'Lightest hardware-decoded codec (instant seek, max 1080p). Applies on reload.'
  };

  const statusDot = document.getElementById('statusDot');
  const statusBadge = document.getElementById('statusBadge');
  const featuresList = document.getElementById('featuresList');
  const presetStatus = document.getElementById('presetStatus');
  const resetBtn = document.getElementById('resetBtn');
  const clearStatsBtn = document.getElementById('clearStatsBtn');
  const codecHint = document.getElementById('codecHint');

  const statRequests = document.getElementById('statRequests');
  const statSaved = document.getElementById('statSaved');
  const statImages = document.getElementById('statImages');

  const tabButtons = Array.from(document.querySelectorAll('.tab-btn[data-tab]'));
  const tabOptimize = document.getElementById('tabOptimize');
  const tabBenchmark = document.getElementById('tabBenchmark');

  const presetButtons = Array.from(document.querySelectorAll('.preset-card[data-preset]'));
  const codecButtons = Array.from(document.querySelectorAll('.seg-btn[data-codec]'));

  const analyzeBtn = document.getElementById('analyzeBtn');
  const deepAnalyzeBtn = document.getElementById('deepAnalyzeBtn');
  const saveBaselineBtn = document.getElementById('saveBaselineBtn');
  const clearBaselineBtn = document.getElementById('clearBaselineBtn');
  const copyReportBtn = document.getElementById('copyReportBtn');
  const baselineInfo = document.getElementById('baselineInfo');
  const compareBox = document.getElementById('compareBox');
  const diagContent = document.getElementById('diagContent');

  let lastEntry = null; // { kind: 'quick' | 'deep', report }
  let savedBaseline = null; // { kind: 'quick' | 'deep', report, savedAt }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) {
      return `${Math.max(0, Math.round(bytes || 0))} B`;
    }
    const kb = bytes / 1024;
    if (kb < 1024) {
      return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
    }
    return `${(kb / 1024).toFixed(2)} MB`;
  }

  function formatCount(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function detectActivePreset(settings) {
    for (const [id, preset] of Object.entries(PRESETS)) {
      const target = preset.settings;
      let matches = true;
      for (const k of FEATURE_KEYS) {
        if (Boolean(settings[k]) !== Boolean(target[k])) {
          matches = false;
          break;
        }
      }
      if (matches && (settings.codecMode || 'auto') === target.codecMode) {
        return id;
      }
    }
    return null;
  }

  function updateUI(settings) {
    for (const key of ALL_KEYS) {
      const input = document.getElementById(key);
      if (input) input.checked = Boolean(settings[key]);
    }

    const mode = settings.codecMode || 'auto';
    codecButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.codec === mode);
    });
    codecHint.textContent = CODEC_HINTS[mode] || CODEC_HINTS.auto;

    const activePreset = detectActivePreset(settings);
    presetButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === activePreset);
    });
    presetStatus.textContent = activePreset ? PRESETS[activePreset].label : 'Custom';

    const isEnabled = Boolean(settings.enabled);
    featuresList.classList.toggle('disabled', !isEnabled);
    statusDot.classList.toggle('paused', !isEnabled);
    statusBadge.classList.toggle('paused', !isEnabled);

    if (!isEnabled) {
      statusBadge.textContent = 'Paused';
    } else {
      const activeToggles = FEATURE_KEYS.filter((k) => Boolean(settings[k])).length;
      const codecActive = mode !== 'auto' ? 1 : 0;
      statusBadge.textContent = `Active • ${activeToggles + codecActive}/${FEATURE_KEYS.length + 1}`;
    }
  }

  function updateStatsUI(stats) {
    const s = { ...DEFAULT_STATS, ...(stats || {}) };
    statRequests.textContent = formatCount(s.blockedRequests);
    statSaved.textContent = formatBytes(s.savedBytes);
    statImages.textContent = formatCount(s.optimizedImages);
  }

  function loadSettings() {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      updateUI({ ...DEFAULT_SETTINGS, ...stored });
    });
  }

  function loadStats() {
    chrome.storage.local.get({ ytTurboStats: DEFAULT_STATS, ytTurboBaseline: null }, (data) => {
      updateStatsUI(data.ytTurboStats);
      savedBaseline = data.ytTurboBaseline || null;
      updateBaselineUI();
    });
  }

  // Tab navigation
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabButtons.forEach((b) => {
        const active = b.dataset.tab === target;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabOptimize.classList.toggle('active', target === 'optimize');
      tabBenchmark.classList.toggle('active', target === 'benchmark');
    });
  });

  // Preset buttons
  presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS[btn.dataset.preset];
      if (!preset) return;
      chrome.storage.sync.set(preset.settings, loadSettings);
    });
  });

  // Individual toggles
  for (const key of ALL_KEYS) {
    const input = document.getElementById(key);
    if (!input) continue;
    input.addEventListener('change', (e) => {
      chrome.storage.sync.set({ [key]: e.target.checked }, loadSettings);
    });
  }

  // Codec selector
  codecButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      chrome.storage.sync.set({ codecMode: btn.dataset.codec }, loadSettings);
    });
  });

  resetBtn.addEventListener('click', () => {
    chrome.storage.sync.set(DEFAULT_SETTINGS, loadSettings);
  });

  clearStatsBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'YT_TURBO_RESET_STATS' }, () => {
      void chrome.runtime.lastError;
      updateStatsUI(DEFAULT_STATS);
    });
  });

  // Baseline & Before/After Comparison
  function updateBaselineUI() {
    if (!savedBaseline) {
      baselineInfo.textContent = 'No baseline saved';
      clearBaselineBtn.classList.add('hidden');
      compareBox.classList.add('hidden');
      return;
    }

    const kindLabel = savedBaseline.kind === 'deep' ? 'Deep' : 'Quick';
    const pathLabel = (savedBaseline.report && savedBaseline.report.path) || '/';
    baselineInfo.textContent = `Baseline: ${kindLabel} (${pathLabel})`;
    clearBaselineBtn.classList.remove('hidden');

    if (lastEntry && lastEntry.kind === savedBaseline.kind) {
      renderComparison(savedBaseline.report, lastEntry.report, lastEntry.kind);
    } else {
      compareBox.classList.add('hidden');
    }
  }

  function buildDeltaBadge(before, after, higherIsBetter) {
    if (typeof before !== 'number' || typeof after !== 'number') {
      return '<span class="delta-pill delta-neutral">—</span>';
    }
    const diff = after - before;
    if (Math.abs(diff) < 0.01) {
      return '<span class="delta-pill delta-neutral">0%</span>';
    }
    const pct = before !== 0 ? Math.round((diff / before) * 100) : (after > 0 ? 100 : -100);
    const isGood = higherIsBetter ? diff > 0 : diff < 0;
    const sign = diff > 0 ? '+' : '';
    const cls = isGood ? 'delta-good' : 'delta-bad';
    return `<span class="delta-pill ${cls}">${sign}${pct}%</span>`;
  }

  function renderComparison(before, after, kind) {
    const rows =
      kind === 'quick'
        ? [
            { label: 'JS Heap (MB)', b: before.heapUsedMB, a: after.heapUsedMB, unit: 'MB', higher: false },
            { label: 'Long Tasks (ms)', b: before.longTaskTotalMs, a: after.longTaskTotalMs, unit: 'ms', higher: false },
            { label: 'DOM Nodes', b: before.domNodes, a: after.domNodes, unit: '', higher: false },
            { label: 'Hidden Canvases', b: before.canvases, a: after.canvases, unit: '', higher: false }
          ]
        : [
            { label: 'JS Heap (MB)', b: before.heapUsedMB, a: after.heapUsedMB, unit: 'MB', higher: false },
            { label: 'FPS', b: before.runtime?.fps, a: after.runtime?.fps, unit: '', higher: true },
            { label: 'will-change GPU', b: before.gpuAndCss?.willChangeCount, a: after.gpuAndCss?.willChangeCount, unit: '', higher: false },
            { label: 'Oversized Images', b: before.images?.oversizedImgs, a: after.images?.oversizedImgs, unit: '', higher: false },
            { label: 'Mutations / sec', b: before.runtime?.mutationsPerSec, a: after.runtime?.mutationsPerSec, unit: '', higher: false }
          ];

    const rowsHtml = rows
      .filter((r) => typeof r.b === 'number' && typeof r.a === 'number')
      .map(
        (r) => `
          <div class="compare-row">
            <span>${escapeHtml(r.label)}</span>
            <div class="compare-vals">
              <span>${escapeHtml(r.b)}${escapeHtml(r.unit)} → <strong>${escapeHtml(r.a)}${escapeHtml(r.unit)}</strong></span>
              ${buildDeltaBadge(r.b, r.a, r.higher)}
            </div>
          </div>
        `
      )
      .join('');

    compareBox.innerHTML = `
      <div class="compare-head">
        <span>Before → After Comparison</span>
        <span>${kind === 'deep' ? 'Deep Profile' : 'Quick Scan'}</span>
      </div>
      ${rowsHtml}
    `;
    compareBox.classList.remove('hidden');
  }

  function renderQuickReport(r) {
    lastEntry = { kind: 'quick', report: r };
    saveBaselineBtn.disabled = false;
    copyReportBtn.disabled = false;

    const heapText = r.heapUsedMB !== null ? `${r.heapUsedMB} MB` : '—';
    const topItemsHtml = (r.topHeavy || [])
      .map(
        (item) =>
          `<div class="diag-item"><span class="diag-url">[${escapeHtml(item.cat)}] ${escapeHtml(item.url)}</span><span class="diag-size">${escapeHtml(item.kb)} KB</span></div>`
      )
      .join('');

    diagContent.innerHTML = `
      <div class="diag-grid">
        <div class="diag-metric"><span>DOM Nodes</span><strong>${formatCount(r.domNodes)}</strong></div>
        <div class="diag-metric"><span>JS Heap</span><strong>${escapeHtml(heapText)}</strong></div>
        <div class="diag-metric"><span>Long Tasks (&gt;50ms)</span><strong>${r.longTaskCount} (${r.longTaskTotalMs} ms)</strong></div>
        <div class="diag-metric"><span>Resources</span><strong>${r.resourceCount} (${formatBytes(r.totalTransferKB * 1024)})</strong></div>
      </div>
      ${topItemsHtml ? `<div class="diag-list">${topItemsHtml}</div>` : ''}
    `;

    updateBaselineUI();
  }

  function renderDeepReport(r) {
    lastEntry = { kind: 'deep', report: r };
    saveBaselineBtn.disabled = false;
    copyReportBtn.disabled = false;

    const rt = r.runtime || {};
    const dom = r.dom || {};
    const gpu = r.gpuAndCss || {};
    const imgs = r.images || {};
    const vh = r.videoHealth;

    const videoLine = vh
      ? `<div class="diag-item"><span class="diag-url">Video (${escapeHtml(vh.res)}) • Buffer: ${escapeHtml(vh.bufferedAheadSec)}s</span><span class="diag-size">Drop: ${escapeHtml(vh.dropPct)}%</span></div>`
      : '';

    const tagsLine = (dom.topTags || [])
      .slice(0, 4)
      .map((t) => `${t.tag}:${t.count}`)
      .join(' · ');

    diagContent.innerHTML = `
      <div class="diag-grid">
        <div class="diag-metric"><span>FPS / Jank</span><strong>${escapeHtml(rt.fps ?? '—')} / ${escapeHtml(rt.jankFrames ?? 0)}</strong></div>
        <div class="diag-metric"><span>JS Heap</span><strong>${escapeHtml(r.heapUsedMB ?? '—')} MB</strong></div>
        <div class="diag-metric"><span>Hidden Dead DOM</span><strong>${formatCount(dom.hiddenDeadNodes)} (${escapeHtml(dom.hiddenDeadPct ?? 0)}%)</strong></div>
        <div class="diag-metric"><span>will-change GPU</span><strong>${escapeHtml(gpu.willChangeCount ?? 0)}</strong></div>
        <div class="diag-metric"><span>Mutations / sec</span><strong>${formatCount(rt.mutationsPerSec)}</strong></div>
        <div class="diag-metric"><span>Oversized Imgs</span><strong>${escapeHtml(imgs.oversizedImgs ?? 0)} / ${escapeHtml(imgs.loadedImgs ?? 0)}</strong></div>
      </div>
      <div class="diag-list">
        ${videoLine}
        <div class="diag-item"><span class="diag-url">INP: ${escapeHtml(rt.worstInpMs ?? 0)}ms · CLS: ${escapeHtml(rt.cls ?? 0)} · Timers/s: ${escapeHtml(rt.timersPerSec ?? 0)}</span></div>
        <div class="diag-item"><span class="diag-url">Top tags: ${escapeHtml(tagsLine)}</span></div>
      </div>
    `;

    updateBaselineUI();
  }

  function queryActiveYouTubeTab(onTab) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id || !tab.url || !tab.url.includes('youtube.com')) {
        diagContent.innerHTML =
          '<div class="empty-state"><p class="empty-desc">Open a YouTube tab to run the performance benchmark.</p></div>';
        return;
      }
      onTab(tab.id);
    });
  }

  analyzeBtn.addEventListener('click', () => {
    diagContent.innerHTML = '<div class="empty-state"><p class="empty-desc">Scanning active YouTube tab…</p></div>';
    queryActiveYouTubeTab((tabId) => {
      chrome.tabs.sendMessage(tabId, { type: 'YT_TURBO_ANALYZE' }, (res) => {
        if (chrome.runtime.lastError || !res || !res.ok) {
          diagContent.innerHTML =
            '<div class="empty-state"><p class="empty-desc">Could not connect to tab. Refresh the YouTube page and try again.</p></div>';
          return;
        }
        renderQuickReport(res.report);
      });
    });
  });

  deepAnalyzeBtn.addEventListener('click', () => {
    deepAnalyzeBtn.disabled = true;
    diagContent.innerHTML =
      '<div class="empty-state"><p class="empty-desc">Sampling 3-second deep profile (FPS, DOM, GPU, images, video)…</p></div>';

    queryActiveYouTubeTab((tabId) => {
      chrome.tabs.sendMessage(tabId, { type: 'YT_TURBO_DEEP_ANALYZE' }, (res) => {
        deepAnalyzeBtn.disabled = false;
        if (chrome.runtime.lastError || !res || !res.ok) {
          diagContent.innerHTML =
            '<div class="empty-state"><p class="empty-desc">Could not connect to tab. Refresh the YouTube page and try again.</p></div>';
          return;
        }
        renderDeepReport(res.report);
      });
    });
  });

  saveBaselineBtn.addEventListener('click', () => {
    if (!lastEntry) return;
    const baseline = { ...lastEntry, savedAt: Date.now() };
    chrome.storage.local.set({ ytTurboBaseline: baseline }, () => {
      savedBaseline = baseline;
      updateBaselineUI();
      const prev = saveBaselineBtn.textContent;
      saveBaselineBtn.textContent = 'Saved!';
      setTimeout(() => {
        saveBaselineBtn.textContent = prev;
      }, 1200);
    });
  });

  clearBaselineBtn.addEventListener('click', () => {
    chrome.storage.local.remove('ytTurboBaseline', () => {
      savedBaseline = null;
      updateBaselineUI();
    });
  });

  copyReportBtn.addEventListener('click', () => {
    if (!lastEntry) return;
    navigator.clipboard.writeText(JSON.stringify(lastEntry.report, null, 2)).then(() => {
      const prev = copyReportBtn.textContent;
      copyReportBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyReportBtn.textContent = prev;
      }, 1200);
    });
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.ytTurboStats) {
      updateStatsUI(changes.ytTurboStats.newValue);
    }
  });

  loadSettings();
  loadStats();
})();
