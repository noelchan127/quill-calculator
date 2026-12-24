## What's new in 1.4.0

### New
- **Pairs of equations that aren't straight lines.** Solve now finds every real solution of two equations such as x² + y² = 25, x − y = 1, checks each one in both equations, and shows steps when one equation can be rearranged directly. It used to give only one solution, or none.
- **Extra keys on phones.** Small −, / and space keys appear beside the number pad where they are useful, so negative numbers, fractions (3/4) and mixed numbers (1 1/2) can be typed in the Matrix and Geometry boxes, and minus signs in Convert and the graph's Window box.
- **Worked steps** for derivatives of roots and logarithms whose index or base contains x.

### Maths fixes
- **Equations whose answer is 0**, such as x + 70 = 70, said "true for a range of x". They now give x = 0.
- ln(eˣ) = x listed made-up solutions; it now says it is true for every x. Equations with rounding functions, such as floor(x) = x, no longer miss solutions.
- A minus sign typed in the whole-number box of a mixed number gave the wrong value: −1½ was read as −0.5.
- A logarithm to base 0 gave 0; it is now a maths error.
- Dividing by very large or very small complex numbers gave an error or 0.
- The inverse of a matrix with very small entries, and the lcm of very large numbers, gave an error.
- sec, csc and cot show exact roots: sec 45° = √2.
- ENG format and degrees, minutes and seconds display extreme values correctly.
- Integrals look tidier: ∫ 1/√(1 − x²) gives sin⁻¹(x), not sin⁻¹(x/1)/1. An integral with no real values no longer shows a formula with i.

### Other fixes and improvements
- **Typing on a computer keyboard:** sqrt(…) and abs(…) can hold functions, powers and fractions, and brackets close properly around a fraction, as in sin(1/2). These used to give a syntax error.
- Very slow functions no longer freeze the graph.
- Convert and the graph's Window box no longer read 1,5 as 1.
- "Send to calculator" is not offered for results with functions the calculator doesn't have, such as Si(x).
- e and i can no longer be left in Solve's variable box, where they had no effect.
- Website: the browser's toolbar colour matches light or dark.
- Android: the app now targets Android 16. It still runs on Android 7.0 and later.

### Updated components
- AndroidX Core 1.13.1 → 1.20.0
- AndroidX WebKit 1.12.1 → 1.18.0
- Android Gradle Plugin 8.13.2 → 9.5.3
- Gradle 8.14.9 → 9.9.4
