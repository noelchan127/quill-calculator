## What's new in 1.3.0

### New
- **Sideways layout for phones.** Hold the phone sideways and the whole keypad sits beside the display, graph or solver, with nothing cut off. Graphs use the full height, Solve shows the answer and steps next to your input, and the menu's tabs run down the side.
- **Android: Back closes what's open first:** the menu, the graph's Window box or the keypad. It leaves the app only when nothing is open.

### Maths fixes
- **Integrals that are infinite or never settle** (such as ∫ 1/x from 0 to 1, or ∫ sin(x) to ∞) showed a wrong number; they now say there is no reliable answer. An integral that runs outside where its function is defined gives a maths error.
- **Slopes at a point** were wrong for very large or very small x, and corners, jumps and gaps (such as |x| at 0) were given a slope they don't have.
- **Equations:** no more false solutions (eˣ = 0, tanh x = 1). Solutions are found between −10¹² and 10¹² (it was ±600 000), as are tiny ones, close pairs, and ones at the very edge of where a function is defined. An equation that is true over a whole range, such as |x| = x, now says so.
- **Solve:** an integral formula that fails its check is no longer shown (it used to appear with a warning). Some simple derivatives, such as 1/(x+3) + 4/(x+1), no longer fail. The smaller solution of quadratics such as x² − 1000000x + 1 = 0 keeps its digits.
- Limits that grow without end, such as eˣ/x² as x → ∞, now give ∞.

### Other fixes and improvements
- Graphs keep their shape when you turn the phone or open the keypad.
- Limits typed in the graph's Window box no longer shift when the phone's keyboard opens or closes.
- The calculator's keypad makes way when you tap a number or text box, and closes on the Matrix and Geometry tools.
- The Window box and the keypad no longer cover each other on phones.
- Tapped boxes and newly added functions scroll into view.
- Deleting the last function while the keypad is open closes the keypad.
- Rows that scroll sideways fade at the edge when there is more to see.
- Pinch-zooming and typing a function redraw the graph less often.
- Android 9 and later: the strip beside the camera cutout matches the app's colour. Android 10 and later: no tint behind a three-button navigation bar.

### Updated components
- Fonts: IBM Plex Sans (@fontsource/ibm-plex-sans) 5.3.0 → 5.3.1, STIX Two Text (@fontsource/stix-two-text) 5.3.0 → 5.3.1
- Android Gradle Plugin 8.7.3 → 8.13.2
- Gradle 8.14.3 → 8.14.9
