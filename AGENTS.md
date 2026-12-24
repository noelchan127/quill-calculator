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
| `.github/dependabot.yml` | Grouped version updates: Actions weekly; npm (`web/`, `windows/`), Cargo (`windows/src-tauri`) and Gradle (`android/`) monthly. Tauri 3, nerdamer 2, and Android Gradle Plugin 10 with Gradle 10 are held back as separate tested changes. AndroidX updates come in a pull request of their own; if it fails because `compileSdk` is too low, raise that in the same change. |

## Making a change
1. Edit `web/src/`.
2. `cd web && npm ci && python3 build.py`, then `node test/engine.test.js` (CI runs the same tests first; if they fail nothing is built).
3. **Don't change `VERSION`** for ordinary changes: on `main` that publishes a release.
4. Push to `main` (or `testing`, which builds into the `test-builds` branch and never releases). The Windows and Android apps are built in CI only.

## Releasing (only when the owner explicitly says so)
- First rewrite `.github/release-notes.md` for the new version: every change to the app since the last release (fixes, improvements, new features) and the direct dependencies that changed, old to new. The release job puts it at the top of the release notes. Notes cover this version only, never changes from earlier ones.
- Then change `VERSION` (e.g. `1.0.10`) and push to `main`. The workflow builds everything and creates release `v<VERSION>` with the setup exe, portable exe, APK and offline HTML. A push with an unchanged `VERSION` never touches an existing release.
- Agent sessions can't push tags or use the releases API; the workflow does both.
- After each push to `main`, GitHub Pages is refreshed with the offline page from the **latest release**, so the website never shows unreleased work.
- Check the run succeeded and the release has all files, then tell the owner.

## Dependency updates
- Dependabot pull requests are built and tested by the workflow. Merge one only when its run passes; the owner decides when.
- After merging any update that changes `web/package-lock.json` or `windows/src-tauri/Cargo.lock`, run `python3 tools/third_party_notices.py` and commit the refreshed `THIRD-PARTY-NOTICES.md` (Dependabot doesn't do this).
- The Windows app can't be compiled in a Linux agent workspace (no Windows toolchain); push to `testing` and let CI build it.

## For the next release
- Nothing pending. List changes since 1.4.0 here as they are made (for the release notes).

## Gotchas
- Keep the Android package id, the Windows identifier (`io.github.noelchan127.calculator`) and the storage key `natcalc-v1` unchanged: updates and saved settings depend on them, whatever the app is called.
- The algebra engine (nerdamer) is sometimes wrong (derivatives, simplify, factor). `derivCheck` and `agrees` in `solve.js` check its answers numerically before they are shown; keep these checks. `NJ.solveEquations` rewrites the array it is given, so pass a copy.
- `integrate` throws `conv` when its error estimate never gets small: keep that check. `QUICK` (set while a graph is drawn) skips its double check for speed. `antiCheck` in `solve.js` drops wrong antiderivatives from nerdamer (about 7% of random products). In integrals to ∞, `at` counts an undefined value as 0 only where the function has already died away; `OUTSIDE` marks a real domain exit. `solve` needs the two sides apart (`scan` in `solve.js`), to tell a match from rounding or underflow. After touching any of these, run the table at the end of `engine.test.js` and try random problems against a separate high-precision library.
- The page has three layouts: narrow, wide (desktop, 900px and up) and sideways (phones in landscape). The media queries in `index.html` and `SIDE`/`WIDE` in its script must match. The sideways one needs 520px of width so that an upright phone with its keyboard open doesn't switch to it. Check changes at about 520×300, 592×312, 770×316 and 915×364, with a height of about 130 for the phone's keyboard (`html.typing` marks that; the same height without it is split-screen).
- In `solve`, a run of samples that are exactly 0 is one root seen through rounding (x + 70 = 70 near 0), a side that only fades out (eˣ = 0), or a real range (|x| = x). Keep the three apart: the tests list examples of each.
- `solvePair` in `solve.js` solves two equations by substitution and checks every pair in both. Don't merge roots of a polynomial that are only close in absolute terms: 10⁻⁹ and 2·10⁻⁹ are different answers.
- Number boxes that open a phone's number pad list extra keys in `data-extra` (−, /, ␣ for a space); `showExtra` floats them above the keyboard on touch screens only. Browsers send no `change` event for text a script put in, so `extraDone` sends it when the box is left.
- Android Back calls `window.appBack()` in the page, which closes what is open on top and returns false when nothing is. From Android 13 the system reports Back through the `OnBackInvokedCallback` registered in `MainActivity.onCreate`, and up to Android 12 through `onBackPressed`; both call `goBack`.
- The Android job also runs `lintRelease`; only lint errors fail the build.
- Don't find HTML tags with regular expressions in `web/build.py` (or elsewhere): GitHub CodeQL flags it as "Bad HTML filtering regexp". Use `html.parser`, as `inline_blocks` does.
- Use `gh api` (REST) rather than GraphQL `gh` commands, which may be blocked in agent sessions.
- Android release signing uses repository secrets; never print or commit them.
