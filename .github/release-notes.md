## What's new in 1.2.0

### Fixes
- **Solve gave some wrong answers.** The algebra engine got some derivatives wrong (for example d/dx 3·acos(2x) came out as −2/√(1−4x²) instead of −6/√(1−4x²)), and Simplify and Factor could return an expression that isn't equal to the input. Every answer is now checked numerically: a wrong derivative is replaced by the checked worked-steps result, and a wrong Simplify, Expand or Factor answer is not shown.
- Typing sinh, cosh or tanh on a keyboard gave the wrong answer (sinh(1)+1 was worked out as sinh(2)).
- Typing `randint(` on a keyboard turned into Ran# and an integral; randint now needs whole numbers and accepts its limits either way round.
- Solve crashed on very small or large numbers (such as Ans = 1e−7, or a system whose solution is tiny).
- Definite integrals that diverge (such as ∫ 1/x² from −1 to 1) showed "Infinity×10^NaN"; they now say the integral can't be evaluated.
- The integral's "Checked" note appeared even when no point had been checked.
- Systems with no single solution showed garbage; they now say so.
- The Solve variable box could show a letter that wasn't the one being used.
- Statistics: trailing commas invented a second column of data.
- Windows: the About tab's links to noelchan127.github.io did nothing.
- sec, csc and cot now work with complex numbers.
- re, im, arg and conj of a matrix now give a type error instead of a maths error.
- Very large or very small exact fractions (in Matrix) showed NaN, Infinity or 0; they are now shown in powers of ten.
- The sixth graph had the same colour as the first.

### Improvements
- `exp(` can be used in Calculate and Solve.
- Worked derivative steps for sinh⁻¹, cosh⁻¹, tanh⁻¹ and log with a base.
- Keyboard: Caps Lock typing works (COS, ABS), Delete removes the next item, and the Up/Down arrows move between the top and bottom of fractions and limits.
- A "−" minus sign pasted from elsewhere is accepted in Convert, Base-N and the graph window.
- Short desktop windows keep the whole keypad on screen.
- Android: switching the phone between light and dark no longer clears the current calculation and history.
- Screen readers: symbol keys have spoken names, and focus returns to where it was when the menu closes.
- Base-N results no longer look like buttons.
- The website's offline copy keeps its icons up to date.

### Updated components
- Tauri 2.12.7 → 2.13.1
- tauri-build 2.7.6 → 2.8.1
- Tauri CLI (@tauri-apps/cli) 2.12.6 → 2.13.1
- Other Rust libraries in the Windows app updated within their versions (378 instead of 433)
