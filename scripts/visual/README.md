# Visual tooling

Needs `npm run dev` running and Chrome installed (`CHROME_PATH` to override). Output goes to `.visual/`.

| Command | What it does |
| --- | --- |
| `npm run shot -- --theme dark --times still,30,70 --clip sculpture --dsf 2` | Hero screenshots, combined into one sheet |
| `npm run shot -- --theme dark --view desktop,tablet,mobile` | Layout at several sizes |
| `npm run shot -- --theme dark --scroll 0,300,600` / `--cursor 0.8,0.3` | Scroll and pointer behaviour |
| `npm run visual:check` | Theme switching, pause, reduced motion, mobile, no-WebGL: PASS/FAIL lines |
| `npm run tour -- --theme dark --view mobile --only work,contact` | Every section of the home page on one sheet |
| `npm run scroll` | Dark: is the structure locked to the text, and frame times on the real GPU |
| `npm run curtain` | Film the loading curtain on first load and across theme switches |
| `npm run stills` | Re-render Dark's environment stills (shown on phones and without WebGL) |
| `npm run poster -- --theme light --name counterpoise` | Re-render a theme's poster images |
| `npm run plates` (`-- --only vault`) | Re-render the stills of Spider-Verse's drawings (shown without WebGL) |
| `npm run text:check -- --theme spider --view mobile,tablet --path /` | Find text that is cut off, covered or off the screen |
| `npm run check` | Types and lint |
