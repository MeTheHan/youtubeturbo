'use strict';

const DEFAULT_SETTINGS = {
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
};

const DEFAULT_STATS = {
  blockedRequests: 0,
  savedBytes: 0,
  optimizedImages: 0
};

function formatBadgeCount(n) {
  const num = Number(n) || 0;
  if (num <= 0) return '';
  if (num < 1000) return String(num);
  if (num < 10000) return `${(num / 1000).toFixed(1)}k`;
  return `${Math.round(num / 1000)}k`;
}

function updateActionBadge(enabled, blockedCount) {
  try {
    if (!enabled) {
      chrome.action.setBadgeText({ text: 'OFF' });
      chrome.action.setBadgeBackgroundColor({ color: '#4b5563' });
      if (chrome.action.setBadgeTextColor) {
        chrome.action.setBadgeTextColor({ color: '#ffffff' });
      }
      return;
    }

    chrome.action.setBadgeText({ text: formatBadgeCount(blockedCount) });
    chrome.action.setBadgeBackgroundColor({ color: '#ff2a2a' });
    if (chrome.action.setBadgeTextColor) {
      chrome.action.setBadgeTextColor({ color: '#ffffff' });
    }
  } catch (_) {
    // Ignore transient badge errors
  }
}

function refreshBadgeFromStorage() {
  chrome.storage.sync.get({ enabled: true }, (syncData) => {
    const enabled = syncData ? Boolean(syncData.enabled) : true;
    chrome.storage.local.get({ ytTurboStats: DEFAULT_STATS }, (localData) => {
      const stats = (localData && localData.ytTurboStats) || DEFAULT_STATS;
      updateActionBadge(enabled, stats.blockedRequests);
    });
  });
}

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

  if (merged.enabled && merged.blockStoryboards) {
    enableRulesetIds.push('storyboard_rules');
  } else {
    disableRulesetIds.push('storyboard_rules');
  }

  chrome.declarativeNetRequest.updateEnabledRulesets(
    { enableRulesetIds, disableRulesetIds },
    () => {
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
  refreshBadgeFromStorage();
});

chrome.runtime.onStartup.addListener(() => {
  initRulesets();
  refreshBadgeFromStorage();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync') {
    if (
      changes.enabled ||
      changes.blockTelemetry ||
      changes.disableHoverPreviews ||
      changes.useSystemFont ||
      changes.blockStoryboards
    ) {
      initRulesets();
    }
    if (changes.enabled) {
      refreshBadgeFromStorage();
    }
  } else if (areaName === 'local' && changes.ytTurboStats) {
    refreshBadgeFromStorage();
  }
});

// Global keyboard shortcut (Alt+Shift+T): instantly toggle YouTube Turbo ON / OFF
if (chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command !== 'toggle-turbo') return;
    chrome.storage.sync.get({ enabled: true }, (stored) => {
      const next = !(stored && stored.enabled);
      chrome.storage.sync.set({ enabled: next });
    });
  });
}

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
