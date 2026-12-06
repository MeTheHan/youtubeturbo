'use strict';

const DEFAULT_SETTINGS = {
  enabled: true,
  disableAmbientMode: true,
  disableHoverPreviews: true,
  disableAnimations: true,
  disableBlurAndShadows: true,
  optimizeRendering: true,
  trimLongSessionMemory: true,
  blockTelemetry: true,
  optimizeThumbnails: true,
  optimizeAvatars: true,
  useSystemFont: false,
  codecMode: 'auto',
  disable60fps: false
};

const DEFAULT_STATS = {
  blockedRequests: 0,
  savedBytes: 0,
  optimizedImages: 0
};

function syncRulesets(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  const enableRulesetIds = [];
  const disableRulesetIds = [];

  if (merged.enabled && merged.blockTelemetry) {
    enableRulesetIds.push('telemetry_rules');
  } else {
    disableRulesetIds.push('telemetry_rules');
  }

  if (merged.enabled && merged.disableHoverPreviews) {
    enableRulesetIds.push('preview_media_rules');
  } else {
    disableRulesetIds.push('preview_media_rules');
  }

  if (merged.enabled && merged.useSystemFont) {
    enableRulesetIds.push('font_rules');
  } else {
    disableRulesetIds.push('font_rules');
  }

  chrome.declarativeNetRequest.updateEnabledRulesets(
    { enableRulesetIds, disableRulesetIds },
    () => {
      // Ignore transient errors during startup
      void chrome.runtime.lastError;
    }
  );
}

function initRulesets() {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    syncRulesets(stored || DEFAULT_SETTINGS);
  });
}

chrome.runtime.onInstalled.addListener(() => {
  initRulesets();
});

chrome.runtime.onStartup.addListener(() => {
  initRulesets();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'sync') return;
  if (
    changes.enabled ||
    changes.blockTelemetry ||
    changes.disableHoverPreviews ||
    changes.useSystemFont
  ) {
    initRulesets();
  }
});

// Accumulate batched stats from content scripts in storage.local
let pendingDelta = { blockedRequests: 0, savedBytes: 0, optimizedImages: 0 };
let flushTimer = null;

function flushStats() {
  flushTimer = null;
  const delta = { ...pendingDelta };
  pendingDelta = { blockedRequests: 0, savedBytes: 0, optimizedImages: 0 };

  if (!delta.blockedRequests && !delta.savedBytes && !delta.optimizedImages) return;

  chrome.storage.local.get({ ytTurboStats: DEFAULT_STATS }, (data) => {
    const current = { ...DEFAULT_STATS, ...(data.ytTurboStats || {}) };
    const updated = {
      blockedRequests: current.blockedRequests + delta.blockedRequests,
      savedBytes: current.savedBytes + delta.savedBytes,
      optimizedImages: current.optimizedImages + delta.optimizedImages
    };
    chrome.storage.local.set({ ytTurboStats: updated });
  });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'YT_TURBO_STATS') {
    pendingDelta.blockedRequests += Number(msg.blockedRequests) || 0;
    pendingDelta.savedBytes += Number(msg.savedBytes) || 0;
    pendingDelta.optimizedImages += Number(msg.optimizedImages) || 0;

    if (!flushTimer) {
      flushTimer = setTimeout(flushStats, 800);
    }
  } else if (msg.type === 'YT_TURBO_RESET_STATS') {
    pendingDelta = { blockedRequests: 0, savedBytes: 0, optimizedImages: 0 };
    chrome.storage.local.set({ ytTurboStats: { ...DEFAULT_STATS } });
  }
});
