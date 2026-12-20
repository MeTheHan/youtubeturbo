<div align="center">

<a href="https://github.com/MeTheHan/youtubeturbo">
  <img src="./assets/header.svg" alt="YouTube Turbo — Zero-Dependency Manifest V3 Performance Extension" width="100%" />
</a>

<br />
<br />

<a href="https://github.com/MeTheHan/youtubeturbo/stargazers">
  <img src="https://img.shields.io/github/stars/MeTheHan/youtubeturbo?style=for-the-badge&logo=github&color=ff2a2a&labelColor=151519" alt="GitHub Stars" />
</a>
<a href="https://github.com/MeTheHan/youtubeturbo/network/members">
  <img src="https://img.shields.io/github/forks/MeTheHan/youtubeturbo?style=for-the-badge&logo=git&color=3b82f6&labelColor=151519" alt="GitHub Forks" />
</a>
<a href="./LICENSE">
  <img src="https://img.shields.io/github/license/MeTheHan/youtubeturbo?style=for-the-badge&color=22c55e&labelColor=151519" alt="MIT License" />
</a>
<a href="./manifest.json">
  <img src="https://img.shields.io/badge/Manifest-V3-f59e0b?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=151519" alt="Manifest V3" />
</a>
<a href="#architecture">
  <img src="https://img.shields.io/badge/Dependencies-0%20%E2%80%A2%20~35%20KB-8b5cf6?style=for-the-badge&labelColor=151519" alt="Zero Dependencies ~35 KB" />
</a>

<br />
<br />

<p>
  <a href="#-see-it-in-action"><strong>See It In Action</strong></a> &nbsp;·&nbsp;
  <a href="#-why-youtube-turbo"><strong>Why YouTube Turbo?</strong></a> &nbsp;·&nbsp;
  <a href="#-features"><strong>Features</strong></a> &nbsp;·&nbsp;
  <a href="#-architecture"><strong>Architecture</strong></a> &nbsp;·&nbsp;
  <a href="#-quick-start"><strong>Quick Start</strong></a> &nbsp;·&nbsp;
  <a href="#-deep-dive--faq"><strong>FAQ</strong></a>
</p>

<br />

<a href="https://github.com/MeTheHan/youtubeturbo/releases">
  <img src="./assets/hero-banner.jpg" alt="YouTube Turbo Hero Showcase" width="100%" />
</a>

</div>

---

## 🎬 See It In Action

<div align="center">
  <img src="./assets/demo.gif" alt="YouTube Turbo Workflow Demo" width="100%" />
</div>

> **Workflow:** Pick a one-click preset (**Balanced**, **Turbo**, or **Ultra Lite**) to cut telemetry, hidden 60fps ambient canvases, and ~200 wasted GPU layers in real time — then switch to the **Benchmark** tab to run the built-in 3-second Deep Profiler and verify **Before → After** gains side by side.

---

## ⚡ Why YouTube Turbo?

Even on fast hardware, modern YouTube quietly wastes CPU, GPU VRAM, and bandwidth: it renders hidden 60fps Ambient Mode `<canvas>` loops via `drawImage()`, promotes ~200 static elements to GPU layers via `will-change`, preloads oversized thumbnails and avatars, and continuously fires background telemetry beacons.

**YouTube Turbo** eliminates those exact bottlenecks at both Chrome's **C++ network layer (`declarativeNetRequest`)** and the **rendering/compositor layer** — without adding bloat of its own (~35 KB total, zero dependencies).

| Capability | Stock YouTube | General Ad / Script Blockers | Heavy All-in-One Enhancers | ⚡ **YouTube Turbo** |
| :--- | :---: | :---: | :---: | :---: |
| **Blocks YouTube Telemetry & QoE Pings** *(keeps `watchtime`)* | ❌ | ⚠️ Partial | ❌ | ✅ **C++ DNR + JS Hook** |
| **Kills Hidden 60fps Ambient `<canvas>` `drawImage` Loop** | ❌ | ❌ | ⚠️ CSS hide only | ✅ **JS No-Op + GPU Free** |
| **Collapses ~200 Wasted `will-change` GPU VRAM Layers** | ❌ | ❌ | ❌ | ✅ **Automatic** |
| **Downsizes Oversized Sidebar Thumbnails & Avatars (KB)** | ❌ | ❌ | ❌ | ✅ **`mqdefault` + `32–48px`** |
| **Smart Video Codec (`No AV1` / `H.264 Only`) & 30fps Cap** | ❌ | ❌ | ⚠️ Separate ext. | ✅ **Built-In (3 APIs)** |
| **Long-Session SPA Memory Trimmer** *(zero scroll jump)* | ❌ | ❌ | ❌ | ✅ **Idle-Scheduled** |
| **Built-In 3s Deep Profiler & Before/After Benchmark** | ❌ | ❌ | ❌ | ✅ **Included** |
| **Bundle Size & Runtime Dependencies** | — | Heavy | Heavy (React/Vue) | **~35 KB · 0 Deps** |

---

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎛️ One-Click Quick Presets</h3>
      <ul>
        <li><strong>Balanced:</strong> Preserves YouTube's native look &amp; feel while blocking telemetry, hidden ambient canvases, and oversized media.</li>
        <li><strong>Turbo (Default):</strong> Best everyday speed &amp; quality balance — disables UI transitions, blur, ~200 wasted <code>will-change</code> layers, and long-session RAM bloat.</li>
        <li><strong>Ultra Lite:</strong> Built for older laptops &amp; slow Wi-Fi — enables <strong>H.264 Only</strong>, <strong>30fps Cap</strong>, and <strong>System Font Mode</strong>.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎬 Video Player Engine</h3>
      <ul>
        <li><strong>Smart Codec Selector:</strong> Choose <code>Auto</code>, <code>No AV1</code>, or <code>H.264 Only</code> across <code>MediaSource.isTypeSupported</code>, <code>canPlayType</code>, and <code>mediaCapabilities.decodingInfo</code>.</li>
        <li><strong>Optional 30fps Cap:</strong> Disables 60fps streams to cut video decoding CPU/GPU load ~40–50% and bandwidth ~30–40%.</li>
        <li><strong>Stop Channel Trailer Autoplay:</strong> Pauses unsolicited featured trailer videos on channel homepages while preserving manual play.</li>
        <li><strong>Clean Player Overlays:</strong> Optionally removes endscreen cards, info teasers, and heavy gradient layers over the video plane.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🌐 Background &amp; Data (KB) Savings</h3>
      <ul>
        <li><strong>Dual-Layer Telemetry Blocker:</strong> Stops <code>log_event</code>, <code>qoe</code>, <code>atr</code>, <code>delayplay</code>, <code>ptracking</code>, <code>csi_204</code>, <code>error_204</code>, <code>generate_204</code>, and <code>play.google.com/log</code>.</li>
        <li><strong>Thumbnail &amp; Avatar Diet:</strong> Rewrites oversized sidebar thumbnails to <code>mqdefault.jpg</code>, shrinks small avatars to <code>32–48px</code>, and sets <code>lazy</code>/<code>async</code> decode.</li>
        <li><strong>System Font &amp; Storyboard Blocker:</strong> Optionally blocks <code>Roboto</code>/<code>YouTube Sans</code> fonts and large seekbar storyboard sheets (<code>i.ytimg.com/sb/*</code>) at the C++ DNR layer.</li>
        <li><strong>Auto-Collapse Live Chat &amp; RAM Trimmer:</strong> Collapses heavy ~150–300 MB live chat iframes once per stream and prunes excess hidden SPA DOM during idle time.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎨 UI, GPU &amp; Live Benchmark</h3>
      <ul>
        <li><strong>Ambient 60fps Canvas Killer:</strong> Stops hidden <code>#cinematics</code> <code>drawImage()</code> blitting, patches <code>kevlar_watch_cinematics</code>, and releases GPU textures.</li>
        <li><strong>Hover Preview Blocker:</strong> Blocks inline preview players, animated <code>an_webp</code> downloads, and hidden Home/Feed <code>/player</code> fetches.</li>
        <li><strong>Pixel-Matched Turbo Topbar Logo:</strong> Replaces YouTube/Premium wordmark with an exact Play icon + ultra-condensed <code>Turbo</code> vector SVG (toggleable live, dark &amp; light theme aware).</li>
        <li><strong>Global Shortcut &amp; Live Badge:</strong> Press <code>Alt+Shift+T</code> anywhere to toggle ON/OFF and see live blocked counts right on the toolbar icon.</li>
        <li><strong>Quick Scan, Deep Profile (3s) &amp; Before → After Diff:</strong> Measures FPS, Jank, JS Heap, Hidden Dead DOM %, <code>will-change</code> layers, INP/CLS, and Video Drop %.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🏗️ Architecture

YouTube Turbo splits its work cleanly across Chrome's native **C++ `declarativeNetRequest` engine**, a **`MAIN`-world script** (`page-hook.js`), an **`ISOLATED`-world content engine** (`content.js` + `content.css`), and a lightweight **Service Worker** (`background.js`):

```mermaid
flowchart TD
    User["User Popup UI (popup.html / popup.js)"] -->|"Sync Settings"| SyncStorage["chrome.storage.sync"]
    SyncStorage -->|"Toggle Rulesets"| SW["Service Worker (background.js)"]
    SW -->|"Enable / Disable"| DNR["Chrome C++ declarativeNetRequest"]
    DNR --> R1["rules_telemetry.json (9 rules)"]
    DNR --> R2["rules_previews.json (an_webp)"]
    DNR --> R3["rules_fonts.json (Roboto / YTSans)"]
    DNR --> R4["rules_storyboards.json (Seekbar SB)"]

    SyncStorage -->|"Live Apply at document_start"| Content["Isolated Engine (content.js + content.css)"]
    Content -->|"CSS Classes & Containment"| DOM["YouTube DOM & GPU Layers"]
    Content -->|"Idle Media & RAM Sweep"| DOM
    Content -->|"postMessage Config"| PageHook["MAIN-World Hook (page-hook.js)"]

    PageHook -->|"Intercept sendBeacon & fetch"| Net["Telemetry & Hidden Preview Guard"]
    PageHook -->|"Filter MediaSource & decodingInfo"| Player["YouTube Video Player (Codecs / 30fps)"]
    PageHook -->|"No-Op #cinematics drawImage"| Canvas["Ambient Mode Canvas Killer"]

    PageHook -->|"Batched Byte Stats & 3s Runtime"| Content
    Content -->|"Aggregated Deltas"| SW
    SW -->|"Persist Local Stats"| LocalStorage["chrome.storage.local"]
    LocalStorage -->|"Live KPIs & Before/After Diff"| User
```

---

## 🔍 Deep-Dive & FAQ

<details>
<summary><strong>📊 Real-World Measured Benchmarks (Quick Scan &amp; 3-Second Deep Profiler)</strong></summary>

<br />

Measured on live Chromium sessions (`/` Home and `/watch` Video pages) using YouTube Turbo's built-in profiler:

| Metric | Before | With YouTube Turbo | Delta |
| :--- | :---: | :---: | :---: |
| **Hidden Ambient `<canvas>` (`drawImage` @ 60fps)** | `2` active | **`0`** | **-100%** |
| **Wasted `will-change` GPU VRAM Layers** | `~180–240` | **`0`** | **-100%** |
| **Home Page Hidden Preview Video Leak** | `1,037 KB` | **`0 KB`** | **-100%** |
| **Home Page Peak JS Heap** | `420.3 MB` | **`112.8 MB`** | **-73%** |
| **Main-Thread Long Tasks (>50ms) on `/watch`** | `26` (`2,376 ms`) | **`11` (`1,295 ms`)** | **-46% time** |
| **Video Page API/JSON Telemetry Noise** | Continuous | **`0`** *(keeps `watchtime`)* | **0 leaks** |
| **Live Playback Smoothness** | Varies | **`158–159 FPS · 0% Drop`** | **Zero jank** |

</details>

<details>
<summary><strong>🔒 Technical &amp; Privacy Deep-Dive (What Gets Blocked vs. Preserved)</strong></summary>

<br />

- **100% Local Execution:** Zero external servers, zero analytics, zero remote code.
- **Minimal Permissions:** Only `storage` (your local preferences, counters, and benchmark baseline) and `declarativeNetRequest` (static JSON blocking rules).
- **Blocked Telemetry Endpoints:** `/youtubei/v1/log_event`, `/api/stats/qoe`, `/api/stats/atr`, `/api/stats/delayplay`, `/ptracking`, `/csi_204`, `/error_204`, `/generate_204`, and `play.google.com/log`.
- **Intentionally Preserved:** `/api/stats/watchtime`, `/api/stats/playback`, `/youtubei/v1/player/heartbeat`, and `/youtubei/v1/guide` — so your **watch history**, **resume positions**, **live streams**, and **subscriptions sidebar** never break.

</details>

<details>
<summary><strong>❓ Frequently Asked Questions (FAQ)</strong></summary>

<br />

**Does YouTube Turbo block YouTube ads?**
No. YouTube Turbo is strictly a **performance, bandwidth, and GPU/RAM optimizer**. It works cleanly alongside ad blockers or SponsorBlock.

**Will `H.264 Only` limit my video resolution?**
Yes — YouTube serves H.264 up to **1080p**. That is why `Auto` is the default; switch to `No AV1` or `H.264 Only` (or the **Ultra Lite** preset) if you have an older laptop, high CPU fan noise, or stuttering playback.

**Why does JS Heap stay around ~110–180 MB even with Turbo enabled?**
YouTube's own core `desktop_polymer.js` + `player_es6.js` bundles (~6–7 MB of minified JS) create a ~100–140 MB V8 baseline that no extension can remove. YouTube Turbo eliminates peak spikes (e.g., 420 MB → 112 MB), frees GPU VRAM layers (`canvases` & `will-change`), and trims long-session DOM growth.

**Do I need to refresh YouTube after toggling settings?**
UI, CSS, telemetry, thumbnail/avatar, and memory settings apply **instantly** to all open YouTube tabs. Video codec (`No AV1` / `H.264 Only`) and `30fps Cap` apply on the next video load or page refresh.

</details>

---

## 🚀 Quick Start

### Install Unpacked (Chrome / Edge / Brave / Opera / Vivaldi)

```bash
git clone https://github.com/MeTheHan/youtubeturbo.git
```

1. Open `chrome://extensions` *(or `edge://extensions` / `brave://extensions`)*.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the cloned `youtubeturbo` folder.
4. Open YouTube — optimizations activate immediately!

### Local Development & Release Packaging

No `npm install`, no bundler, and no build step required. Validate syntax and build a Chrome Web Store / GitHub Release `.zip` package with:

```powershell
# Validate JavaScript syntax
node --check background.js
node --check page-hook.js
node --check content.js
node --check popup.js

# Build clean release package -> dist/youtube-turbo-v5.2.0.zip
.\build-release.ps1
```

---

## 📈 Star History

<div align="center">
  <a href="https://star-history.com/#MeTheHan/youtubeturbo&Date">
    <img src="https://api.star-history.com/svg?repos=MeTheHan/youtubeturbo&type=Date&theme=dark" alt="Star History Chart" width="100%" />
  </a>
</div>

---

<div align="center">

If **YouTube Turbo** made your YouTube faster, consider giving it a ⭐ on GitHub!

[Report a Bug](https://github.com/MeTheHan/youtubeturbo/issues/new?template=bug_report.md) · [Request a Feature](https://github.com/MeTheHan/youtubeturbo/issues/new?template=feature_request.md) · [Contributing](./CONTRIBUTING.md) · [Security](./SECURITY.md) · [MIT License](./LICENSE)

</div>
