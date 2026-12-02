# The Walk: Hand-Drawn Portfolio Build Spec

Nov 30, 2026 · @Amal Raj A

## Overview

Build a one-page personal portfolio told as a hand-drawn walk: a single ink character walks through five drawn places as the visitor scrolls, and every place is one section of the portfolio.

**The core idea: the red thread.** The character, the Walker, wears a long red scarf. The tail of that scarf is a red line that never ends: it trails behind the Walker, draws the path ahead, ties the scenes together, and at the end flies off as a paper plane carrying the contact link. Everything else on the page is black ink on warm paper. The red thread is the only colour and the site's signature.

**Two techniques carry the whole site.**

1. **The walk.** Vertical scroll is converted into the Walker moving left to right through a long, horizontally panning world. The ground line draws itself just ahead of the Walker.
2. **One line.** Scene objects are drawn as continuous single strokes, so they draw in, morph, and unwind instead of fading. Transitions between scenes are the ground line lifting into the next object and flattening back.

**Goals**

- Memorable within five seconds: a visitor should remember "the one with the walking person and the red scarf".
- Minimal and calm: paper, ink, one red, a lot of empty space, slow easing.
- Drawings that feel illustrated and crafted, not stick figures, but never busy: contour lines plus a few solid black shapes.
- Fast and accessible: real HTML text, a plain view, reduced-motion support, 60 fps on a mid-range laptop.

**Non-goals**

- No 3D, WebGL, or physics.
- No colourful screenshots in the main flow; project images are shown as ink duotones until opened.
- No CMS. Content lives in one typed content file.
- No sound in v1 (an optional pencil-scratch toggle can come later).

## Art direction

The style is **contour ink with solid shadows**: confident single-weight outlines, a few areas of solid black, and long flat cast shadows. Think editorial illustration, not doodles and not stick figures.

### Drawing rules

1. **One line weight** for contours: 1.75 px at 1440 px viewport width, scaled with the stage. Round caps and joins.
2. **Solid black only on 10 to 20% of any drawing**: hair, trousers, a coat lining, the inside of a window. This is what lifts drawings above simple line art.
3. **Cast shadows** are flat shapes in ink at 12% opacity, all falling to the lower right from one low sun. They anchor objects to the ground and nod to the Isomania references.
4. **Hatching** only for depth inside objects (under a stair tread, the awning's underside): 4 to 6 parallel strokes at 45 degrees, never cross-hatched.
5. **Slight imperfection**: lines overshoot corners by 2 to 4 px and are never perfectly straight. A subtle "boil" filter (see Motion) makes them quiver.
6. **No outlines around the page or panels.** The paper is the frame.
7. **Red appears only on the thread system**: the scarf, its trailing line, the pen-tip dot, hover states and the progress marker.

### The Walker

The Walker is the visitor's guide and the owner's avatar. Not a stick man: a tall, slightly elongated figure, about 7.5 heads tall, drawn in contour.

| Part | Treatment |
| --- | --- |
| Head | Simple oval, hair as one solid black shape with a soft fringe. Face: a nose line and one eye dot in profile; no mouth. |
| Coat | Long, oversized, knee-length, open; contour only, with 2 to 3 fold lines. The sleeves are slightly too long. |
| Trousers | Solid black, straight, cropped at the ankle. |
| Shoes | White sneakers in contour, the one bright shape near the ground. |
| Scarf | Red (#C4553F), wrapped once, the long tail blowing back. The tail's end becomes the red thread. |
| Props | Changes per chapter: a book, a lantern, a market apron, a paper plane. |
| Personality | Unhurried, curious. Pauses to look at things. Never runs. |

The Walker is the only character on the page. Scenes have no other people; small life comes from objects (a cat, birds, steam, leaves).

### Palette

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | #F1EDE6 | Page background |
| `--paper-deep` | #E7E1D6 | Faint ground band, cards |
| `--ink` | #1B1B1B | Lines, solid shapes, headings |
| `--ink-soft` | #5E5A53 | Body text, secondary lines |
| `--ink-faint` | rgba(27,27,27,0.12) | Cast shadows, rules |
| `--thread` | #C4553F | The red thread only |

Dark mode is optional and later: paper #161513, ink #ECE6DA, thread stays red.

### Typography

| Role | Font | Size (desktop) | Notes |
| --- | --- | --- | --- |
| Display | Instrument Serif | 64 to 96 px | Name, chapter titles; italic for one word per title |
| Chapter label | Instrument Serif caps | 12 px, letter-spacing 0.3em | "CHAPTER III" |
| Body | Newsreader | 18 px / 1.65 | Paragraphs, max 52 characters per line |
| Details | JetBrains Mono | 12 px | Dates, tags, links, the stop counter |
| Notes | Caveat | 20 px, red | Only for 1 to 2 margin notes on the whole site |

All fonts are free on Google Fonts. Self-host them with `font-display: swap`.

### Paper texture

A tiled 256 px grain PNG at 6% opacity over the paper colour, fixed to the viewport so it does not scroll with the world.

## Story map

The visitor scrolls one continuous walk: flat ground for the intro and about, a climb up the staircase for experience, then down to the street for projects and out to the pier for contact.

&#91;embedded content: the walk route · 5 stops\]

The Walker never leaves the line: each scene grows out of the ground line and stays drawn once passed, so scrolling back shows the whole journey.

## Chapter specs

Each chapter has a scene, the Walker's action, the content it holds, and its animation beats. Beats are listed in the order they play as the visitor scrolls through the chapter.

### I. Hello: the Walker

**Scene.** Blank paper. Nothing but a red dot, centre-left, breathing slowly (scale 1 to 1.15, 2.4 s loop) while fonts and SVGs load.

**Walker.** Large, about 62% of viewport height, standing three-quarter view, both hands in his trouser pockets, a small red paper plane looping around him.

**Content.**

- Chapter label: `CHAPTER I`
- Display: "Hi, I'm *Name*." (the name in italic)
- One line: what you do, max 12 words.
- Mono hint at bottom centre: `scroll to walk ↓`

**Beats.**

1. Load complete: the red dot folds into a small red paper plane and flies in on a looping path, drawing a red line behind it; that line fades away. (He wears no scarf in the portrait.)
2. The plane draws him: it scribbles down over where he stands, head to shoes (2 s), and he appears wherever it has passed, as if the thread draws him onto the paper. From his shoes it peels away into a free flight of long smooth loops above him, with a fading red trail, staying on screen, until the visitor scrolls.
3. Text appears line by line, 120 ms apart, 150 ms after the drawing settles.
4. Idle: the plane loops; eye dot blinks every 4 to 7 s; head turns up to 4 degrees toward the cursor.
5. On first scroll: the camera pulls back. The Walker scales from 62% to 20% of viewport height and turns to profile; as he turns, the paper plane swoops to his neck and becomes the red scarf, its tail the trailing thread (scrolling back up sends it off looping again). The ground line draws out to the right from under the shoes, and the walk begins.

**Detail.** The site opens and ends with the red thread as a paper plane: it circles him here, and flies off with the contact link at the pier.

### II. About: the bench under the tree

**Scene.** A bench under a tree. The tree canopy is one continuous looping line; the trunk is solid black. A street lamp beside it. A cat sleeps under the bench (contour, black tail).

**Walker.** Walks to the bench, sits, crosses legs, opens a book. The book's ribbon bookmark is the red thread.

**Content.**

- Chapter label `CHAPTER II`, title "A place to *sit*."
- About text: 2 short paragraphs, max 90 words total.
- A "Currently" line in mono: `currently: learning x · reading y · building z`
- One red margin note in Caveat, pointing at a phrase with a hand-drawn arrow.

**Beats.**

1. Bench, lamp and tree draw in from the ground line (the ground lifts into the bench legs).
2. Walker sits; text appears.
3. Scrolling within the stop flips the book's pages: each spread shows a tiny ink vignette of one interest (3 spreads, from content).
4. Leaves drop slowly in a loop (one at a time, every 3 s). Hovering the cat makes its tail flick.
5. Leaving: Walker closes the book, stands, walks on. The bench stays drawn.

### III. Experience: the staircase

The centrepiece. The world turns vertical here: the camera pans **up** as the Walker climbs.

**Scene.** A tall zig-zag staircase rising into open sky, drawn in light isometric perspective like the Isomania references. Stair undersides are hatched. Each flight ends in a landing. The staircase has no building around it, just the stairs in the air, which gives it a quiet, surreal feel.

**Walker.** Climbs one step per scroll increment (step cycle synced to treads). Pauses on each landing and turns to look at it.

**Content: experience.** One landing per role, oldest at the bottom, newest at the top, so climbing equals time. Each landing holds:

- A small object on the landing that stands for the role, chosen from a set: desk lamp, laptop, stack of books, potted plant, toolbox, telescope (content field `object`).
- A text card beside the landing: role (serif 28 px), organisation, dates (mono), 2 to 3 lines of what you did.

**Content: skills, the vine.** A climbing vine grows up the staircase railing as the Walker climbs.

- Each leaf is one skill; its name sits beside the leaf in 12 px mono.
- The vine has one branch per skill group (languages, frameworks, tools, design), so related skills cluster.
- Each skill is tied to the landing where you started using it (`since` field), so the vine is only grown as far as your experience goes. Skills literally grow with experience.
- Hovering a leaf traces it in red and shows a tiny note: `used at: Org A, Org B`.
- At the top landing, the vine wraps around the last banister and the red scarf tail is caught on it for a moment.

**Beats.**

1. Ground line rises into the first steps.
2. Per landing: the landing object draws in, the card text appears, the vine grows to that height and its leaves unfurl (scale 0 to 1, rotate from -20 degrees), skill names fade in.
3. Camera pans up with the Walker; earlier landings stay drawn below.
4. At the top: the camera eases back to show the whole staircase and vine for one beat. This is the screenshot moment of the site.
5. Leaving: the Walker steps off the top landing onto a rooftop line that slopes down to the street.

### IV. Projects: the market stall at dusk

**Scene.** A street-market stall: wooden frame, striped awning (stripes drawn as hatching), a counter, a chalkboard sign. Strings run across the stall with project frames clipped on by clothes pegs. A hanging lantern; the scene is slightly darker (paper tint 4% deeper).

**Walker.** Walks behind the counter, ties on an apron and lights the lantern. Stays there as the shopkeeper while the visitor browses.

**Content.** Up to 6 projects, each a hanging frame:

- A hand-drawn frame with a project image inside, shown as an ink duotone (ink on paper) by default.
- A paper tag hanging from the frame with the project number in mono (`no. 03`) and 2 to 3 tech tags.
- Title in serif beneath, one line of description.
- The chalkboard sign works as a filter: `all · web · systems · design` (from tags).
- A link under the counter: `more in the back room →` leads to the full projects index.

**Beats.**

1. Stall frame draws in, then the awning, then the strings, then frames drop onto the strings one by one and swing to rest (damped pendulum, 1.2 s).
2. Idle: frames sway very slightly (±1.5 degrees, staggered).
3. Hover a frame: it lifts 6 px, the red thread traces its outline, the image goes from duotone to full colour (400 ms).
4. Click: the frame scales up to fill the viewport (shared-element view transition) and opens the project page.
5. Back from a project page returns to the stall at the same scroll position, the frame flying back to its peg.

**Project page.** Paper background, the same type system, no walk. Layout: chapter-style label `PROJECT 03`, title, one-paragraph summary, a meta row (role, year, stack, links in mono), then images and short sections (problem, approach, result). A small drawing of the Walker in the corner holds a sign `← back to the stall`.

### V. Contact: the pier

**Scene.** The street ends at the sea. A wooden pier drawn with hatched planks stretches out; a lighthouse sits far away on the horizon, blinking. Water is 3 to 4 long, broken horizontal strokes that drift slowly.

**Walker.** Walks to the end of the pier, sits with legs over the edge, unwinds the scarf.

**Content.**

- Chapter label `CHAPTER V`, title "Write to *me*."
- The email address, large in serif. Click copies it; a red Caveat note `copied!` appears beside it for 1.5 s.
- Links in mono: GitHub, LinkedIn, résumé (PDF), any others.
- One closing line, e.g. "I usually reply within a day."

**Beats.**

1. Pier and water draw in; the lighthouse appears last with its first blink.
2. Walker sits. The scarf thread unwinds from the neck and folds itself into a red paper plane (single-line morph).
3. The plane flies in a curve to the email address and underlines it with its red trail, then glides out of frame toward the lighthouse.
4. Text appears.
5. Footer, small and centred: `drawn by hand, one line at a time · © 2027` and a mono link `walk again ↺`, which rewinds the path (the line undraws back to Chapter I in 1.6 s) and scrolls to top.

### Between chapters

Short transit stretches (about 0.6 viewport widths) keep the walk breathing. Each has one small object on the ground line and nothing else: a puddle with the Walker's reflection, a lamp post, two birds that take off as the Walker passes, a paper boat in a gutter. These are optional in v1 but cheap and add a lot of charm.

## Motion system

All motion comes from one scroll-driven master timeline plus a few independent idle loops. Motion is slow, eased and never bouncy.

### Scroll mapping

- The page has one pinned full-viewport **stage** (`position: sticky`). Below it sits a tall spacer that provides scroll length: about 1000 vh on desktop.
- Smooth scrolling with **Lenis**; GSAP **ScrollTrigger** maps scroll progress 0 to 1 onto the master timeline with `scrub: 1`.
- The world is one large SVG in its own coordinate system (stage viewBox 1600 × 900). The world runs about 14,000 units to the right, and the staircase rises about 2,700 units up.
- The Walker moves along a hidden **walk path** (an SVG path through the whole world, including the stairs). Walker position = `walkPath.getPointAtLength(progress × length)`.
- The **camera** is a transform on the world group that follows the Walker with a soft lag (lerp factor 0.1 per frame), keeping the Walker at 35% from the left (horizontal stretches) or 60% from the top (stairs).

| Segment | Share of scroll | Notes |
| --- | --- | --- |
| I. Hello | 8% | Includes the pull-back from portrait to walk |
| Transit | 4% | Puddle |
| II. About | 14% | Book page flips inside |
| Transit | 4% | Birds |
| III. Experience | 30% | Vertical climb, about 4% per landing |
| Transit | 4% | Rooftop slope down |
| IV. Projects | 22% | Long rest so people can browse |
| Transit | 2% | Paper boat |
| V. Contact | 12% | Ends at the pier |

Scroll weights live in config so they can be tuned without touching scenes.

**Rest points and snapping.** Every chapter has a rest label where its scene is fully composed. When scrolling stops for 300 ms near a rest point (within 3% of progress), ScrollTrigger snaps to it over 600 ms. Never snap during transits.

### Walker animation

- **Walk cycle:** 8 hand-drawn frames swapped by distance travelled, not time: `frame = floor(distance / stride × 8) mod 8`, stride = 140 units. Frames swap discretely, with no tweening, for a flip-book feel.
- **Climb cycle:** 6 frames, one cycle per two treads.
- **Idle:** when scroll velocity stays near zero for 250 ms, switch to the idle pose (weight shift, scarf sway). Resume the cycle on the next scroll.
- **Direction:** scrolling up plays the walk backwards; the Walker turns around (mirror) after 400 ms of reverse scrolling.
- **Scene poses** (sitting, reading, apron, sitting on the pier) are separate drawings cross-swapped with a 150 ms line morph.

### The red thread

- The scarf tail is a short rope: 24 points simulated with simple Verlet physics, pinned at the neck, with gravity and a wind force opposite to movement.
- Drawn as one red path through the points; the last 30% fades out.
- At chapter moments the thread leaves the rope sim and becomes a scripted path (the bookmark, the banister wrap, the paper plane), then returns.

### Line drawing and morphing

- Draw-ins use GSAP **DrawSVGPlugin** (`0% → 100%`), always from the point nearest the ground line or the previous object, so lines seem to come from somewhere.
- Shape changes use GSAP **MorphSVGPlugin** between single-stroke paths with matched start points.
- Solid fills appear after their contour finishes: a 200 ms clip-path wipe in the drawing direction.
- Undraw (leaving a scene) is never used on scenes already passed; they stay drawn. Undraw is used only for the "walk again" rewind.

### The boil

A subtle hand-drawn quiver on all world line art (never on HTML text):

- SVG filter: `feTurbulence` (baseFrequency 0.02, 2 octaves) into `feDisplacementMap` (scale 1.2).
- Swap between 3 seeds every 125 ms (8 fps).
- Off when `prefers-reduced-motion` is set, when the tab is hidden, and when measured frame rate drops below 45 fps for 2 s.

### Easing and timing

| Use | Ease | Duration |
| --- | --- | --- |
| Line draw-in | `power1.inOut` | 0.6 to 1.8 s by length (about 900 units/s) |
| Fill wipe | `power2.out` | 200 ms |
| Text line reveal | `power3.out`, 12 px rise + opacity | 500 ms, 120 ms stagger |
| Hover lift / trace | `power2.out` | 300 to 400 ms |
| Snap to rest | `power2.inOut` | 600 ms |
| Frame pendulum | custom damped sine | 1.2 s |

For scroll-scrubbed beats, durations are relative positions on the master timeline; the table applies to triggered beats.

### Idle loops

Only scenes within 1.5 viewports of the camera run their loops (paused otherwise). The list: scarf sway, blink, falling leaves, cat tail (on hover), lantern flicker (opacity 0.9 to 1), frame sway, water drift, lighthouse blink (every 4 s).

## Layout, responsive and the plain view

Every chapter rest point must look like a composed page: drawing on one side, text on the side the Walker is walking toward, and at least 30% of the viewport left empty.

### Fixed chrome (HTML, above the stage)

- **Top left:** name in Instrument Serif italic, 16 px. Click = back to Chapter I.
- **Top right:** `skip the walk →` in mono, linking to the plain view, and the stop counter `iii / v`.
- **Bottom:** the progress line, a 1 px rule across the width with stop names under it in 11 px italic serif (`hello · bench · stairs · stall · pier`). A red dot rides the line at the current progress. Clicking a stop name scrolls there (Lenis `scrollTo`, 1.6 s).
- **Cursor (pointer devices only):** a 6 px ink dot that leaves a faint pencil trail (last 20 positions, fading over 1 s). It turns red over interactive things.

### Text blocks

- Chapter text is real HTML positioned over the stage, never SVG text, so it is selectable, searchable and readable by screen readers.
- Text blocks are anchored to their scene's rest point and fade in and out with it.
- Max width 440 px, left-aligned, with 64 px or more between text and drawing.

### Breakpoints

| Viewport | Behaviour |
| --- | --- |
| ≥ 1200 px | Full layout as specified. Stage 16:9, letterboxed with paper if needed. |
| 768 to 1199 px | Same walk; Walker and scenes scale to 85%; text blocks narrow to 360 px. |
| < 768 px | **Vertical walk.** The path winds down the screen in gentle S-curves; scrolling down walks the Walker down. Scenes stack, text sits below each scene at full width with 24 px margins. The staircase climbs up as normal (the camera moves up), then the path continues down. |
| Touch devices | No cursor trail; hovers become taps (first tap = hover state, second = open). |

### The editorial view (`/plain`)

The `skip the walk →` page. It is two things at once: an editorial, magazine-like portrait of the owner for people who prefer to read, and the site's accessible, no-motion fallback. Same content (`site.ts`), same fonts and palette, no walk.

**The idea.** Each part of the story is a *room*: a framed spread on warm paper, cut into a wall and a floor by a few bold ink lines in one-point perspective, with the content set on those planes like a magazine layout, and a small figure of the owner inhabiting the room (leaning on a wall, sitting on an edge, climbing). Calm, generous white space; no busy effects. References: framed editorial spreads with perspective planes and small human figures (Gazzetta, Isomania); taken as a mood, not copied.

**Rules.**

- **Vertical scroll only.** Rooms stack top to bottom; native scrolling, no Lenis, no scroll-jacking, no pinning.
- **Palette: ink, paper and the red thread only.** Planes are paper, `--paper-deep`, or solid ink (with paper-coloured text on them). Red is reserved for small accents: the masthead disc, one round badge per room, link underlines, and the thread itself. No new colours.
- **Figures: mostly the line-art Walker, once a real photo.** Rooms use the existing traced Walker frames (`idle`, `sit-read`, `climb-*`, `apron`, `sit-pier`), shown still. The intro room uses one black-and-white cut-out photo of the owner (transparent PNG, converted to ink-on-paper duotone at build), as the collage figure.
- **Works with no JavaScript.** Everything is real HTML and CSS; the layout and every word render without scripts. Motion is a thin layer added only when JS runs and reduced motion is off.

**The frame.** Each room sits inside a 1.5 px ink border inset 24 px from the viewport (12 px on phones), rooms separated by 48 px of paper. A room is at least 100svh tall on desktop and grows with its content; on phones it is as tall as its content.

**Perspective lines.** Drawn as one inline SVG per room (`aria-hidden`), 2 px ink, from a vanishing point set per room. Planes are SVG polygons behind the HTML, so text is never inside the SVG. On phones each room keeps a single diagonal.

**Typography (on this page).**

| Role | Font | Size (desktop) | Notes |
| --- | --- | --- | --- |
| Masthead | Instrument Serif caps | 18 px, letter-spacing 0.06em | "AMAL RAJ" over a red disc, top left of the first room |
| Headline | Instrument Serif caps | 56 to 96 px, line-height 0.95 | One per room, short (2 to 5 words); a 2 px ink rule under it, 56 px wide |
| Quote | Newsreader italic | 17 px | One short quoted line under the headline |
| Body | Newsreader | 16 px / 1.6, justified with hyphenation | In one or two columns of 30 to 38 characters per line; the first paragraph of a room has a 3-line drop cap in Instrument Serif |
| Details | JetBrains Mono | 11 px | Dates, tags, `see more`, the room index |

**Navigation details.** Top right of the first room: a small round dial (ink circle with a hand) that opens a list of room links (`hello · about · experience · projects · contact`); without JS it is a plain anchor list. Links read `see more` with a circled arrow. Bottom of the last room: `take the walk instead →`.

**The rooms.**

1. **Hello.** Masthead top left. Headline "HI, I'M AMAL RAJ" (from `site.name`), the tagline as the quoted line, two or three sentences of introduction, and `take the walk →`. The floor line runs out from the bottom-left corner; the owner's cut-out photo leans against the wall on it. A small red paper plane, drawn as a line, sits in the margin.
2. **About.** One large wall plane in solid ink with paper-coloured text: the about paragraphs in two columns with a drop cap, the "currently" line in mono, a short pull quote set large in the margin. The line-art Walker sits on the floor edge reading (`sit-read`).
3. **Experience.** A rising staircase of boxes drawn in perspective, one box per role in `experience`, oldest at the bottom: each box face carries the role, organisation and dates, and its two lines in small type; faces alternate paper and ink. The Walker climbs between two boxes (`climb-*`). Skills sit in a narrow mono index column beside the stairs, grouped as in `site.ts`. Adding a role adds a box.
4. **Projects.** A corridor: two walls meeting at a corner, with the featured projects hung as framed panels (duotone image, title in caps, one line, tags in mono, `see more` to `/work/<slug>`), two per row on desktop. Hover: the panel lifts 4 px and its image goes to full colour (as on the stall). The Walker stands at the counter in the apron (`apron`) at the corridor's end.
5. **Contact.** A small last room: headline "WRITE TO ME.", the email set large with a red underline, the social links in mono, and the red paper plane as a line drawing heading out of the frame. The Walker sits on the floor's edge, legs over it (`sit-pier`). Footer: `take the walk instead →`, © line.

**Motion (when JS is on and motion is allowed).** One small module (under 3 KB) with an IntersectionObserver; each room plays once when 25% of it is in view:

1. Its perspective lines draw in from the vanishing point outward (700 ms, ease-out).
2. Its planes settle into place: a 16 px slide along their line plus a fade (600 ms, ease-out, 80 ms apart).
3. Its text rises line by line (12 px, 500 ms, 60 ms apart).
4. The figure appears last (fade 400 ms).

Hover and focus: links' red underline draws left to right (250 ms); the circled arrow nudges 3 px. Nothing loops, nothing follows the cursor. With reduced motion or no JS, everything is simply there.

**Responsive.** Under 768 px: one column; each room keeps its frame, headline, a single diagonal and its figure (smaller, beside the headline); the experience boxes become a column of stacked cards each offset a little to the right, joined by one diagonal; the projects become a single column of panels.

**Content.** Everything comes from `site.ts`. New fields (all optional, sample values marked `// TODO`): `editorial.intro` (2 to 3 sentences), `editorial.aboutQuote` (the pull quote), `editorial.headlines` (one short caps headline per room), and `editorial.photo` (the cut-out photo's file name in `src/assets/images/`).

**Still a fallback.** This page is also what search engines and link previews see first (meta tags point here for the description), it must score 100 on accessibility, and it must meet the same performance budgets as before. Reading order is the DOM order: headline, quote, body, details, then the figure (decorative, `alt=""`) and the room's SVG (`aria-hidden`).

## Tech stack and architecture

A static Astro site with TypeScript, GSAP and Lenis, deployed to Vercel or Netlify. No framework runtime on the walk page; the walk is vanilla TypeScript modules.

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Astro 5 (static output) | Fast static pages, routes for project pages, built-in view transitions |
| Language | TypeScript, strict | Typed content and scene configs |
| Animation | GSAP 3 with ScrollTrigger, DrawSVGPlugin, MorphSVGPlugin | Scroll scrubbing and line drawing; all GSAP plugins are free to use |
| Smooth scroll | Lenis | Smooth, consistent scroll that ScrollTrigger reads |
| Styling | Plain CSS with custom properties | Small, matches the token tables |
| Images | Astro `<Image>` (AVIF/WebP) | Duotone variants generated at build time |
| Lint/format | ESLint + Prettier |  |
| Deploy | Vercel or Netlify | Static hosting |

### File structure

```
src/
  content/
    site.ts            # all text content, typed (see content model)
    projects/*.md      # one markdown file per project page
  art/
    walker/            # walk-01..08.svg, climb-01..06.svg, idle.svg, sit-read.svg, apron.svg, sit-pier.svg
    scenes/            # hello.svg, bench.svg, stairs.svg, vine.svg, stall.svg, pier.svg, transit-*.svg
    objects/           # landing objects: lamp.svg, laptop.svg, books.svg, plant.svg, toolbox.svg, telescope.svg
  walk/
    main.ts            # boots Lenis, ScrollTrigger, the master timeline
    world.ts           # builds the world SVG, places scenes by config
    camera.ts          # follow + lag
    walker.ts          # cycles, poses, direction
    thread.ts          # Verlet rope + scripted thread paths
    boil.ts            # filter seed swapping, fps guard
    chapters/          # hello.ts, about.ts, experience.ts, projects.ts, contact.ts, transits.ts
    config.ts          # scroll weights, rest points, world positions
  components/          # Chrome.astro, ProgressLine.astro, ChapterText.astro, Cursor.astro
  pages/
    index.astro        # the walk
    plain.astro        # plain view
    work/[slug].astro  # project pages
    work/index.astro   # all projects (the back room)
  styles/              # tokens.css, type.css, global.css
public/
  fonts/  textures/paper-grain.png  resume.pdf
```

### Chapter module contract

Every chapter exports the same shape, so chapters can be built and tested one at a time:

```ts
export interface Chapter {
  id: 'hello' | 'about' | 'experience' | 'projects' | 'contact';
  mount(world: SVGGElement, content: SiteContent): void;   // insert scene SVG, set initial states
  timeline(): gsap.core.Timeline;                          // scroll-scrubbed beats, placed into the master
  idle: { start(): void; stop(): void };                   // loops, toggled by camera distance
  restLabel: string;                                       // snap target on the master timeline
}
```

### Content model

All copy lives in `src/content/site.ts`. Scenes read from it; no text is hard-coded in SVG.

```ts
export const site: SiteContent = {
  name: 'Your Name',
  tagline: 'Developer who likes quiet interfaces and loud ideas.',
  about: {
    title: 'A place to sit.',
    paragraphs: ['...', '...'],
    currently: ['learning x', 'reading y', 'building z'],
    marginNote: { text: 'yes, really', anchor: 'phrase in the paragraph' },
    bookSpreads: [{ caption: 'photography', art: 'spread-camera' }],
  },
  experience: [
    { role: 'Intern', org: 'Org A', start: '2025-06', end: '2025-08',
      lines: ['...', '...'], object: 'laptop' },
  ],
  skills: [
    { name: 'TypeScript', group: 'languages', since: 0 },   // since = index into experience; -1 = before any role
  ],
  projects: [
    { slug: 'project-one', no: 1, title: '...', line: '...',
      tags: ['web', 'systems'], image: 'project-one.jpg', featured: true },
  ],
  contact: {
    email: 'you@example.com',
    links: [{ label: 'GitHub', href: '...' }, { label: 'LinkedIn', href: '...' }, { label: 'résumé', href: '/resume.pdf' }],
    closing: 'I usually reply within a day.',
  },
};
```

Project pages are markdown with front matter (`title, no, year, role, stack, links, cover`) and sections in the body. Only projects with `featured: true` hang on the stall (max 6).

## Drawing asset pipeline

Claude Code builds the whole site with **placeholder art** that already follows the art direction. The owner then replaces drawings one file at a time with final hand-drawn versions, without touching code.

### How final art is made

1. Sketch on paper or an iPad (Procreate), following the drawing rules.
2. Trace in Figma or Illustrator as **strokes, not filled outlines**: every contour is a centre-line path with stroke 1.75, no fill. Each object should be as few continuous paths as possible (ideally one per object) so draw-ins and morphs work.
3. Draw solid black areas and shadows as separate filled shapes.
4. Export SVG, run SVGO with the project config (keep ids, keep `pathLength`, precision 1).

### SVG conventions (required)

| Element | Convention |
| --- | --- |
| ViewBox | Each scene in world units, origin at its ground point (0,0 = where the ground line meets the scene's left edge) |
| Contour groups | `<g id="line">`: stroked paths, `fill="none"`, `stroke="currentColor"` |
| Solid shapes | `<g id="fill">`: filled with `currentColor` |
| Shadows | `<g id="shadow">`: filled with `currentColor`, opacity set in CSS |
| Hatching | `<g id="hatch">`: stroked, thinner (1.25) |
| Animated parts | `id="anim-<name>"`, e.g. `anim-scarf`, `anim-leaf-1`, `anim-cat-tail`, `anim-frame-3` |
| Draw order | Path order in the file = draw-in order; each path starts at the end nearest the ground or the previous object |
| Morph pairs | Paired paths share a suffix and start point, e.g. `anim-thread-scarf` → `anim-thread-plane` |
| Colour | No hard-coded colours anywhere; red is applied by CSS to `anim-thread-*` and `anim-scarf` |

### Walker frames

- One SVG per frame, identical viewBox (120 × 360, feet at y = 360, centre at x = 60).
- Walk: 8 frames (contact, down, pass, up × 2 legs). Climb: 6 frames. Poses: idle, sit-read, apron, sit-pier, plus the large portrait for Chapter I.
- The scarf is **not** in the frames; it is attached by code at a neck anchor point marked with `<circle id="neck" r="0">`.

### Placeholder art for v1

Claude Code writes placeholder SVGs by hand that obey every convention above and match the style closely enough to judge motion and composition: contour lines, solid black trousers and hair, flat shadows, slight corner overshoot. Placeholders must not be stick figures; the Walker placeholder has a head, hair shape, coat, trousers and shoes as described in Art direction.

## Accessibility and performance

The walk is decoration on top of a fully readable page: everything must work with no animation at all.

### Accessibility

- All content is semantic HTML in document order (h1 name, h2 per chapter, lists for experience, skills and projects). The world SVG is `aria-hidden="true"`.
- A visible-on-focus "Skip the walk" link is the first tab stop; the top-right link stays visible too.
- Keyboard: Tab moves through chapter content in order, and focusing a chapter's content scrolls the walk to its rest point. Arrow keys and Page Up/Down scroll normally.
- `prefers-reduced-motion: reduce`: no pinned walk, no boil, no draw-ins. Each chapter renders as its finished drawing above its text, stacked vertically, like the mobile layout without motion.
- Contrast: body text `--ink-soft` on `--paper` must meet WCAG AA (4.5:1); red is never used for text the user must read, except the copied note.
- Project images have alt text from content; decorative drawings have none.

### Performance budgets

| Metric | Budget |
| --- | --- |
| JS on the walk page (gzip) | ≤ 90 KB including GSAP, plugins and Lenis |
| All SVG art (gzip) | ≤ 250 KB |
| Fonts | ≤ 4 files, subset to Latin, ≤ 120 KB total |
| LCP | ≤ 2.0 s on a mid-range laptop, ≤ 2.8 s on mid-range Android over 4G |
| Frame rate | 60 fps while scrolling on a 2020 MacBook Air; never below 45 fps |
| CLS | 0 |
| Lighthouse | ≥ 90 performance, 100 accessibility, on `/` and `/plain` |

### Techniques

- Load chapters lazily: I and II at start, III to V when the camera is within 2 viewports.
- Only animate `transform` and `opacity` on the camera and Walker; never animate layout.
- Hide scenes more than 2 viewports from the camera (`visibility: hidden`) so they skip painting.
- Apply the boil filter to the visible scene group only.
- Keep total path count per scene under 150; simplify with SVGO.
- Project images: AVIF with WebP fallback, lazy-loaded, duotone variants generated at build time.

## Build milestones

Build in eight milestones (the eighth was added after launch), each ending in something viewable in the browser. Do not start a milestone until the previous one meets its criteria.

| # | Milestone | Done when |
| --- | --- | --- |
| 1 | **Skeleton and plain view.** Astro project, tokens, fonts, paper texture, `site.ts` with sample content, `/plain` fully built, project page template. | `/plain` is complete and looks finished on desktop and mobile; Lighthouse accessibility 100. |
| 2 | **Walk engine.** Pinned stage, Lenis, master timeline, walk path, camera with lag, progress line, stop counter, snapping, a placeholder Walker with the 8-frame cycle on a flat ground line. | Scrolling walks the Walker smoothly end to end at 60 fps; scrolling up walks back and turns him around; snapping lands on 5 rest points. |
| 3 | **Walker and thread.** Final-style placeholder Walker (all frames and poses), Verlet scarf, boil filter with fps guard, cursor trail. | The Walker reads as a drawn character, not a stick figure; the scarf trails naturally when walking and settles when idle. |
| 4 | **Chapters I and II.** Hello intro sequence (dot, thread, scarf, draw-in, pull-back) and the bench scene with book spreads, leaves and cat. | The intro plays once on load in under 4 s and the pull-back is scroll-scrubbed; the bench rest point looks like a composed page. |
| 5 | **Chapter III.** Vertical staircase, landings from `experience`, landing objects, the vine with skills grown by `since`, hover notes, top overview beat. | Adding an experience entry in `site.ts` adds a landing and extends the vine with no code change. |
| 6 | **Chapters IV and V.** Stall with hanging frames, filter sign, duotone hover, shared-element transition to project pages and back; pier, plane morph, copy email, walk-again rewind. Transits. | Clicking a frame opens its page and Back returns to the same spot; the plane underlines the email; rewind returns to Chapter I. |
| 7 | **Responsive, reduced motion, polish.** Vertical walk under 768 px, reduced-motion layout, keyboard flow, performance pass against budgets, meta tags and OG image. | All budgets in Accessibility and performance are met on `/` and `/plain`; the site works with motion off. |
| 8 | **The editorial view.** Rebuild `/plain` as framed perspective rooms (Hello, About, Experience, Projects, Contact) per The editorial view: frame, perspective SVGs, typography, line-art Walker figures, the owner's cut-out photo in Hello, the reveal module, phone layout, the `editorial` content fields. | `/plain` reads as an editorial magazine spread on desktop and phone; works fully with JS off and with reduced motion; adding a role adds a box; Lighthouse 100 accessibility and budgets met. |

After milestone 7, the owner swaps in hand-drawn art per the asset pipeline; no code changes should be needed.

## Kickoff prompt for Claude Code

Export this doc as Markdown, save it in the new repo as `SPEC.md`, then paste the prompt below into Claude Code.

```markdown
You are building my personal portfolio, "The Walk". The full spec is in SPEC.md at the repo root. Read all of it before writing code.

Rules:
- Follow SPEC.md exactly: art direction, chapter beats, motion system, content model, file structure, SVG conventions, budgets.
- Work milestone by milestone (Build milestones section). After each milestone, stop, run the dev server, summarise what to look at, and list any spec decisions you had to make. Wait for my go-ahead before the next milestone.
- All copy comes from src/content/site.ts. Fill it with realistic sample content I will replace; mark every sample value with a // TODO.
- Draw placeholder SVGs yourself following the Drawing asset pipeline section. The Walker must not be a stick figure: head with solid hair shape, long contour coat, solid black trousers, contour sneakers, red scarf attached at the neck anchor.
- Keep the page calm: one ink colour, one red, paper background, slow easing, no bounces, no extra colours or effects that are not in the spec.
- Accessibility and the /plain view are not optional; build /plain first.
- If something in the spec is unclear or impossible, ask me instead of improvising.

Start with milestone 1.
```

**Before handing over, fill in:** your name, tagline, about text, experience entries, skills with `since`, 3 to 6 featured projects with images, email and links. Sample content works for building, but real content changes the composition.
