<div align="center">

<img src="icons/icon128.png" alt="YouTube Turbo Logo" width="84" height="84" />

# ⚡ YouTube Turbo

**Make YouTube noticeably faster, lighter, and cleaner — without breaking a single core feature.**

A zero-dependency, open-source **Manifest V3** browser extension (~34 KB total) that eliminates YouTube's hidden CPU, GPU, network, and memory overhead.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-ff2a2a?style=flat-square&logo=googlechrome&logoColor=white)](manifest.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-3b82f6?style=flat-square)](#architecture)
[![Privacy](https://img.shields.io/badge/Tracking-Zero%20%E2%80%A2%20100%25%20Local-8b5cf6?style=flat-square)](#privacy)
[![Size](https://img.shields.io/badge/Package-~34%20KB-f59e0b?style=flat-square)](#packaging-a-release)

</div>

---

## 🎯 Why YouTube Turbo?

Modern YouTube ships megabytes of JavaScript, draws hidden 60fps Ambient Mode `<canvas>` frames even when you aren't looking, promotes ~200 static elements to GPU VRAM layers via `will-change`, downloads oversized thumbnails & avatars, and constantly fires background telemetry beacons.

**YouTube Turbo** targets those exact bottlenecks at both the **Chrome C++ network layer (`declarativeNetRequest`)** and the **browser rendering/compositor layer** — with a built-in **Before / After Benchmark** so you can verify every gain yourself.

---

## 📊 Real-World Measured Impact

Measured on live YouTube sessions using YouTube Turbo's built-in **Quick Scan** & **3-Second Deep Profiler**:

| Metric | Before | With YouTube Turbo | Impact |
| :--- | :---: | :---: | :---: |
| **Hidden Ambient Mode `<canvas>` (60fps `drawImage`)** | `2` active | **`0`** | **100% eliminated** |
| **Wasted `will-change` GPU VRAM Layers** | `~180–240` | **`0`** | **100% eliminated** |
| **Home Page Hidden Preview Video Leak** | `1,037 KB` | **`0 KB`** | **100% eliminated** |
| **Home Page JS Heap Peak** | `420.3 MB` | **`112.8 MB`** | **-73% peak RAM** |
| **Main-Thread Long Tasks (>50ms) on `/watch`** | `26` (`2,376 ms`) | **`11` (`1,295 ms`)** | **-54% freeze time** |
| **Watch Page Telemetry / Ping Noise** | Continuous | **`0`** *(keeps `watchtime`)* | **Zero telemetry leak** |
| **Video Playback Dropped Frames** | Varies | **`0%`** (`158–159 FPS`) | **Butter-smooth** |

---

## ✨ Features

### 🎛️ One-Click Quick Presets
| Preset | Best For | What It Enables |
| :--- | :--- | :--- |
| **Balanced** | Users who want YouTube's exact visual feel | Blocks telemetry, kills Ambient canvases, optimizes thumbnails/avatars & off-screen rendering |
| **Turbo** *(Default)* | Best everyday speed & quality balance | Balanced + disables UI animations, `will-change` bloat, blur/shadows, and long-session RAM bloat |
| **Ultra Lite** | Older laptops, low-end GPUs, slow Wi-Fi / hotspots | Turbo + **H.264 Only**, **30fps Cap**, and **System Font Mode** |

### 🎬 Video Player Engine
- **Smart Video Codec Selector (`Auto` / `No AV1` / `H.264 Only`):** Intercepts `MediaSource.isTypeSupported`, `HTMLMediaElement.canPlayType`, and `navigator.mediaCapabilities.decodingInfo` to steer YouTube toward hardware-accelerated codecs.
- **Optional 30fps Cap (Disable 60fps):** Cuts video decoding CPU/GPU usage by ~40–50% and bandwidth by ~30–40% on slower hardware or connections.

### 🌐 Background & Data (KB) Savings
- **Dual-Layer Telemetry Blocker:** Blocks `log_event`, `api/stats/qoe`, `api/stats/atr`, `delayplay`, `ptracking`, `csi_204`, `error_204`, `generate_204`, and `play.google.com/log` via `declarativeNetRequest` + `sendBeacon`/`fetch` interception — **without touching `watchtime`**, so your watch history and resume positions stay intact.
- **Thumbnail & Avatar KB Optimizer:** Downsizes oversized sidebar thumbnails to lightweight `mqdefault.jpg` (320×180), shrinks feed/comment/sidebar avatars from `88–240px` down to `32–48px` (preserving large channel headers), and enforces `loading="lazy"` + `decoding="async"`.
- **System Font Mode (Optional):** Blocks `Roboto` and `YouTube Sans` web font downloads at the network layer and renders with your native OS font.
- **Smart Memory & GPU Rendering:** Uses `content-visibility: auto`, CSS `contain`, and `content-visibility: hidden` on inactive SPA views.
- **Long-Session Memory Trimmer:** Safely prunes excess cards inside hidden SPA tabs and far-below-viewport comments/cards during browser idle time (`requestIdleCallback`) with zero scroll jumps.

### 🎨 UI & Compositor Speedups
- **Ambient Mode 60fps Canvas Killer:** Neutralizes hidden `#cinematics` `CanvasRenderingContext2D.drawImage` calls, patches `kevlar_watch_cinematics`, and releases canvas GPU memory.
- **Hover Preview Blocker:** Stops inline preview players, animated `an_webp` downloads, and hidden Home/Feed `/youtubei/v1/player` fetches.
- **Animation, Ripple & `will-change` Cleanup:** Removes sluggish UI transitions and collapses ~200 unnecessary GPU compositor layers.
- **Blur & Heavy Shadow Removal:** Strips GPU-heavy `backdrop-filter` glass effects during scrolling.

### 📈 Built-In Benchmark & Before/After Comparison
- **Quick Scan:** Instant snapshot of DOM nodes, JS Heap (MB), Long Tasks (>50ms), and heaviest network resources.
- **Deep Profile (3s):** Live 3-second sampler measuring **FPS**, **Jank frames**, **Hidden Dead DOM %**, **`will-change` GPU layers**, **DOM Mutations/sec**, **Timers & rAF/sec**, **INP / CLS**, **Oversized Images**, and **Video Dropped Frames**.
- **Before → After Diff:** Click **Save Baseline** with Turbo OFF, turn Turbo ON, scan again, and view automatic percentage deltas side by side.

---

## 🏗️ Architecture

```text
youtube-turbo/
├── manifest.json         # Manifest V3 config (DNR rulesets, MAIN + ISOLATED scripts)
├── background.js         # Service worker: toggles DNR rulesets & batches live stats
├── page-hook.js          # MAIN-world hook: telemetry/preview fetch, codecs, 60fps, canvas killer, 3s runtime profiler
├── content.js            # ISOLATED engine: live CSS classes, thumbnail/avatar optimizer, memory trimmer, diagnostics
├── content.css           # Zero-overhead document_start CSS optimization rules
├── rules_telemetry.json  # C++ network-layer telemetry blocking rules
├── rules_previews.json   # C++ network-layer animated WebP preview blocking rules
├── rules_fonts.json      # C++ network-layer optional web font blocking rules
├── popup.html / .css / .js  # Modern 2-tab UI: Presets, Live Stats, Settings & Before/After Benchmark
└── build-release.ps1     # One-click release .zip packager
```

---

## 🚀 Installation (Chrome / Edge / Brave / Opera / Vivaldi)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/MeTheHan/youtubeturbo.git
   ```
2. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Toggle **Developer mode** ON (top right).
4. Click **Load unpacked** and select the `youtube-turbo` folder.
5. Open YouTube — optimizations activate immediately!

---

## 📦 Packaging a Release

To build a clean `.zip` ready for **GitHub Releases** or the **Chrome Web Store**:

```powershell
.\build-release.ps1
```

This outputs `dist/youtube-turbo-vX.Y.Z.zip`.

---

## 🔒 Privacy

- **100% local execution** — zero analytics, zero external servers, zero data collection.
- Uses only minimal permissions: `storage` (your local settings/stats) and `declarativeNetRequest` (network-level telemetry/preview/font blocking).

---

## 📄 License

Released under the [MIT License](LICENSE). Contributions, issues, and PRs are welcome!
