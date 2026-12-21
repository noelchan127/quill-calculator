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
| `.github/dependabot.yml` | Grouped version updates: Actions weekly; npm (`web/`, `windows/`), Cargo (`windows/src-tauri`) and Gradle (`android/`) monthly. Tauri 3, Android Gradle Plugin 9 and AndroidX Core 1.17+ are held back as separate tested changes. |

## Making a change
1. Edit `web/src/`.
2. `cd web && npm ci && python3 build.py`, then `node test/engine.test.js` (CI runs the same tests first; if they fail nothing is built).
3. **Don't change `VERSION`** for ordinary changes: on `main` that publishes a release.
4. Push to `main` (or `testing`, which builds into the `test-builds` branch and never releases). The Windows and Android apps are built in CI only.

## Releasing (only when the owner explicitly says so)
- Change `VERSION` (e.g. `1.0.10`) and push to `main`. The workflow builds everything and creates release `v<VERSION>` with the setup exe, portable exe, APK and offline HTML. A push with an unchanged `VERSION` never touches an existing release.
- Agent sessions can't push tags or use the releases API; the workflow does both.
- After each push to `main`, GitHub Pages is refreshed with the offline page from the **latest release**, so the website never shows unreleased work.
- Check the run succeeded and the release has all files, then tell the owner.

## Dependency updates
- Dependabot pull requests are built and tested by the workflow. Merge one only when its run passes; the owner decides when.
- After merging any update that changes `web/package-lock.json` or `windows/src-tauri/Cargo.lock`, run `python3 tools/third_party_notices.py` and commit the refreshed `THIRD-PARTY-NOTICES.md` (Dependabot doesn't do this).
- The Windows app can't be compiled in a Linux agent workspace (no Windows toolchain); push to `testing` and let CI build it.

## For the next release
- Tauri updated from 2.12.7 to 2.13.1 (tauri-runtime-wry 2.14.0, CLI 2.13.1), Rust crates refreshed within their versions (433 to 378 in the lock file), `THIRD-PARTY-NOTICES.md` regenerated. Before releasing: re-run the notices script if any dependency changed since, mention the Tauri update in the release notes, and check that the setup exe installs over 1.1.0 keeping settings.
- The owner wants every release's notes to list all changes to the app since the last release: new features, fixes and improvements, and dependency version changes old to new. The release notes are written in `.github/workflows/build.yml` ("Create or update the release"), so add this release's section there before changing `VERSION`. Changes so far for the next release:
  - Dependencies: Tauri 2.12.7 to 2.13.1, tauri-runtime-wry 2.12.5 to 2.14.0, Tauri CLI 2.12.6 to 2.13.1, wry 0.57.3 to 0.58.2, tao 0.37.3 to 0.38.0; other Rust crates refreshed (433 to 378); plus anything merged later (e.g. Dependabot).
  - Fixes: keyboard-typed sinh/cosh/tanh (sinh(1)+1 gave sinh(2)); typing randint(; randint bounds; Solve crashing on e-notation (Ans, systems); divergent definite integrals showing Infinity×10^NaN; integral "Checked" note when nothing was checked; Solve variable box; Statistics trailing commas; Windows About links to noelchan127.github.io; sec/csc/cot with complex numbers; re/im/arg/conj of a matrix now a type error; very large or very small exact fractions showing NaN, Infinity or 0 (now shown in powers of ten); sixth graph colour; wrong derivatives from the algebra engine (e.g. d/dx 3·acos(2x)) now replaced by the checked worked-steps result; Simplify/Factor/Expand answers that aren't equal to the input are no longer shown; systems without a single solution now say so.
  - Improvements: exp( in Calculate and Solve; worked derivative steps for asinh, acosh, atanh and log with a base; Caps Lock typing; Delete and Up/Down arrow keys (including nested fractions); Unicode minus accepted in Convert, Base-N and the graph window; Base-N rows no longer look clickable; short desktop windows keep the whole keypad visible; screen-reader labels on symbol keys and focus return from the menu; Android keeps the calculation and history when the phone switches light/dark; website caches icons properly; Pages job no longer runs after a failed build.
- Dependabot was added; check its first pull requests (and that the Gradle ones don't fail on compileSdk 35) before the release.

## Gotchas
- Keep the Android package id, the Windows identifier (`io.github.noelchan127.calculator`) and the storage key `natcalc-v1` unchanged: updates and saved settings depend on them, whatever the app is called.
- The algebra engine (nerdamer) is sometimes wrong (derivatives, simplify, factor). `derivCheck` and `agrees` in `solve.js` check its answers numerically before they are shown; keep these checks. `NJ.solveEquations` rewrites the array it is given, so pass a copy.
- Use `gh api` (REST) rather than GraphQL `gh` commands, which may be blocked in agent sessions.
- Android release signing uses repository secrets; never print or commit them.
