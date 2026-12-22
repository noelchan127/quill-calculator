# Quill Calculator

## About

A scientific and graphing calculator that shows maths the way it's written in a textbook: real fractions,
roots, powers and matrices, with exact answers such as ⅔, √2 or π/4 and a decimal whenever you want one.
It graphs functions, and its Solve tab works out derivatives, integrals, equations, matrices and geometry
with worked steps. It runs on Windows, on Android and as a single offline web page, and it never connects
to the internet.

**Use it in your browser:** [noelchan127.github.io/quill-calculator](https://noelchan127.github.io/quill-calculator/), nothing to install. The website always runs the latest release.

**Downloads and updates:** [github.com/noelchan127/quill-calculator/releases](https://github.com/noelchan127/quill-calculator/releases/latest).
The app doesn't check for updates itself, so look here for new versions; **MENU → About** in the app links here too.
On Windows, expect a blue "Windows protected your PC" warning the first time you run it: see
[the note below](#the-windows-protected-your-pc-warning).

This is a one-person hobby project I made for my own use. I'll look at issues and suggestions when I can,
but please forgive me if I'm slow to respond.

![The Windows app: calculator on the left, two functions graphed on the right](docs/screenshots/windows-graph.png)

## What it does

- **Calculate:** type the way it's printed: fractions, roots, powers, logs, integrals, derivatives, sums,
  products and limits in proper notation. Answers stay exact (½, 3√6⁄2, π⁄4) or switch to decimals with
  S⇔D. Also complex numbers, base-N (binary, octal, hex), statistics, matrices, physical constants, unit
  conversions and memories. On a computer you can type with the keyboard too.
- **Graph:** up to six functions at once. Roots, turning points, intercepts and intersections are marked; tap or hover
  to read a point, drag to pan, pinch or scroll to zoom, or set the window exactly.
- **Solve, with worked steps:**
  - *Derivative:* any order, step by step through the power, product, quotient and chain rules.
  - *Integral:* indefinite or between limits, checked by differentiating the answer.
  - *Algebra:* solve equations and systems, simplify, expand and factor.
  - Answers from the algebra engine are checked numerically before they are shown, and replaced or left
    out if they don't pass.
  - *Matrix:* determinant, inverse, transpose, row reduction, rank, eigenvalues, A + B, A − B, A·B and
    A·x = B, all in exact fractions.
  - *Geometry:* triangle solver and Pythagoras, isosceles triangle, circle, sector and arc, rectangle,
    regular polygon, sphere, cylinder, cone and cuboid, each with a labelled drawing. Values can be
    decimals, fractions (3/4) or mixed numbers (1 1/2).
- **Settings:** light, dark or match the system; degrees, radians or gradians; exact or decimal answers;
  normal, fixed, scientific or engineering format.

On a wide screen the calculator and the Graph or Solve tab sit side by side:

![Solving a 3×3 system on Windows, with each row operation shown](docs/screenshots/windows-matrix.png)

On a phone they share one screen, with Calculate, Graph and Solve tabs:

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/android-calculate.png" alt="Calculate tab with answers in textbook notation" width="260"></td>
    <td valign="top"><img src="docs/screenshots/android-graph.png" alt="Graph tab with two functions and their key points marked" width="260"></td>
    <td valign="top"><img src="docs/screenshots/android-derivative.png" alt="Derivative with product-rule steps" width="260"></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/android-integral.png" alt="Indefinite integral of x·eˣ" width="260"></td>
    <td valign="top"><img src="docs/screenshots/android-algebra.png" alt="Solving a quadratic step by step" width="260"></td>
    <td valign="top"><img src="docs/screenshots/android-matrix.png" alt="Solving a 3×3 system with matrices" width="260"></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/android-geometry.png" alt="Triangle solver with a drawing and steps" width="260"></td>
    <td valign="top"><img src="docs/screenshots/android-shapes.png" alt="The list of geometry shapes" width="260"></td>
    <td valign="top"><img src="docs/screenshots/android-settings.png" alt="Settings menu" width="260"></td>
  </tr>
</table>

Held sideways, the whole keypad sits beside the display, and graphs get the full height:

<table>
  <tr>
    <td valign="top"><img src="docs/screenshots/android-sideways-calculate.png" alt="Calculate tab with the phone held sideways: display on the left, keypad on the right" width="400"></td>
    <td valign="top"><img src="docs/screenshots/android-sideways-graph.png" alt="Graph tab with the phone held sideways: functions on the left, plot on the right" width="400"></td>
  </tr>
</table>

## Download

Get the latest version from the [Releases page](../../releases/latest):

- **Windows 10 or 11:** `Quill-Calculator-<version>-Windows-setup.exe` installs for the current user (no admin needed), adds a Start Menu entry and appears in Settings → Apps → Installed apps. Running a newer setup upgrades in place and keeps your settings; `/S` installs silently. The `Windows-portable.exe` runs without installing. Both use the WebView2 runtime, which Windows normally already has; the installer adds it if missing. See the note below about the warning Windows shows the first time.
- **Android 7.0 or newer:** `Quill-Calculator-<version>-Android.apk`. Allow installs from your browser or file manager when prompted; Android may also warn that the app isn't from Google Play, which is expected. To update, install the new APK over the old one.
- **Any browser:** `Quill-Calculator-<version>-offline.html` is the whole calculator in one file. Save it and open it; it works without a connection.
- **Online, no download:** open [noelchan127.github.io/quill-calculator](https://noelchan127.github.io/quill-calculator/). It is the same page as the offline file from the latest release, updated automatically whenever a new version is released. To keep it as an app, use your browser's **Install** or **Add to Home screen** option: it then opens in its own window and works offline after the first visit.

### The "Windows protected your PC" warning

<img src="docs/screenshots/windows-smartscreen.png" alt="Windows protected your PC: Microsoft Defender SmartScreen prevented an unrecognised app from starting. Publisher: Unknown publisher" width="400" align="right">

The first time you run the installer or the portable app, Microsoft Defender SmartScreen may stop it with
**Windows protected your PC** and **Publisher: Unknown publisher**. This doesn't mean a virus was found.
SmartScreen warns about any program that isn't code-signed and that it hasn't yet seen downloaded many times.
Code signing costs money every year, which this free hobby project doesn't pay for.

To run it, click **More info**, check the file name, then click **Run anyway**. You only need to do this once
for each file.

Only do this for files downloaded from this repository's [Releases page](../../releases/latest). If you got
the file anywhere else, delete it and download it from here instead.

<br clear="right">

## Known limitations

- **Fractions on phones:** the Geometry boxes and the Matrix calculator's cells open the phone's number pad,
  which has no "/" key, so fractions and mixed numbers (3/4, 1 1/2) can't be typed there on Android. Enter them
  as decimals instead (0.75, 1.5).
  Fractions work when typing on a computer keyboard.
- **Some integrals to infinity:** ones that keep swinging all the way, such as ∫ sin(x)/x from 0 to ∞, say "No reliable
  answer" even when an exact value exists.
- **Equations are solved numerically** for x between −10¹² and 10¹² (polynomials in Solve are worked out exactly where possible).

## Privacy

The apps collect nothing and never connect to the internet: no analytics, no ads, no update checks. The Android app requests no permissions. Settings and graphs are stored only on your device. Links under **MENU → About** open in your browser.

The website is hosted by GitHub Pages. Loading it is an ordinary visit to a GitHub server, which GitHub handles under its own [privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) (for example, it may log your IP address). Once the page has loaded it makes no further requests, and your settings and graphs are kept only in your browser.

## Reporting bugs

Open an [issue](../../issues/new/choose). **MENU → About → Copy system info** copies your version, platform and settings to paste into the report. Security problems: see [SECURITY.md](SECURITY.md).

Pull requests are welcome. By submitting one you agree that your contribution is licensed under the same terms as the project (GPL-3.0-or-later).

## For maintainers

Every push to `main` builds all three apps; the latest set is also kept on the [`builds` branch](../../tree/builds). Pushes to `testing` build into the `test-builds` branch and never publish a release. After each push to `main` the website on GitHub Pages is refreshed with the offline page from the latest release, so it never shows unreleased changes. To publish a release, change the number in `VERSION` (for example to `1.0.10`) and push to `main`; pushing a tag such as `v1.0.10` does the same. Every build first runs the maths regression tests in `web/test/`; if any fail, nothing is built or released.

### Repository layout

| Folder | What it is |
|---|---|
| `web/` | The calculator itself. `build.py` inlines the algebra library and fonts into one offline page, `web/dist/index.html`. `test/` holds the maths regression tests. |
| `windows/` | Windows desktop app. [Tauri](https://tauri.app) wrapper that renders the page with Microsoft Edge WebView2. |
| `android/` | Android app. A native `WebView` that serves the page from the app's own assets. No internet permission. |
| `art/` | App icon sources. |
| `docs/screenshots/` | Pictures used in this README. |
| `licenses/` | Full licence texts for the bundled third-party components. |
| `tools/` | `third_party_notices.py`, which regenerates `THIRD-PARTY-NOTICES.md`. |

### Android signing

Updates only install over an existing copy if every APK is signed with the same key. The workflow reads it from these repository secrets:

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | The release keystore (`.jks`), base64-encoded |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias |
| `ANDROID_KEY_PASSWORD` | Key password |

Without them the build still succeeds but uses a throwaway debug key. Keep a backup of the keystore: if it is lost, the app has to be uninstalled before a newly signed version can be installed.

### Building locally

```sh
cd web && npm ci && python3 build.py          # web/dist/index.html
cd windows && npm ci && npx tauri build        # on Windows, with Rust installed
cd android && ./gradlew assembleRelease        # with the Android SDK (Android Studio)
```

To change the calculator, edit `web/src/index.html` or `web/src/solve.js`. Both apps pick up the rebuilt page. Run the maths tests with `cd web && node test/engine.test.js`.

## Licence

Copyright © 2026 Noel Chan

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for the full text.

The bundled algebra library (MIT), fonts (SIL Open Font License 1.1), Android libraries (Apache 2.0) and Rust crates in the Windows app keep their own licences; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and [licenses/](licenses/). After changing dependencies, regenerate the notices with `python3 tools/third_party_notices.py`. Each app shows the licence and notices under **MENU → About**.

Up to version 1.0.11 this app was called Natural Display Calculator. It is not affiliated with or endorsed by Casio or any calculator maker.
