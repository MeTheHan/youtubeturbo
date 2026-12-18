# Contributing to YouTube Turbo

Thank you for your interest in making YouTube faster for everyone!

## Principles
- **Zero external runtime dependencies:** Keep the extension pure, lightweight vanilla HTML/CSS/JS + Manifest V3 declarative rulesets.
- **Measurable performance gains:** Prefer changes backed by real numbers from YouTube Turbo's built-in **Quick Scan** or **3-Second Deep Profiler** (or Chrome DevTools).
- **Do not break core YouTube features:** Never block essential playback endpoints (`watchtime`, `playback`, `heartbeat`) or break SPA navigation, login, or accessibility.

## Local Development Workflow
1. Fork and clone the repository:
   ```bash
   git clone https://github.com/MeTheHan/youtubeturbo.git
   ```
2. Load the folder unpacked via `chrome://extensions` → **Developer mode** → **Load unpacked**.
3. After editing files, click **Reload (⟳)** on the extension card and refresh your YouTube tab.
4. Validate all JSON rulesets and JavaScript syntax before opening a PR:
   ```powershell
   node --check background.js
   node --check page-hook.js
   node --check content.js
   node --check popup.js
   ```
5. Optionally test the release packager:
   ```powershell
   .\build-release.ps1
   ```

## Pull Request Guidelines
- Keep PRs focused on a single optimization, bug fix, or UI improvement.
- Include **Before / After** benchmark JSON or screenshots for performance PRs.
- Follow the existing code style (`'use strict'`, clean ES2020+, zero bundler required).
