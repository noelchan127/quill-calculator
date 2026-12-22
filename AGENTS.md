# Quill Calculator: notes for AI agents

Read this first, whichever AI tool you are (Claude, Codex, Gemini, etc.). `CLAUDE.md` and `GEMINI.md` only point here. Keep it up to date when how the repo is built, tested or released changes. `README.md` is for people.

## Working with the owner
- The owner reviews results, not code. Make the changes, test them, push them and report back in plain language; don't ask him to run commands, edit files, merge or tag.
- Several AIs may work on this repo and review each other. Keep commits small and clearly described.
- Commit as `Noel Chan <noelchan127@users.noreply.github.com>`, plus any attribution trailer your tool requires.

## Layout
| Path | What it is |
|---|---|
| `web/src/index.html`, `web/src/solve.js` | **The calculator itself.** Edit these. |
| `web/build.py` | Inlines the algebra library (nerdamer) and fonts into one offline page, `web/dist/index.html`; fills in `__APP_VERSION__` from `VERSION`. |
| `web/test/engine.test.js` | Maths regression tests. |
| `windows/` | Tauri (WebView2) wrapper around the built page. |
| `windows/src-tauri/installer-hooks.nsh` | Installer step that silently removes an install made under the app's old name (Natural Display Calculator, up to 1.0.11), keeping settings. |
| `web/pwa/` | Manifest, icons and service worker that make the website installable and usable offline. Only the Pages job uses them; the page registers them only on the website. |
| `android/` | WebView wrapper around the built page. |
| `VERSION` | The only version number; every build takes it from here. |
| `tools/third_party_notices.py` | Regenerates `THIRD-PARTY-NOTICES.md`; run after changing dependencies. |
| `.github/workflows/build.yml` | Builds web, Windows and Android on every push; see Releasing. |
| `.github/release-notes.md` | This release's notes (what changed); rewritten before each release. |
| `.github/dependabot.yml` | Grouped version updates: Actions weekly; npm (`web/`, `windows/`), Cargo (`windows/src-tauri`) and Gradle (`android/`) monthly. Tauri 3, nerdamer 2, Android Gradle Plugin 9 with Gradle 9, and AndroidX Core 1.17+ are held back as separate tested changes. |

## Making a change
1. Edit `web/src/`.
2. `cd web && npm ci && python3 build.py`, then `node test/engine.test.js` (CI runs the same tests first; if they fail nothing is built).
3. **Don't change `VERSION`** for ordinary changes: on `main` that publishes a release.
4. Push to `main` (or `testing`, which builds into the `test-builds` branch and never releases). The Windows and Android apps are built in CI only.

## Releasing (only when the owner explicitly says so)
- First rewrite `.github/release-notes.md` for the new version: every change to the app since the last release (fixes, improvements, new features) and the direct dependencies that changed, old to new. The release job puts it at the top of the release notes.
- Then change `VERSION` (e.g. `1.0.10`) and push to `main`. The workflow builds everything and creates release `v<VERSION>` with the setup exe, portable exe, APK and offline HTML. A push with an unchanged `VERSION` never touches an existing release.
- Agent sessions can't push tags or use the releases API; the workflow does both.
- After each push to `main`, GitHub Pages is refreshed with the offline page from the **latest release**, so the website never shows unreleased work.
- Check the run succeeded and the release has all files, then tell the owner.

## Dependency updates
- Dependabot pull requests are built and tested by the workflow. Merge one only when its run passes; the owner decides when.
- After merging any update that changes `web/package-lock.json` or `windows/src-tauri/Cargo.lock`, run `python3 tools/third_party_notices.py` and commit the refreshed `THIRD-PARTY-NOTICES.md` (Dependabot doesn't do this).
- The Windows app can't be compiled in a Linux agent workspace (no Windows toolchain); push to `testing` and let CI build it.

## For the next release
- Changed since 1.2.0 (for the release notes): fonts @fontsource/ibm-plex-sans and @fontsource/stix-two-text 5.3.0 to 5.3.1; Android Gradle Plugin 8.7.3 to 8.13.2 and Gradle 8.14.3 to 8.14.9 (Dependabot #5, #6). GitHub Actions updates (#4) are build-only and don't go in the notes.
- New sideways layout for phones (for the release notes): keypad always whole on the right, display/graph/solver on the left; menu tabs down the side; usable with the phone's own keyboard open. Also: graphs keep their shape when the phone is turned or the keypad opens; typed Window limits no longer shift when the phone's keyboard opens or closes; a tapped entry box is scrolled into view above the keypad; Android 9+ colours the strip beside the camera cutout; Back closes the menu, the graph's Window box or the keypad before leaving the app; the keypad makes way when a number or text box is tapped, and closes on the Matrix and Geometry tools; the keypad and the Window box no longer cover each other; no tint behind a three-button navigation bar (Android 10+). The owner has checked build #84 on his phone and is happy with the layout. All on `testing`; add a sideways screenshot to `README.md` at release.
- Maths fixes (for the release notes): integrals that are infinite or never settle (∫1/x from 0, ∫sin x to ∞) now say so instead of showing a wrong number; slopes are right at very large and very small x, and corners, jumps and gaps are reported as having none; equations no longer list false solutions (eˣ = 0, tanh x = 1) and find very large and very small ones (up to 10¹²); solutions right at the edge of a function's domain (√(x − 2) = 0) are found; equations true over a range say so (|x| = x); the Solve tab no longer shows an antiderivative that fails its check, and works out derivatives the algebra engine overflows on. Also: deleting the last graph function while the keypad is open closes the keypad; pinch zoom and typing a function redraw once per frame.

## Gotchas
- Keep the Android package id, the Windows identifier (`io.github.noelchan127.calculator`) and the storage key `natcalc-v1` unchanged: updates and saved settings depend on them, whatever the app is called.
- The algebra engine (nerdamer) is sometimes wrong (derivatives, simplify, factor). `derivCheck` and `agrees` in `solve.js` check its answers numerically before they are shown; keep these checks. `NJ.solveEquations` rewrites the array it is given, so pass a copy.
- `integrate` throws `conv` when its error estimate never gets small: keep that check. `QUICK` (set while a graph is drawn) skips its double check for speed. `antiCheck` in `solve.js` drops wrong antiderivatives from nerdamer (about 7% of random products). In integrals to ∞, `at` counts an undefined value as 0 only where the function has already died away; `OUTSIDE` marks a real domain exit. `solve` needs the two sides apart (`scan` in `solve.js`), to tell a match from rounding or underflow. After touching any of these, run the table at the end of `engine.test.js` and try random problems against a separate high-precision library.
- The page has three layouts: narrow, wide (desktop, 900px and up) and sideways (phones in landscape). The media queries in `index.html` and `SIDE`/`WIDE` in its script must match. The sideways one needs 520px of width so that an upright phone with its keyboard open doesn't switch to it. Check changes at about 520×300, 592×312, 770×316 and 915×364, with a height of about 130 for the phone's keyboard (`html.typing` marks that; the same height without it is split-screen).
- Android Back calls `window.appBack()` in the page, which closes what is open on top and returns false when nothing is. Raising `targetSdk` to 36 needs an `OnBackInvokedCallback` in `MainActivity`, because `onBackPressed` is no longer called.
- The Android job also runs `lintRelease`; only lint errors fail the build.
- Don't find HTML tags with regular expressions in `web/build.py` (or elsewhere): GitHub CodeQL flags it as "Bad HTML filtering regexp". Use `html.parser`, as `inline_blocks` does.
- Use `gh api` (REST) rather than GraphQL `gh` commands, which may be blocked in agent sessions.
- Android release signing uses repository secrets; never print or commit them.
