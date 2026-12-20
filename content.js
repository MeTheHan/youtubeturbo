(() => {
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

  const CLASS_MAP = {
    enabled: 'yt-turbo-enabled',
    disableAmbientMode: 'yt-turbo-no-ambient',
    disableHoverPreviews: 'yt-turbo-no-previews',
    disableAnimations: 'yt-turbo-no-animations',
    disableBlurAndShadows: 'yt-turbo-no-blur',
    optimizeRendering: 'yt-turbo-content-vis',
    useSystemFont: 'yt-turbo-system-font',
    turboLogo: 'yt-turbo-logo',
    cleanPlayerOverlays: 'yt-turbo-clean-player'
  };

  let currentSettings = { ...DEFAULT_SETTINGS };

  // Batched stats bridge to background.js
  let statBuffer = { blockedRequests: 0, savedBytes: 0, optimizedImages: 0 };
  let statTimer = null;

  function queueStats(blockedRequests, savedBytes, optimizedImages) {
    statBuffer.blockedRequests += blockedRequests;
    statBuffer.savedBytes += savedBytes;
    statBuffer.optimizedImages += optimizedImages;

    if (!statTimer) {
      statTimer = setTimeout(() => {
        statTimer = null;
        const payload = { type: 'YT_TURBO_STATS', ...statBuffer };
        statBuffer = { blockedRequests: 0, savedBytes: 0, optimizedImages: 0 };
        try {
          chrome.runtime.sendMessage(payload, () => {
            void chrome.runtime.lastError;
          });
        } catch (_) {
          // Ignore if extension context was invalidated
        }
      }, 1000);
    }
  }

  function syncPageHookConfig() {
    window.postMessage(
      {
        type: 'YT_TURBO_CONFIG',
        config: {
          enabled: Boolean(currentSettings.enabled),
          blockTelemetry: Boolean(currentSettings.blockTelemetry),
          disableAmbientMode: Boolean(currentSettings.disableAmbientMode),
          disableHoverPreviews: Boolean(currentSettings.disableHoverPreviews),
          codecMode: currentSettings.codecMode || 'auto',
          disable60fps: Boolean(currentSettings.disable60fps)
        }
      },
      '*'
    );
  }

  function applySettings(settings) {
    currentSettings = { ...DEFAULT_SETTINGS, ...settings };
    const root = document.documentElement;
    if (root) {
      for (const [key, className] of Object.entries(CLASS_MAP)) {
        root.classList.toggle(className, Boolean(currentSettings[key]));
      }
    }
    syncPageHookConfig();

    if (currentSettings.enabled && currentSettings.turboLogo) {
      mountTurboLogos();
    }

    if (
      currentSettings.enabled &&
      (currentSettings.optimizeThumbnails ||
        currentSettings.optimizeAvatars ||
        currentSettings.disableAmbientMode ||
        currentSettings.disableHoverPreviews ||
        currentSettings.autoCollapseLiveChat)
    ) {
      scheduleMediaScan();
    }
  }

  // Listen to MAIN-world page-hook.js stats
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.type !== 'YT_TURBO_PAGE_STATS') {
      return;
    }
    queueStats(event.data.blockedRequests || 0, event.data.savedBytes || 0, 0);
  });

  // 1. Preconnect hints for YouTube image CDNs
  function injectPreconnectHints() {
    if (!document.head || document.getElementById('yt-turbo-preconnect')) return;
    const origins = ['https://i.ytimg.com', 'https://yt3.ggpht.com'];
    origins.forEach((href, idx) => {
      const link = document.createElement('link');
      if (idx === 0) link.id = 'yt-turbo-preconnect';
      link.rel = 'preconnect';
      link.href = href;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    });
  }

  // 1b. Mount exact YouTube Play icon + custom ultra-condensed "Turbo" vector wordmark (Trusted-Types safe)
  function createTurboLogoNode() {
    const NS = 'http://www.w3.org/2000/svg';
    const wrap = document.createElement('span');
    wrap.className = 'yt-turbo-brand-logo';
    wrap.setAttribute('aria-hidden', 'true');

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 80 20');
    svg.setAttribute('width', '80');
    svg.setAttribute('height', '20');
    svg.setAttribute('fill', 'none');

    // Exact official YouTube red Play squircle + white triangle
    const playBg = document.createElementNS(NS, 'path');
    playBg.setAttribute(
      'd',
      'M27.9727 3.12324C27.6435 1.89323 26.6768 0.926623 25.4468 0.597366C23.2197 2.24288e-07 14.285 0 14.285 0C14.285 0 5.35042 2.24288e-07 3.12323 0.597366C1.89323 0.926623 0.926623 1.89323 0.597366 3.12324C2.24288e-07 5.35042 0 10 0 10C0 10 2.24288e-07 14.6496 0.597366 16.8768C0.926623 18.1068 1.89323 19.0734 3.12323 19.4026C5.35042 20 14.285 20 14.285 20C14.285 20 23.2197 20 25.4468 19.4026C26.6768 19.0734 27.6435 18.1068 27.9727 16.8768C28.5701 14.6496 28.5701 10 28.5701 10C28.5701 10 28.5677 5.35042 27.9727 3.12324Z'
    );
    playBg.setAttribute('fill', '#FF0033');

    const playTri = document.createElementNS(NS, 'path');
    playTri.setAttribute('d', 'M11.4253 14.2854L18.8477 10.0004L11.4253 5.71533V14.2854Z');
    playTri.setAttribute('fill', '#FFFFFF');

    // Hand-tuned ultra-condensed geometric "Turbo" wordmark matching YouTube/Premium proportions
    const wordGroup = document.createElementNS(NS, 'g');
    wordGroup.setAttribute('fill', 'currentColor');

    // T
    const letterT = document.createElementNS(NS, 'path');
    letterT.setAttribute('d', 'M32.1 1.7H41.9V4.05H38.4V18.3H35.6V4.05H32.1V1.7Z');

    // u
    const letterU = document.createElementNS(NS, 'path');
    letterU.setAttribute(
      'd',
      'M43.0 5.9H45.65V14.4C45.65 15.75 46.1 16.35 46.95 16.35C47.7 16.35 48.25 15.85 48.65 15.05V5.9H51.3V18.3H48.85L48.7 16.85C48.0 17.95 47.0 18.55 45.85 18.55C44.05 18.55 43.0 17.35 43.0 14.85V5.9Z'
    );

    // r
    const letterR = document.createElementNS(NS, 'path');
    letterR.setAttribute(
      'd',
      'M53.3 5.9H55.75L55.9 7.8C56.45 6.45 57.35 5.65 58.65 5.65C58.95 5.65 59.2 5.7 59.45 5.8V8.4C59.1 8.3 58.75 8.25 58.35 8.25C57.15 8.25 56.35 8.95 55.95 10.15V18.3H53.3V5.9Z'
    );

    // b (with evenodd counter)
    const letterB = document.createElementNS(NS, 'path');
    letterB.setAttribute('fill-rule', 'evenodd');
    letterB.setAttribute('clip-rule', 'evenodd');
    letterB.setAttribute(
      'd',
      'M60.65 1.3H63.3V7.15C63.9 6.15 64.85 5.65 65.9 5.65C67.8 5.65 68.9 7.15 68.9 10.55V13.65C68.9 17.05 67.75 18.55 65.85 18.55C64.75 18.55 63.85 18.0 63.2 17.0L63.05 18.3H60.65V1.3ZM64.8 7.85C64.0 7.85 63.55 8.35 63.3 9.1V15.1C63.55 15.85 64.0 16.35 64.8 16.35C65.75 16.35 66.2 15.55 66.2 13.7V10.5C66.2 8.65 65.75 7.85 64.8 7.85Z'
    );

    // o (with evenodd counter)
    const letterO = document.createElementNS(NS, 'path');
    letterO.setAttribute('fill-rule', 'evenodd');
    letterO.setAttribute('clip-rule', 'evenodd');
    letterO.setAttribute(
      'd',
      'M74.4 5.65C77.05 5.65 78.6 7.35 78.6 10.8V13.4C78.6 16.85 77.05 18.55 74.4 18.55C71.75 18.55 70.2 16.85 70.2 13.4V10.8C70.2 7.35 71.75 5.65 74.4 5.65ZM74.4 7.8C73.35 7.8 72.9 8.65 72.9 10.75V13.45C72.9 15.55 73.35 16.4 74.4 16.4C75.45 16.4 75.9 15.55 75.9 13.45V10.75C75.9 8.65 75.45 7.8 74.4 7.8Z'
    );

    wordGroup.appendChild(letterT);
    wordGroup.appendChild(letterU);
    wordGroup.appendChild(letterR);
    wordGroup.appendChild(letterB);
    wordGroup.appendChild(letterO);

    svg.appendChild(playBg);
    svg.appendChild(playTri);
    svg.appendChild(wordGroup);
    wrap.appendChild(svg);
    return wrap;
  }

  function mountTurboLogos() {
    const logoIcons = document.querySelectorAll('ytd-topbar-logo-renderer #logo-icon');
    for (let i = 0; i < logoIcons.length; i++) {
      const container = logoIcons[i];
      if (!container.querySelector('.yt-turbo-brand-logo')) {
        container.appendChild(createTurboLogoNode());
      }
    }
  }

  // 2. Stop hidden inline hover-preview & unsolicited channel trailer video playback
  let lastTrailerInteractTime = 0;
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target && e.target.closest && e.target.closest('ytd-channel-video-player-renderer')) {
        lastTrailerInteractTime = Date.now();
      }
    },
    true
  );

  function blockUnwantedVideoPlayback(event) {
    if (!currentSettings.enabled) return;

    const target = event.target;
    if (!(target instanceof HTMLVideoElement)) return;

    // 2a. Hidden hover previews
    if (currentSettings.disableHoverPreviews) {
      const isPreviewVideo =
        target.closest('ytd-video-preview') ||
        target.closest('#video-preview') ||
        target.closest('#inline-preview-player');

      if (
        isPreviewVideo &&
        !target.closest('#movie_player') &&
        !target.closest('#shorts-player') &&
        !target.closest('ytd-shorts')
      ) {
        try {
          target.pause();
          target.muted = true;
          target.removeAttribute('src');
          target.load();
          queueStats(1, 280000, 0);
        } catch (_) {
          // Ignore media reset errors
        }
        return;
      }
    }

    // 2b. Unsolicited channel homepage trailer autoplay (allows manual user click)
    if (currentSettings.stopChannelTrailers && target.closest('ytd-channel-video-player-renderer')) {
      const userClickedTrailer = Date.now() - lastTrailerInteractTime < 2000;
      if (!userClickedTrailer) {
        try {
          target.pause();
          queueStats(1, 520000, 0);
        } catch (_) {
          // Ignore pause errors
        }
      }
    }
  }

  document.addEventListener('play', blockUnwantedVideoPlayback, true);
  document.addEventListener('playing', blockUnwantedVideoPlayback, true);

  // 2c. Auto-collapse Live Chat iframe once per video (saves ~150-300 MB RAM; respects manual reopen)
  let collapsedChatUrl = '';

  function maybeCollapseLiveChat() {
    if (!currentSettings.enabled || !currentSettings.autoCollapseLiveChat) return;
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;

    const currentUrl = location.pathname + location.search;
    if (collapsedChatUrl === currentUrl) return;

    const chatFrame = document.querySelector('ytd-live-chat-frame');
    if (!chatFrame || chatFrame.hasAttribute('collapsed')) return;

    const hideBtn = chatFrame.querySelector(
      '#show-hide-button button, ytd-toggle-button-renderer button, button[aria-label]'
    );
    if (hideBtn && chatFrame.querySelector('iframe#chatframe')) {
      collapsedChatUrl = currentUrl;
      try {
        hideBtn.click();
        queueStats(1, 180000, 0);
      } catch (_) {
        // Ignore click errors
      }
    }
  }

  // 3. Thumbnail & Avatar KB / Decoding Optimizer
  const OVERSIZED_THUMB_REGEX = /^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/([a-zA-Z0-9_-]{11})\/(?:hq720|maxresdefault|sddefault)\.(?:jpg|webp)/;
  const OVERSIZED_AVATAR_REGEX = /^(https:\/\/yt3\.(?:ggpht|googleusercontent)\.com\/.*)=s(?:68|88|160|176|240)-/;
  let scanScheduled = false;

  function optimizeMediaInDom() {
    scanScheduled = false;
    if (!currentSettings.enabled) return;

    let optimizedCount = 0;
    let estimatedSavedBytes = 0;

    // 3a. Thumbnails
    if (currentSettings.optimizeThumbnails) {
      const images = document.querySelectorAll(
        'ytd-thumbnail img:not([data-yt-turbo-opt]), yt-thumbnail-view-model img:not([data-yt-turbo-opt])'
      );

      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        img.setAttribute('data-yt-turbo-opt', '1');

        if (img.loading !== 'lazy') img.loading = 'lazy';
        if (img.decoding !== 'async') img.decoding = 'async';
        optimizedCount += 1;

        const isCompactContainer =
          img.closest('ytd-compact-video-renderer') ||
          img.closest('ytd-playlist-panel-video-renderer') ||
          img.closest('#secondary');

        if (isCompactContainer && img.src) {
          const match = img.src.match(OVERSIZED_THUMB_REGEX);
          if (match) {
            const originalSrc = img.src;
            const lighterSrc = `https://i.ytimg.com/vi/${match[1]}/mqdefault.jpg`;
            img.addEventListener(
              'error',
              () => {
                if (img.src !== originalSrc) img.src = originalSrc;
              },
              { once: true }
            );
            img.src = lighterSrc;
            estimatedSavedBytes += 46000;
          }
        }
      }
    }

    // 3b. Channel & Sidebar Avatars (feed, comments, guide sidebar — preserves large channel header avatars)
    if (currentSettings.optimizeAvatars) {
      const avatars = document.querySelectorAll(
        '#avatar img:not([data-yt-turbo-av]), yt-avatar-shape img:not([data-yt-turbo-av]), ytd-comment-view-model img:not([data-yt-turbo-av]), yt-img-shadow img:not([data-yt-turbo-av]), ytd-guide-entry-renderer img:not([data-yt-turbo-av])'
      );

      for (let i = 0; i < avatars.length; i++) {
        const img = avatars[i];
        img.setAttribute('data-yt-turbo-av', '1');

        if (img.loading !== 'lazy') img.loading = 'lazy';
        if (img.decoding !== 'async') img.decoding = 'async';

        const isLargeHeaderAvatar =
          img.closest('yt-page-header-renderer') ||
          img.closest('ytd-c4-tabbed-header-renderer') ||
          img.closest('#channel-header');

        if (!isLargeHeaderAvatar && img.src && OVERSIZED_AVATAR_REGEX.test(img.src)) {
          const originalSrc = img.src;
          const targetSize = img.closest('ytd-guide-entry-renderer') ? '32' : '48';
          const lighterSrc = originalSrc.replace(OVERSIZED_AVATAR_REGEX, `$1=s${targetSize}-`);
          if (lighterSrc !== originalSrc) {
            img.addEventListener(
              'error',
              () => {
                if (img.src !== originalSrc) img.src = originalSrc;
              },
              { once: true }
            );
            img.src = lighterSrc;
            optimizedCount += 1;
            estimatedSavedBytes += 5500;
          }
        }
      }
    }

    // 3c. Release hidden Ambient Mode <canvas> GPU memory (kills 60fps drawImage canvases)
    if (currentSettings.disableAmbientMode) {
      const ambientCanvases = document.querySelectorAll(
        '#cinematics canvas, #cinematics-container canvas, .ytp-ambient-light canvas'
      );
      for (let i = 0; i < ambientCanvases.length; i++) {
        const c = ambientCanvases[i];
        c.width = 0;
        c.height = 0;
        c.remove();
      }
    }

    // 3d. Prevent inline preview player from staying mounted on Home/Feed
    if (currentSettings.disableHoverPreviews) {
      const previewPlayer = document.getElementById('inline-preview-player');
      if (previewPlayer) {
        const previewVideos = previewPlayer.querySelectorAll('video');
        for (let i = 0; i < previewVideos.length; i++) {
          try {
            previewVideos[i].pause();
            previewVideos[i].removeAttribute('src');
            previewVideos[i].load();
          } catch (_) {
            // Ignore media reset errors
          }
        }
      }
    }

    // 3e. Ensure custom Turbo topbar logo is mounted if enabled
    if (currentSettings.turboLogo) {
      mountTurboLogos();
    }

    // 3f. Auto-collapse Live Chat iframe once per video if enabled
    if (currentSettings.autoCollapseLiveChat) {
      maybeCollapseLiveChat();
    }

    if (optimizedCount > 0) {
      queueStats(0, estimatedSavedBytes, optimizedCount);
    }
  }

  function scheduleMediaScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(optimizeMediaInDom, { timeout: 400 });
    } else {
      setTimeout(optimizeMediaInDom, 150);
    }
  }

  function startDomEnhancements() {
    injectPreconnectHints();
    if (currentSettings.enabled && currentSettings.turboLogo) {
      mountTurboLogos();
    }
    scheduleMediaScan();

    const observer = new MutationObserver(() => {
      if (
        currentSettings.enabled &&
        (currentSettings.optimizeThumbnails ||
          currentSettings.optimizeAvatars ||
          currentSettings.disableAmbientMode ||
          currentSettings.disableHoverPreviews ||
          currentSettings.autoCollapseLiveChat)
      ) {
        scheduleMediaScan();
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDomEnhancements, { once: true });
  } else {
    startDomEnhancements();
  }

  // 4. Lightweight Long-Task tracker & On-Demand Page Diagnostics
  let longTaskCount = 0;
  let longTaskTotalMs = 0;

  try {
    if (typeof PerformanceObserver === 'function') {
      const ltObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        for (let i = 0; i < entries.length; i++) {
          longTaskCount += 1;
          longTaskTotalMs += entries[i].duration;
        }
      });
      ltObserver.observe({ type: 'longtask', buffered: true });
    }
  } catch (_) {
    // Ignore if longtask entryType is unsupported
  }

  function classifyResource(entry) {
    const url = entry.name || '';
    const type = entry.initiatorType || '';
    if (type === 'script' || url.includes('.js')) return 'JS';
    if (url.includes('fonts.gstatic.com') || url.includes('.woff') || type === 'font') return 'Font';
    if (url.includes('googlevideo.com')) return 'Video';
    if (url.includes('ytimg.com') || url.includes('ggpht.com') || type === 'img') return 'Image';
    if (url.includes('/youtubei/') || type === 'fetch' || type === 'xmlhttprequest') return 'API/JSON';
    if (type === 'css' || url.includes('.css')) return 'CSS';
    return 'Other';
  }

  function shortenUrl(rawUrl) {
    try {
      const u = new URL(rawUrl);
      const path = u.pathname.length > 36 ? `${u.pathname.slice(0, 36)}…` : u.pathname;
      return `${u.hostname}${path}`;
    } catch (_) {
      return String(rawUrl).slice(0, 48);
    }
  }

  function collectPageDiagnostics() {
    const domNodes = document.getElementsByTagName('*').length;
    const videoCards = document.querySelectorAll(
      'ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-video-renderer'
    ).length;
    const comments = document.querySelectorAll('ytd-comment-thread-renderer').length;
    const canvases = document.querySelectorAll('canvas').length;
    const iframes = document.querySelectorAll('iframe').length;

    const heapUsedMB =
      performance && performance.memory
        ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
        : null;

    const nav = performance.getEntriesByType('navigation')[0];
    const domReadyMs = nav ? Math.round(nav.domContentLoadedEventEnd) : null;

    const resources = performance.getEntriesByType('resource') || [];
    const byCategory = {};
    let totalTransferBytes = 0;

    const sizedResources = [];
    for (let i = 0; i < resources.length; i++) {
      const r = resources[i];
      const bytes = r.transferSize || r.encodedBodySize || 0;
      totalTransferBytes += bytes;
      const cat = classifyResource(r);
      if (!byCategory[cat]) byCategory[cat] = { count: 0, bytes: 0 };
      byCategory[cat].count += 1;
      byCategory[cat].bytes += bytes;

      if (cat !== 'Video' && bytes > 0) {
        sizedResources.push({
          url: shortenUrl(r.name),
          cat,
          kb: Number((bytes / 1024).toFixed(1)),
          ms: Math.round(r.duration || 0)
        });
      }
    }

    sizedResources.sort((a, b) => b.kb - a.kb);

    return {
      path: location.pathname,
      turboEnabled: Boolean(currentSettings.enabled),
      codecMode: currentSettings.codecMode || 'auto',
      domNodes,
      videoCards,
      comments,
      canvases,
      iframes,
      heapUsedMB,
      domReadyMs,
      longTaskCount,
      longTaskTotalMs: Math.round(longTaskTotalMs),
      resourceCount: resources.length,
      totalTransferKB: Math.round(totalTransferBytes / 1024),
      byCategory,
      topHeavy: sizedResources.slice(0, 5)
    };
  }

  // 4b. Safe Long-Session Memory Trimmer (only prunes hidden SPA excess or far-below-viewport nodes)
  function runMemoryTrimSweep() {
    if (!currentSettings.enabled || !currentSettings.trimLongSessionMemory) return;

    // 1. Prune excess cards inside hidden Home/Browse SPA containers (zero visual impact)
    const hiddenBrowses = document.querySelectorAll('ytd-browse[hidden], ytd-search[hidden]');
    for (let h = 0; h < hiddenBrowses.length; h++) {
      const cards = hiddenBrowses[h].querySelectorAll('ytd-rich-item-renderer, ytd-video-renderer');
      if (cards.length > 36) {
        for (let i = 30; i < cards.length; i++) {
          cards[i].remove();
        }
      }
    }

    // 2. When near the top of /watch, prune far-below-viewport excess comments (>80)
    const farBelowY = window.innerHeight * 2.2;
    if (location.pathname.startsWith('/watch') && window.scrollY < 500) {
      const comments = document.querySelectorAll('ytd-comment-thread-renderer');
      if (comments.length > 80) {
        for (let i = comments.length - 1; i >= 50; i--) {
          const rect = comments[i].getBoundingClientRect();
          if (rect.top > farBelowY) {
            comments[i].remove();
          }
        }
      }
    }

    // 3. When near the top of Home/Feed, prune far-below-viewport excess cards (>64)
    if ((location.pathname === '/' || location.pathname.startsWith('/feed/')) && window.scrollY < 600) {
      const activeCards = document.querySelectorAll('ytd-browse:not([hidden]) ytd-rich-item-renderer');
      if (activeCards.length > 64) {
        for (let i = activeCards.length - 1; i >= 48; i--) {
          const rect = activeCards[i].getBoundingClientRect();
          if (rect.top > farBelowY) {
            activeCards[i].remove();
          }
        }
      }
    }
  }

  function scheduleMemoryTrim() {
    if (!currentSettings.enabled || !currentSettings.trimLongSessionMemory) return;
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(runMemoryTrimSweep, { timeout: 2000 });
    } else {
      setTimeout(runMemoryTrimSweep, 500);
    }
  }

  setInterval(scheduleMemoryTrim, 15000);
  window.addEventListener('yt-navigate-finish', () => {
    setTimeout(scheduleMemoryTrim, 2000);
  });

  // 5. Deep Profiler (3-second runtime + DOM autopsy + GPU layer + image RAM + video quality)
  function collectDeepStaticAudit() {
    const allEls = document.getElementsByTagName('*');
    const totalNodes = allEls.length;

    // Tag distribution
    const tagCounts = Object.create(null);
    for (let i = 0; i < totalNodes; i++) {
      const t = allEls[i].tagName.toLowerCase();
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    }
    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));

    // Dead/hidden SPA subtrees
    const hiddenRoots = document.querySelectorAll('ytd-browse[hidden], ytd-search[hidden], ytd-watch-flexy[hidden], [hidden]');
    let hiddenDeadNodes = 0;
    const countedHidden = new Set();
    for (let i = 0; i < hiddenRoots.length; i++) {
      const el = hiddenRoots[i];
      if (el.parentElement && el.parentElement.closest('[hidden]')) continue;
      if (countedHidden.has(el)) continue;
      countedHidden.add(el);
      hiddenDeadNodes += 1 + el.getElementsByTagName('*').length;
    }

    // Major YouTube region node counts
    const regionSelectors = {
      masthead: 'ytd-masthead',
      guideSidebar: 'ytd-guide-renderer',
      homeBrowse: 'ytd-browse',
      watchFlexy: 'ytd-watch-flexy',
      relatedSidebar: '#related',
      comments: '#comments',
      player: '#movie_player'
    };
    const regions = {};
    for (const [name, sel] of Object.entries(regionSelectors)) {
      const el = document.querySelector(sel);
      if (el) {
        regions[name] = {
          nodes: el.getElementsByTagName('*').length,
          hidden: Boolean(el.hidden || el.hasAttribute('hidden'))
        };
      }
    }

    // GPU & compositor audit (sampled across visible elements)
    let willChangeCount = 0;
    let filterCount = 0;
    let backdropFilterCount = 0;
    let boxShadowCount = 0;
    let fixedStickyCount = 0;
    const step = Math.max(1, Math.floor(totalNodes / 1200));

    for (let i = 0; i < totalNodes; i += step) {
      const el = allEls[i];
      if (!el.offsetParent && el.tagName !== 'BODY') continue;
      const cs = getComputedStyle(el);
      if (cs.willChange && cs.willChange !== 'auto') willChangeCount += 1;
      if (cs.filter && cs.filter !== 'none') filterCount += 1;
      if (cs.backdropFilter && cs.backdropFilter !== 'none') backdropFilterCount += 1;
      if (cs.boxShadow && cs.boxShadow !== 'none') boxShadowCount += 1;
      if (cs.position === 'fixed' || cs.position === 'sticky') fixedStickyCount += 1;
    }

    let runningAnimations = 0;
    try {
      if (typeof document.getAnimations === 'function') {
        runningAnimations = document.getAnimations().filter((a) => a.playState === 'running').length;
      }
    } catch (_) {
      // Ignore
    }

    // Oversized images in RAM (naturalWidth > renderedWidth * 2)
    const imgs = document.querySelectorAll('img');
    let totalImgs = imgs.length;
    let loadedImgs = 0;
    let oversizedImgs = 0;
    const worstImgs = [];

    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (!img.complete || !img.naturalWidth) continue;
      loadedImgs += 1;
      const rect = img.getBoundingClientRect();
      if (rect.width >= 16 && img.naturalWidth > rect.width * 2) {
        oversizedImgs += 1;
        const ratio = Number((img.naturalWidth / rect.width).toFixed(1));
        worstImgs.push({
          url: shortenUrl(img.currentSrc || img.src),
          natural: `${img.naturalWidth}x${img.naturalHeight}`,
          rendered: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
          ratio
        });
      }
    }
    worstImgs.sort((a, b) => b.ratio - a.ratio);

    // Video playback quality
    let videoHealth = null;
    const mainVideo = document.querySelector('#movie_player video');
    if (mainVideo) {
      const q =
        typeof mainVideo.getVideoPlaybackQuality === 'function'
          ? mainVideo.getVideoPlaybackQuality()
          : null;
      let bufferedAheadSec = 0;
      try {
        for (let i = 0; i < mainVideo.buffered.length; i++) {
          if (
            mainVideo.buffered.start(i) <= mainVideo.currentTime &&
            mainVideo.buffered.end(i) >= mainVideo.currentTime
          ) {
            bufferedAheadSec = Number((mainVideo.buffered.end(i) - mainVideo.currentTime).toFixed(1));
            break;
          }
        }
      } catch (_) {
        // Ignore
      }
      const totalFrames = q ? q.totalVideoFrames : 0;
      const droppedFrames = q ? q.droppedVideoFrames : 0;
      videoHealth = {
        res: `${mainVideo.videoWidth}x${mainVideo.videoHeight}`,
        paused: mainVideo.paused,
        bufferedAheadSec,
        totalFrames,
        droppedFrames,
        dropPct: totalFrames > 0 ? Number(((droppedFrames / totalFrames) * 100).toFixed(2)) : 0
      };
    }

    const heapUsedMB =
      performance && performance.memory
        ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
        : null;

    return {
      path: location.pathname,
      heapUsedMB,
      dom: {
        totalNodes,
        hiddenDeadNodes,
        hiddenDeadPct: totalNodes > 0 ? Math.round((hiddenDeadNodes / totalNodes) * 100) : 0,
        regions,
        topTags
      },
      gpuAndCss: {
        sampledStep: step,
        willChangeCount,
        filterCount,
        backdropFilterCount,
        boxShadowCount,
        fixedStickyCount,
        runningAnimations
      },
      images: {
        totalImgs,
        loadedImgs,
        oversizedImgs,
        worstOversized: worstImgs.slice(0, 4)
      },
      videoHealth
    };
  }

  function runDeepProfile(durationMs, callback) {
    const requestId = `dp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let mutationCount = 0;

    const mutObs = new MutationObserver((records) => {
      mutationCount += records.length;
    });
    if (document.body) {
      mutObs.observe(document.body, { childList: true, subtree: true, attributes: true });
    }

    let finished = false;
    function finish(runtimeData) {
      if (finished) return;
      finished = true;
      mutObs.disconnect();
      window.removeEventListener('message', onMsg);

      const staticAudit = collectDeepStaticAudit();
      const sec = (runtimeData && runtimeData.sampleSec) || durationMs / 1000;
      callback({
        ...staticAudit,
        runtime: {
          ...(runtimeData || {}),
          mutationsPerSec: Math.round(mutationCount / Math.max(0.1, sec))
        }
      });
    }

    function onMsg(event) {
      if (
        event.source !== window ||
        !event.data ||
        event.data.type !== 'YT_TURBO_DEEP_RUNTIME_RESULT' ||
        event.data.requestId !== requestId
      ) {
        return;
      }
      finish(event.data.runtime);
    }

    window.addEventListener('message', onMsg);
    window.postMessage({ type: 'YT_TURBO_DEEP_RUNTIME_START', requestId, durationMs }, '*');

    // Safety timeout in case MAIN world hook does not respond
    setTimeout(() => finish(null), durationMs + 1200);
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg) return;
      if (msg.type === 'YT_TURBO_ANALYZE') {
        sendResponse({ ok: true, report: collectPageDiagnostics() });
      } else if (msg.type === 'YT_TURBO_DEEP_ANALYZE') {
        runDeepProfile(3000, (deepReport) => {
          sendResponse({ ok: true, report: deepReport });
        });
        return true; // Keep message channel open for async 3s sample
      }
    });
  }

  // Load saved settings immediately at document_start
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      if (chrome.runtime && chrome.runtime.lastError) {
        applySettings(DEFAULT_SETTINGS);
        return;
      }
      applySettings(stored);
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'sync') return;
      const updated = { ...currentSettings };
      for (const key of Object.keys(DEFAULT_SETTINGS)) {
        if (changes[key]) {
          updated[key] = changes[key].newValue;
        }
      }
      applySettings(updated);
    });
  } else {
    applySettings(DEFAULT_SETTINGS);
  }
})();
