(() => {
  'use strict';

  const TELEMETRY_PATTERNS = [
    '/youtubei/v1/log_event',
    '/api/stats/qoe',
    '/api/stats/atr',
    '/api/stats/delayplay',
    '/ptracking',
    '/csi_204',
    '/error_204',
    '/generate_204',
    'play.google.com/log'
  ];

  let config = {
    enabled: true,
    blockTelemetry: true,
    disableAmbientMode: true,
    disableHoverPreviews: true,
    codecMode: 'auto', // 'auto' | 'no-av1' | 'h264'
    disable60fps: false
  };

  // Read cached config synchronously for immediate document_start behavior
  try {
    const cached = sessionStorage.getItem('yt_turbo_cfg');
    if (cached) {
      config = { ...config, ...JSON.parse(cached) };
    }
  } catch (_) {
    // Ignore storage access issues
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.type !== 'YT_TURBO_CONFIG') {
      return;
    }
    config = { ...config, ...event.data.config };
    try {
      sessionStorage.setItem('yt_turbo_cfg', JSON.stringify(config));
    } catch (_) {
      // Ignore quota/storage errors
    }
  });

  // Batched stat reporting to content.js
  let queuedRequests = 0;
  let queuedBytes = 0;
  let flushTimer = null;

  function reportBlocked(bytes) {
    queuedRequests += 1;
    queuedBytes += bytes;
    if (!flushTimer) {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        const reqs = queuedRequests;
        const b = queuedBytes;
        queuedRequests = 0;
        queuedBytes = 0;
        if (reqs > 0) {
          window.postMessage(
            { type: 'YT_TURBO_PAGE_STATS', blockedRequests: reqs, savedBytes: b },
            '*'
          );
        }
      }, 1200);
    }
  }

  function isTelemetryUrl(url) {
    if (!url || typeof url !== 'string') return false;
    for (let i = 0; i < TELEMETRY_PATTERNS.length; i++) {
      if (url.includes(TELEMETRY_PATTERNS[i])) return true;
    }
    return false;
  }

  function estimateBodyBytes(body) {
    // Base HTTP request + header overhead (~650 bytes)
    let size = 650;
    if (!body) return size;
    try {
      if (typeof body === 'string') {
        size += body.length;
      } else if (body instanceof Blob) {
        size += body.size;
      } else if (body instanceof ArrayBuffer) {
        size += body.byteLength;
      } else if (ArrayBuffer.isView(body)) {
        size += body.byteLength;
      } else if (body instanceof URLSearchParams) {
        size += body.toString().length;
      }
    } catch (_) {
      // Fallback to base size
    }
    return size;
  }

  // 1. Intercept navigator.sendBeacon
  if (navigator && typeof navigator.sendBeacon === 'function') {
    const origSendBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) {
      if (config.enabled && config.blockTelemetry && isTelemetryUrl(String(url))) {
        reportBlocked(estimateBodyBytes(data));
        return true;
      }
      return origSendBeacon(url, data);
    };
  }

  let lastUserActionTime = 0;
  const markUserAction = () => {
    lastUserActionTime = Date.now();
  };
  document.addEventListener('pointerdown', markUserAction, true);
  document.addEventListener('click', markUserAction, true);
  document.addEventListener('keydown', markUserAction, true);

  function isFeedBrowsePage() {
    const p = location.pathname;
    return p === '/' || p.startsWith('/feed/') || p.startsWith('/results');
  }

  function isHiddenPreviewApiUrl(url) {
    if (!url || typeof url !== 'string') return false;
    if (url.includes('/reel/') || url.includes('shorts')) return false;
    return url.includes('/youtubei/v1/player') || url.includes('/api/timedtext');
  }

  // 2. Intercept window.fetch for telemetry beacons & hidden hover-preview player APIs
  if (typeof window.fetch === 'function') {
    const origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        if (config.enabled) {
          const url = typeof input === 'string' ? input : (input && input.url) || '';

          // 2a. Block telemetry & ping beacons
          if (config.blockTelemetry && isTelemetryUrl(url)) {
            const body = init && init.body;
            reportBlocked(estimateBodyBytes(body));
            if (url.includes('_204')) {
              return Promise.resolve(new Response(null, { status: 204 }));
            }
            return Promise.resolve(
              new Response('{}', {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
              })
            );
          }

          // 2b. Block hidden hover-preview /player & /timedtext calls on Home/Feed/Search
          // Never block if the user clicked/navigated within the last 3s (protects Shorts & video clicks!)
          const isRecentUserClick = Date.now() - lastUserActionTime < 3000;
          const hasActiveShorts = Boolean(document.querySelector('ytd-shorts:not([hidden])'));

          if (
            config.disableHoverPreviews &&
            isFeedBrowsePage() &&
            !isRecentUserClick &&
            !hasActiveShorts &&
            isHiddenPreviewApiUrl(url) &&
            !document.querySelector('ytd-miniplayer[active]')
          ) {
            // Prevents ~10KB player JSON + ~1MB googlevideo preview stream per hover
            reportBlocked(url.includes('/player') ? 260000 : 2000);
            return Promise.resolve(
              new Response(
                url.includes('/player')
                  ? '{"playabilityStatus":{"status":"ERROR","reason":"Preview disabled"}}'
                  : '{}',
                {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' }
                }
              )
            );
          }
        }
      } catch (_) {
        // Fall through to native fetch on any unexpected error
      }
      return origFetch(input, init);
    };
  }

  // 3. Smart Video Codec & 60fps Filter (reduces CPU/GPU decoding & bandwidth)
  const AV1_REGEX = /av01/i;
  const NON_H264_REGEX = /av01|vp0?9|vp8/i;
  const FRAMERATE_REGEX = /framerate\s*=\s*(\d+(?:\.\d+)?)/i;

  function shouldBlockVideoType(mimeType, explicitFramerate) {
    if (!config.enabled) return false;

    const mime = typeof mimeType === 'string' ? mimeType : '';

    if (config.codecMode === 'no-av1' && AV1_REGEX.test(mime)) {
      return true;
    }
    if (config.codecMode === 'h264' && NON_H264_REGEX.test(mime)) {
      return true;
    }

    if (config.disable60fps) {
      if (typeof explicitFramerate === 'number' && explicitFramerate > 30) {
        return true;
      }
      const fpsMatch = mime.match(FRAMERATE_REGEX);
      if (fpsMatch && parseFloat(fpsMatch[1]) > 30) {
        return true;
      }
    }

    return false;
  }

  if (typeof window.MediaSource !== 'undefined' && typeof window.MediaSource.isTypeSupported === 'function') {
    const origIsTypeSupported = window.MediaSource.isTypeSupported.bind(window.MediaSource);
    window.MediaSource.isTypeSupported = function (mimeType) {
      if (shouldBlockVideoType(mimeType)) {
        return false;
      }
      return origIsTypeSupported(mimeType);
    };
  }

  if (typeof HTMLMediaElement !== 'undefined' && HTMLMediaElement.prototype.canPlayType) {
    const origCanPlayType = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (mimeType) {
      if (shouldBlockVideoType(mimeType)) {
        return '';
      }
      return origCanPlayType.call(this, mimeType);
    };
  }

  if (navigator && navigator.mediaCapabilities && typeof navigator.mediaCapabilities.decodingInfo === 'function') {
    const origDecodingInfo = navigator.mediaCapabilities.decodingInfo.bind(navigator.mediaCapabilities);
    navigator.mediaCapabilities.decodingInfo = function (mediaConfig) {
      try {
        if (mediaConfig && mediaConfig.video) {
          if (shouldBlockVideoType(mediaConfig.video.contentType, mediaConfig.video.framerate)) {
            return Promise.resolve({
              supported: false,
              smooth: false,
              powerEfficient: false
            });
          }
        }
      } catch (_) {
        // Fall through to native decodingInfo
      }
      return origDecodingInfo(mediaConfig);
    };
  }

  // 4. Stop hidden Ambient Mode 60fps canvas drawImage GPU/CPU blitting
  if (typeof CanvasRenderingContext2D !== 'undefined' && CanvasRenderingContext2D.prototype.drawImage) {
    const origDrawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (config.enabled && config.disableAmbientMode && this.canvas) {
        const c = this.canvas;
        if (
          c.dataset.ytTurboBlocked === '1' ||
          c.closest('#cinematics, #cinematics-container, .ytp-ambient-light')
        ) {
          c.dataset.ytTurboBlocked = '1';
          return;
        }
      }
      return origDrawImage.apply(this, args);
    };
  }

  // 5. Disable YouTube's internal cinematics experiment flag at startup when available
  function patchYtCfgFlags() {
    if (!config.enabled || !config.disableAmbientMode) return;
    try {
      const flags = window.ytcfg && window.ytcfg.data_ && window.ytcfg.data_.EXPERIMENT_FLAGS;
      if (flags && typeof flags === 'object') {
        flags.kevlar_watch_cinematics = false;
      }
    } catch (_) {
      // Ignore if ytcfg is not ready
    }
  }

  patchYtCfgFlags();
  document.addEventListener('DOMContentLoaded', patchYtCfgFlags, { once: true });

  // 6. Deep Runtime Profiler (Zero overhead until explicitly triggered for 3s)
  let clsTotal = 0;
  let worstInpMs = 0;

  try {
    if (typeof PerformanceObserver === 'function') {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) clsTotal += entry.value || 0;
        }
      }).observe({ type: 'layout-shift', buffered: true });

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > worstInpMs) worstInpMs = entry.duration;
        }
      }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
    }
  } catch (_) {
    // Ignore unsupported PerformanceObserver entry types
  }

  let samplingActive = false;
  let sampleTimers = 0;
  let sampleRafs = 0;
  let sampleFetchCount = 0;

  const origSetTimeout = window.setTimeout;
  const origSetInterval = window.setInterval;
  const origRaf = window.requestAnimationFrame;

  function runDeepRuntimeSample(requestId, durationMs) {
    if (samplingActive) return;
    samplingActive = true;
    sampleTimers = 0;
    sampleRafs = 0;
    sampleFetchCount = 0;

    // Temporarily wrap timers/rAF ONLY during the 3-second sample window
    window.setTimeout = function (...args) {
      if (samplingActive) sampleTimers += 1;
      return origSetTimeout.apply(window, args);
    };
    window.setInterval = function (...args) {
      if (samplingActive) sampleTimers += 1;
      return origSetInterval.apply(window, args);
    };
    window.requestAnimationFrame = function (...args) {
      if (samplingActive) sampleRafs += 1;
      return origRaf.apply(window, args);
    };

    const startTime = performance.now();
    let frameCount = 0;
    let droppedFrameBuckets = 0;
    let lastFrameTime = startTime;

    function measureFrame(now) {
      frameCount += 1;
      if (now - lastFrameTime > 34) droppedFrameBuckets += 1;
      lastFrameTime = now;
      if (samplingActive) {
        origRaf.call(window, measureFrame);
      }
    }
    origRaf.call(window, measureFrame);

    origSetTimeout.call(
      window,
      () => {
        samplingActive = false;
        window.setTimeout = origSetTimeout;
        window.setInterval = origSetInterval;
        window.requestAnimationFrame = origRaf;

        const elapsedSec = Math.max(0.1, (performance.now() - startTime) / 1000);
        window.postMessage(
          {
            type: 'YT_TURBO_DEEP_RUNTIME_RESULT',
            requestId,
            runtime: {
              sampleSec: Number(elapsedSec.toFixed(1)),
              fps: Math.round(frameCount / elapsedSec),
              jankFrames: droppedFrameBuckets,
              timersPerSec: Math.round(sampleTimers / elapsedSec),
              rafCallsPerSec: Math.round(sampleRafs / elapsedSec),
              cls: Number(clsTotal.toFixed(4)),
              worstInpMs: Math.round(worstInpMs)
            }
          },
          '*'
        );
      },
      durationMs || 3000
    );
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.type !== 'YT_TURBO_DEEP_RUNTIME_START') {
      return;
    }
    runDeepRuntimeSample(event.data.requestId, event.data.durationMs || 3000);
  });
})();
