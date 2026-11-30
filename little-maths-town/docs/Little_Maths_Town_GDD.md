# Little Maths Town
**GAME DESIGN DOCUMENT | v1.0 | Developer handoff**

**A playful little town built one number and shape at a time.**

Target: Kindergarten, approximately ages 4–6 • Single player • Touch-first • Guided + repeatable play

## Product vision
Pip, a small felt rabbit with a tool satchel, is preparing the town for a little festival. The child helps residents count supplies, paint signs, connect paths, match deliveries and make decorations. Every maths action changes something in the world: a lantern lights, a cart rolls, a garden grows or a shop opens. The town keeps the child's creations between visits.

The experience should feel like manipulating toys in a picture-book world, not answering a worksheet in a cartoon frame. There is no speed requirement, no lives, no failed level, and no reading prerequisite. Children can stop at any completed activity or continue into a fresh one.

## Scope at a glance
- **30 chapter slots, 120 designed variants:** 29 worksheet-backed slots (116 variants) and one provisional revision slot (4 variants). K11 duplicates K1; the original Lesson 11 is missing. Keep K11 configurable and mark it provisional in adult tools.
- **8 reusable interaction modules:** Identify, Count, Match, Connect, Create, Paint, Trace/Write and Count Sides. Composite sequences reuse these modules; do not build 30 independent scenes or engines.
- **6 town locations:** Number Garden (K01–05), Lantern Lane (K06–10), Pond Picnic (K11–15), Shape Workshop (K16–20), Kite Hill (K21–25), Festival Square (K26–30).
- **Curriculum boundary:** numeral recognition and formation 1–10, object quantities, order, basic and extended shape recognition/formation, shape sides, colour keys and number-specific quantities 1–5. No addition, subtraction, zero, or numbers above 10 in this release unless separately approved.

## Design pillars
**Purposeful play:** objects are real scene elements, not just answer buttons. **Readable maths:** accurate glyphs, distinct objects and stable counts. **Calm guidance:** short voice prompts, demonstration, unlimited retries. **Authored charm:** consistent toy-like illustration, custom sound and meaningful animations. **Replay without pressure:** new combinations, fixed curricular limits, gentle stopping points.

## Reading guide
Pages 2–4: flow, art and interaction design. Pages 5–10: full worksheet-to-game mapping. Pages 11–15: module logic, generator, data contract, UX and QA. Source references use the accompanying *KG_Maths_Worksheet_Reference_K01-K30.pdf*; its page number equals the K file number. All gameplay, themes and thresholds below are proposed implementation specifications, not claims from the worksheets.

<!-- pagebreak -->
# 01 / The play experience
## One town, two ways to play
**Adventure (default):** Start in Number Garden. Introduce chapters in source order; a chapter opens after the previous chapter's guided activity is completed, even with help. Within a chapter, present one activity at a time. At the end of a short visit, the child can choose to keep exploring or go home. Allow replay of any unlocked chapter. K11 is an optional revision stop, not evidence of the missing lesson; K12 opens after K10 so the missing worksheet never blocks progression.

**Play Again:** A prominent button takes the child into mixed practice using only unlocked chapters. The engine chooses an eligible chapter, activity variant and legal content parameters. Avoid requiring the child to select from 30 textual menus. An adult can directly choose a chapter or reset progress via a guarded adult menu.

## Core loop
1. **Arrive:** Pip or a resident presents a tangible problem: “Can you put four apples in my basket?”
2. **Learn:** On first encounter with a mechanic, show a short hand animation using a separate example, with voice and replay. Then reset to the actual challenge.
3. **Do:** Tap, drag, trace, connect, stamp or paint. Every valid move produces small tactile feedback. Keep all other distractions still.
4. **Resolve:** The object transforms or a resident reacts; explicitly reinforce the maths: “Four apples! One, two, three, four.”
5. **Build:** Place a sticker or a completed item into the town. One reward per unique completed activity instance; retries never remove progress.
6. **Continue:** Present a large next-arrow or return-home button. Auto-select a fresh challenge after the next arrow. A 3–5 activity visit (target 4–8 minutes, flexible) ends at a friendly picnic/rest screen; continuation is optional.

## Example: a child's first visit
Home → Pip waves beside a garden gate → tutorial “Tap the number three” → touch a wooden 3 → number paints itself → count apples into a wagon → match groups to house numbers → the wagon delivers supplies and a garden flag appears → “More play?” or “See my town.”

## Progression and rewards
Show a location on the map with a physical landmark, not 30 locks and stars. Each first completed chapter adds one permanent object to its location (flowers, lanterns, signs, kite, bunting). Replays give the child's work a new colour/style or put a collectible sticker in a scrapbook; no spending, loot boxes, streak loss, leaderboard or daily demand. Show completion separately from independent practice in adult reporting. No celebratory animation should prevent leaving.

<!-- pagebreak -->
# 02 / Art direction: a handmade toy town
## Visual identity
Create a 2D storybook diorama using cut-paper silhouettes, slightly irregular edges, matte painted wood, felt and soft gouache textures. Use a warm, off-white paper ground and distinct foreground/background layers. Characters have simple, expressive faces and consistent proportions; no photorealism, plastic 3D, neon gradients, generic emoji artwork, floating glass cards, repeated confetti or overdecorated dashboards. Keep maths objects crisp and geometrically accurate even when surrounding art is organic.

**Palette:** paper #FFF3D9; ink #293C36; leaf #73A97B; sky #8CC7D6; marigold #F2BA53; tomato #D96B55; lilac #A698CC. Use ink for text/outlines. Challenge paint swatches follow worksheet keys where required; the world palette does not override them. Do not rely on colour alone: paint tools carry their matching number/shape symbol, and feedback uses a visual mark, motion and sound.

## Character and environment direction
**Pip:** small rabbit with round body, two tall ears, moss-green satchel, simple black eyes. Design a model sheet before production: front/three-quarter, consistent size, neutral/curious/encouraging/happy poses and pointing/waving animations. Pip must never cover answers or look disappointed after mistakes. Residents: a duck at the pond, a hedgehog at the workshop, a bird at the festival; keep the cast small and reusable.

**Six locations:** garden = wooden signs and plant beds; lane = string lanterns and a bridge; pond = lily pads and picnic baskets; workshop = shape tiles and tools; hill = kites, mosaic flags and wind; square = festival stalls, a toy horse and nests. Use one scene backdrop per location with modular props and an empty interaction stage; background detail must not look countable.

## Interface and typography
Use large friendly humanist/rounded sans lettering with distinguishable 6/9, 1/7 and 0/O; use a single approved numeral style for display and tracing (open 4 consistent with the trace path). Number 10 is a two-digit group, not a single glyph path. Use child prompts in sentence case, 3–8 words, approximately 28–36 CSS px at a 1280×720 design size; icons always have accessible labels. Primary targets at least 56×56 CSS px and separated by 12 px at actual viewport size. Avoid UI-heavy cards: primary answer objects sit directly in the scene.

## Audio and motion
Warm human-recorded English narration, gentle wooden clicks, brush swishes, plucked notes and 0.5–1.2 second success actions. Music optional and quiet under speech; mute and replay available. Idle animations stop near countables. Provide reduced motion and no flashing. Use a single motion vocabulary: lift, snap, bounce, reveal, settle. Avoid continuous screen shake and distracting rewards.

<!-- pagebreak -->
# 03 / Teaching and accessibility
## Teaching before testing
A new mechanic opens with an animated finger demonstration. Pip says one action at a time. Let the child hear the number/shape name, see the printed symbol and touch it. Recognition tasks request a spoken target and let the child select/paint it; naming is modelled and the child can repeat aloud. Do not require microphone access or pretend to evaluate speech. When a worksheet includes colouring, deliver the colour-fill action, not only a multiple-choice substitute.

## Feedback ladder (no punishments)
- First incorrect attempt: item gently returns or stays unpainted; Pip says “Let's try another one.” Never use a buzzer, red X or lost reward.
- Second incorrect attempt or 8–12 seconds of idle time: replay the prompt, point toward the relevant group or show how to count; do not move the target. Idle time is an optional hint trigger, not a deadline.
- Third incorrect attempt: demonstrate the solution step-by-step, then allow the child to complete it. Record assisted completion, not independent mastery. Let a child skip or exit at any time; skipping does not count as completion.
- Correct step: short sound, fill/snap and spoken reinforcement. Incorrect taps during narration/animation should not cause duplicate responses or counted attempts. Always allow mute, pause, replay and home.

## Difficulty knobs (within the source range)
**Supported:** demonstration, two answer choices, fewer matching pairs shown at once, guide dots and wide trace paths. **Practise:** three or four choices, independently counted objects, shuffled groups, multi-region painting. **Confident:** five choices or more matched pairs if screen fits; varied arrangement and size, less visible tracing support, more independently attempted actions. Never raise the difficulty by reducing touch target size or timing the child. Use only introduced numerals and shapes; K26–30 must remain fixed to 1–5 respectively.

## Touch and motor accessibility
Tap-to-select then tap destination is equivalent to drag-and-drop; snap to generous drop zones. Connect-the-dots supports tapping successive dots as well as dragging. Trace supports a broad corridor, pauses and multiple strokes. Optional guided step-through helps motor access but is not marked as independent tracing. Include undo/erase for creation and writing. Support mouse, touch, keyboard focus/activation and visible focus, without requiring multitouch or precise gestures. Audio prompts have visible symbols and short text alternatives.

## Learning evidence
Track first independent success, success after hint, guided completion, skipped and free-draw attempted separately. Do not automatically grade a child's spoken naming or unconstrained handwriting. Child-facing reward = participation/completion; adult-facing practice status = evidence by skill. Mastery thresholds are tuning defaults, not developmental diagnoses; confirm them with educator and child playtests.

<!-- pagebreak -->
# 04 / Chapter recipes · Number Garden
**K01–K05 | Worksheet reference pages 1–5.** Each A–D is a designed activity variant, not a new curriculum objective. Choose one per repeat; vary targets/arrangements within the listed bounds. On a first chapter visit, cover the original recognition/quantity or drawing subskills, then rotate variants across replays.

## K01 · Number paint garden
**Source:** Name and colour numerals 1–5. **Modules:** Identify + Paint. **Rule:** select the spoken numeral, then fill it; model its name on success. Targets rotate 1–5.
- A: Paint the numbered garden signs; hear “Find three.” Tap 3 and brush-fill it.
- B: Choose the right wooden numeral for Pip's flowerpot; snap it on and paint it.
- C: Tap matching numbered balloons across shuffled positions; fill them with chosen paint.
- D: Find a number on a toy train carriage after hearing it; colour its sign.

## K02 · Apple basket
**Source:** Count 4 fruit, colour the correct number (1–5), trace numerals 1–5. **Modules:** Count + Paint + Trace. **Rule:** generated count 1–5, exact selection; trace target after each round, cover all five across the guided sequence.
- A: Tap each apple once to count, select and paint the matching numeral, trace it.
- B: Move fruit into a basket one at a time, choose and colour its total, trace it.
- C: Count ducks on stepping stones, select and paint the pond sign, trace it.
- D: Count fixed toy blocks on a shelf, pick and paint the quantity label, trace it.

## K03 · Deliver the numbers
**Source:** Match numerals 3, 5, 4 to picture groups; colour numerals. **Modules:** Match + Paint. **Rule:** three distinct counts {3,4,5}; correct pairs by quantity; colour each matched number.
- A: Connect each wooden number to the matching flower basket.
- B: Drag address tiles onto wagons holding 3, 4 and 5 parcels.
- C: Select a numeral, then tap the corresponding group of shells.
- D: Match numeral tags to animal groups in a shuffled delivery yard.

## K04 · Light the path
**Source:** Connect dots 1–5 in order and colour the candle picture. **Modules:** Connect + Paint. **Rule:** order exactly 1→2→3→4→5; reveal and colour the completed picture.
- A: Finish a lantern outline and paint its body.
- B: Connect five dots to finish a kite outline; colour the kite.
- C: Complete a small sailboat outline, then choose its paint.
- D: Join the numbered edge of a flowerpot; fill the finished pot.

## K05 · Circle garden
**Source:** Draw 5, 4, 3 and 2 circles. **Module:** Create. **Rule:** target from {2,3,4,5}; practise drawing circles with generous guides, then count committed circles; stamping is an accessible alternative, tracked separately.
- A: Draw five circular flower centres; tap Done to check the count.
- B: Draw four circle bubbles in the pond with a guided loop.
- C: Stamp three circular wheels/decorations onto a toy board; optionally draw them.
- D: Draw two circle badges for Pip's satchel; undo if needed.

<!-- pagebreak -->
# 05 / Chapter recipes · Lantern Lane
**K06–K10 | Worksheet reference pages 6–10.** Introduce 6–10 without assuming fluent counting; keep objects stationary and clearly separated. Reuse the same interaction vocabulary as Number Garden.

## K06 · High-number lanterns
**Source:** Name and colour 6–10. **Modules:** Identify + Paint. **Rule:** spoken target in {6,7,8,9,10}; select and fill its glyph.
- A: Find the correct lantern number among shuffled lanterns, then paint it.
- B: Choose a numbered door plaque and colour it to open the shop.
- C: Pick a numeral ticket for Pip's trolley and fill it with a brush.
- D: Tap the spoken number on a row of festival flags; paint the selected flag numeral.

## K07 · Leaf collector
**Source:** Count six leaves, colour correct numeral from 6–10, trace 6–10. **Modules:** Count + Paint + Trace. **Rule:** target 6–10; count/choose/colour/trace; ensure coverage of all five numerals across guided practice.
- A: Count leaves on a table by tapping each, paint total, trace.
- B: Move acorns to a tray one by one, paint total, trace.
- C: Count birds perched on a fence; select and paint the label, trace.
- D: Count stones in a static two-row layout, colour the correct sign, trace.

## K08 · Picture path
**Source:** Connect dots 1–10 to complete a heart and colour it. **Modules:** Connect + Paint. **Rule:** precisely 1 through 10; use authored dot paths, then free-colour the reveal.
- A: Complete a heart-shaped festival decoration.
- B: Follow ten dots around a fish's missing outline; paint it.
- C: Join ten dots on a butterfly wing outline, then colour the butterfly.
- D: Finish a moon-shaped lantern using ten ordered dots; fill it.

## K09 · Shell paint shop
**Source:** Colour by number; 6=green, 7=yellow, 8=blue, 9=pink, 10=purple. **Module:** Paint. **Rule:** visible labelled key; correct colour for each numbered region; all regions required. Use exact source key in guided mode and all variants.
- A: Paint a large spiral seashell divided into numbered patches.
- B: Paint numbered kite panels using the key.
- C: Fill a tiled pinwheel's numbered blades; rotate only after completion.
- D: Paint a set of numbered lantern panels, including repeated numbers.

## K10 · Triangle bunting
**Source:** Draw 5, 2, 8 and 4 triangles. **Module:** Create. **Rule:** target {2,4,5,8}; draw/construct triangles with three sides and count unique creations. Stamp access mode is separate evidence.
- A: Draw five triangle flags for a string of bunting.
- B: Construct two triangular roofs with three snapped strokes each.
- C: Draw eight small triangles as tiles; allow ample space or two rows.
- D: Stamp four triangle pennants, then optionally draw one with a guide.

<!-- pagebreak -->
# 06 / Chapter recipes · Pond Picnic
**K11–K15 | Worksheet reference pages 11–15.** K11 is intentionally provisional; all other recipes are grounded in the supplied mathematics page.

## K11 · Number garden revisit [PROVISIONAL]
**Source:** K11.pdf contains the same Lesson 1 page as K01, numbers 1–5. **Modules:** Identify + Paint. **Rule:** optional revision only; do not label it the missing Lesson 11 or count as new learning coverage. Replace config when the correct PDF arrives.
- A: Find the spoken 1–5 numeral on picnic plates, paint its centre number.
- B: Select and colour a number sticker for Pip's picnic basket.
- C: Choose a numeral on a boat after hearing it, then paint the numeral.
- D: Match a spoken numeral to a wooden sign, then brush-fill the sign.

## K12 · Frog pond
**Source:** Count nine frogs, colour correct numeral 6–10, trace 6–10. **Modules:** Count + Paint + Trace. **Rule:** target 6–10; trace all five across guided practice, not only the source example.
- A: Tap each frog once, choose and paint its total, trace the number.
- B: Move frog tokens onto a picnic mat, choose/paint total, trace.
- C: Count lily pads, paint the matching number on a sign, trace.
- D: Count fish parked in clear pond windows, paint the matching numeral, trace.

## K13 · Bowling paint
**Source:** Colour by number; 9=green, 7=blue, 5=red, 3=yellow. **Module:** Paint. **Rule:** use the four-value key, with multiple regions sharing a symbol; only correct fill commits.
- A: Paint numbered bowling pins and ball; roll the ball as a reward.
- B: Fill toy cars with labelled number panels using the same key.
- C: Paint a number mosaic of picnic decorations.
- D: Fill numbered sails on four toy boats, including repeated numbers.

## K14 · Bug delivery
**Source:** Match 6, 7, 8 to insect groups; colour numerals. **Modules:** Match + Paint. **Rule:** exactly one group per distinct count {6,7,8}; colour matched numerals.
- A: Draw connections between numerals and stationary beetle groups.
- B: Drag numbered tags to three bug houses containing matching groups.
- C: Tap the number and then its matching group of leaves.
- D: Match picnic crate numbers to 6, 7 and 8 toy bugs in a shuffled layout.

## K15 · Number parade
**Source:** Name and colour numerals 1–9 (10 not present). **Modules:** Identify + Paint. **Rule:** rotate across 1–9; select spoken target, then colour it.
- A: Find and paint numbers on parade flags.
- B: Tap the matching stall sign and paint its numeral.
- C: Choose numbered buttons for a puppet costume; fill the numeral.
- D: Find the right numbered stepping stone, paint it, and let Pip hop across.

<!-- pagebreak -->
# 07 / Chapter recipes · Shape Workshop
**K16–K20 | Worksheet reference pages 16–20.** Basic shape set: triangle, circle, rectangle, square, oval, star. Use clear prototypical shapes and visually separate a non-square rectangle from a square in exact-picture tasks. Do not teach that a square is never a rectangle.

## K16 · Find and paint shapes
**Source:** Colour and name the six basic shapes. **Modules:** Identify + Paint. **Rule:** spoken shape name, unique intended prototype, select then paint; model naming.
- A: Tap the named wooden tile, then paint it.
- B: Find a shape on a toy house's loose pieces and fill it.
- C: Pick the named cookie cutter, then colour its outline.
- D: Select a shape flag from a shuffled set and paint it.

## K17 · Trace the workshop
**Source:** Trace and name all six basic shapes. **Module:** Trace. **Rule:** trace the actual outline, hear the name, use authored geometry and generous checkpoint tolerance; cover all six in guided practice.
- A: Trace the edge of a circle/oval to make a toy wheel/sign.
- B: Trace a triangle or star outline to make a decoration.
- C: Trace a square or rectangle to cut a window panel.
- D: Trace a shuffled selection from all six on a chalkboard; say each name aloud with Pip.

## K18 · Paint the shape house
**Source:** Rectangle=brown, triangle=orange, square=blue, circle=red, oval=green, star=purple. **Module:** Paint. **Rule:** match each region to the visible shape key. Colour is tied to the symbol, not visual position.
- A: Paint a house and tree with labelled component shapes.
- B: Colour the geometric parts of a toy train using the key.
- C: Paint a mosaic garden sign; repeated squares share blue.
- D: Fill a puppet theatre decoration with all six keyed shapes across a visit.

## K19 · Shape partners
**Source:** Match and name the six basic shapes. **Module:** Match. **Rule:** one-to-one identity match; same prototype across fills/sizes; model the matched name.
- A: Connect shape tiles to their identical silhouettes.
- B: Drag toy shapes into corresponding cut-out sockets.
- C: Tap a shape and then its partner on the workshop shelf.
- D: Pair differently coloured/scaled shapes in two shuffled rows.

## K20 · Draw a shape
**Source:** Draw square, triangle, rectangle, oval, circle and star. **Module:** Create + Trace. **Rule:** speak target; allow independent drawing attempt, optional guides, and model name; do not require a perfect freehand outline.
- A: Draw a square or rectangle on a sketch board for a sign.
- B: Draw a triangle or star to design a kite decoration.
- C: Draw a circle or oval on a toy badge.
- D: Draw any requested shape from the six on a blank workshop canvas, then reveal a comparison outline if requested.

<!-- pagebreak -->
# 08 / Chapter recipes · Kite Hill
**K21–K25 | Worksheet reference pages 21–25.** Extended shape set: heart, diamond (rhombus-like prototype), hexagon, pentagon, octagon, parallelogram (slanted non-rhombus prototype). Use worksheet language and exact-shape matching rather than teaching mutually exclusive geometric categories.

## K21 · Kite shape discovery
**Source:** Colour and name six extended shapes. **Modules:** Identify + Paint. **Rule:** select spoken prototype, colour it, hear name; use 2–3 options on introduction, then vary.
- A: Choose and paint a named kite shape (heart or diamond).
- B: Select and paint polygon stepping stones (pentagon or hexagon).
- C: Find and paint an octagon or slanted parallelogram sign.
- D: Find the named shape from the mixed six and brush-fill it.

## K22 · Trace the wind
**Source:** Trace and name all six extended shapes. **Module:** Trace. **Rule:** actual outline path with checkpoints; cover six across guided practice; name on reveal.
- A: Trace heart and diamond kite outlines.
- B: Trace pentagon and hexagon patterns to make tiles.
- C: Trace an octagon or parallelogram to make a sign/flag.
- D: Follow a randomly chosen outline from the six to reveal a wind decoration.

## K23 · Count the edges
**Source:** Name shapes, count sides, match pentagon→5, octagon→8, hexagon→6. **Modules:** Count Sides + Match. **Rule:** target polygons {pentagon,hexagon,octagon}; count straight edges once each, not vertices; match 5/6/8. Say the shape name.
- A: Tap each side of a polygon to light it; choose the total.
- B: Add a wooden strip to each edge, then attach the number tag.
- C: Connect three polygon signs to their respective side-count numerals.
- D: Trace each straight side in a circuit with marked edges, then pick the quantity.

## K24 · Rainbow paint
**Source:** Heart=red, diamond=orange, pentagon=yellow, parallelogram=green, octagon=blue, hexagon=purple. **Module:** Paint. **Rule:** match labelled regions to the source key, independent of shape of the region itself.
- A: Colour six rainbow bands using the shape marker on each band.
- B: Paint labelled kite tails with the same key.
- C: Fill a shape-symbol mosaic on a festival banner.
- D: Paint six marked hot-air balloon panels; repeated markers reuse their colour.

## K25 · Shape post office
**Source:** Match and name all six extended shapes. **Module:** Match. **Rule:** exact prototype identity, unique pairs; independent of colour; model naming.
- A: Draw lines between pairs of shape stamps.
- B: Drag shape parcels into matching cut-out mail slots.
- C: Tap one tile and its partner from shuffled shapes.
- D: Match smaller symbols to larger versions on festival signs.

<!-- pagebreak -->
# 09 / Chapter recipes · Festival Square
**K26–K30 | Worksheet reference pages 26–30.** Each lesson focuses on one fixed numeral: name and colour it, draw a specified quantity, trace it, then write it. Every A–D is a complete mini-recipe with the four stages below, not four unrelated questions. Keep original A as the first guided context; B–D are designed alternatives.

**Shared modules and rule:** Identify/Paint → Create quantity → Trace → Write attempt. Display/say the fixed numeral, allow colour-fill, ask for the exact number of placements or drawn items, trace the numeral with broad guidance, then offer a blank writing area with baseline. A stamp/drag alternative supports the quantity objective but is tracked separately from drawing. Freehand writing is a practice attempt, not automatically scored as correct; offer a sample overlay and retry.

## K26 · Number 1
**Source:** Name and colour 1; draw one collar on the cat; trace and write 1. **Fixed target:** 1.
- A: Draw one collar on a friendly illustrated cat; trace and write 1.
- B: Put one hat on Pip, then trace and write 1.
- C: Draw one flower in a pot, then trace and write 1.
- D: Stamp one bell onto a festival door, then trace and write 1.

## K27 · Number 2
**Source:** Name and colour 2; draw two eyes on a face; trace and write 2. **Fixed target:** 2.
- A: Draw/place two eyes on a puppet face; trace and write 2.
- B: Draw two wheels for a toy bicycle; trace and write 2.
- C: Place two boots beside Pip; trace and write 2.
- D: Stamp two leaves on a branch; trace and write 2.

## K28 · Number 3
**Source:** Name and colour 3; draw three people in the house; trace and write 3. **Fixed target:** 3.
- A: Draw or place three people inside a toy house; trace and write 3.
- B: Draw three balloons on a festival poster; trace and write 3.
- C: Place three ducklings by a pond; trace and write 3.
- D: Stamp three flowers onto a festival banner; trace and write 3.

## K29 · Number 4
**Source:** Name and colour 4; draw four legs on the horse; trace and write 4. **Fixed target:** 4.
- A: Add/draw four legs to a toy horse model; trace and write 4.
- B: Add four wheels to a wagon (four visible sockets); trace and write 4.
- C: Draw four candles on a toy cake; trace and write 4.
- D: Stamp four windows on a shopfront; trace and write 4.

## K30 · Number 5
**Source:** Name and colour 5; draw five eggs in a nest; trace and write 5. **Fixed target:** 5.
- A: Draw/place five eggs inside a nest; trace and write 5.
- B: Draw five spots on a ladybird decoration; trace and write 5.
- C: Place five apples in a basket; trace and write 5.
- D: Stamp five flags onto the festival banner; trace and write 5.

<!-- pagebreak -->
# 10 / Reusable gameplay modules
**Build once; configure many times.** Module props carry the objective, allowed domain, art pack, input mode, voice prompts, hint strategy and expected answer. Modules must expose the same lifecycle and return completion evidence; the scene shell handles navigation and rewards.

## M1 · Identify | name and recognise
Play a target audio prompt; show 2–5 unique numerals or canonical shape tokens; shuffle their positions. Accept only the requested token ID. If a paint step follows, fill the selected token and speak its name. Do not score spoken repetition.

## M2 · Count | one-to-one correspondence
Generate exactly N object IDs at non-overlapping positions. Tap marks an object once and speaks the next count; repeat taps do not increment. Drag moves the same ID between source and container; undo updates count. Present unique number choices, exactly one equals N. Assess the selected total, not just whether the child tapped all objects. Hide unrelated countables.

## M3 · Match | quantities, shapes, sides
Generate source and destination arrays with unique IDs and an explicit one-to-one answer map. Accept tap-tap, drag or line connection. Correct pairs lock and are removed from active choices; wrong attempts return without corrupting other pairs. Complete when all required pairs are locked. Voice names the matched value/shape.

## M4 · Connect | number sequence
Use authored dot-path assets with precisely 5 or 10 labelled nodes. Start at 1, accept only the next node in sequence, draw a permanent line segment, and reveal the underlying illustration on the final node. Never shuffle numbers on an existing path; choose a different authored path or mirror its geometry while preserving order and readable labels.

## M5 · Create | draw, construct, place or stamp
A target count and/or shape is explicit. Drawing: guide loops or straight edges, commit a child-created item via a generous closed-path/segment checkpoint, and count only committed items; reject duplicates and allow erase. Stamps/placements use unique item IDs and snap slots. Done checks exact count; excess can be undone. Unguided free drawing is a practice attempt, not reliable shape recognition. Keep guided, stamp and free-draw evidence distinct.

## M6 · Paint | colour or keyed region fill
SVG scene exposes closed non-overlapping clickable region IDs and a target key (when required). Tools show swatch plus number/shape marker. For a keyed task, commit only the correct swatch; all required regions must be filled. Free colouring commits any chosen swatch. Never infer the key from pixels or background art.

## M7 · Trace/Write | shape and numeral formation
Authored stroke paths with direction, start markers and sampled checkpoints. Allow multiple strokes/lifts; track ordered coverage inside a generous corridor. Provide undo, repeat and guided completion. For 10, complete 1 then 0 as two glyphs. Blank writing mode records attempt only and offers a guide on request; no opaque handwriting scoring.

## M8 · Count Sides | polygon edges
Store polygon vertices in order, derive straight edge IDs, mark each edge at most once. Voice count and highlight the whole edge, not the vertex. Accept the true side count and/or pair mapping. K23 only uses 5/6/8-sided prototypes.

<!-- pagebreak -->
# 11 / Endless content and difficulty
## Generation: authored variations, procedural instances
Do not call a generative AI service at runtime to invent questions. Use 30 chapter configs, four authored variants per config, validated art packs and a seeded PRNG. A variant defines a scene, mechanic(s), legal target domain, interaction mode and prompt template. An instance changes target, object arrangement, answer positions, colours (only for free paint), or pre-authored path/region layout. Fixed source key and chapter-specific number targets never change. Finite content may eventually repeat; endless means no final stop, not infinitely unique questions.

## Scheduler rules
- Adventure: first visit uses A or a configured tutorial variant, then remaining required target/subskill coverage is prioritised. The child may progress after guided completion; unpractised targets remain queued for future visits, not marked mastered.
- Play Again: choose only unlocked chapters (exclude provisional K11 by default); choose eligible variant least recently played, weighted by weak or unseen targets. Default selection weights: 50% weak/due, 30% fresh/underrepresented, 20% confident review; if any pool is empty, renormalise across the rest.
- Avoid the last 3 instance signatures and immediate repetition of a module when alternatives exist. Signature = chapter + variant + target + scene/path + arrangement + choice order. For a small fixed pool, relax recency only after exhausting legal instances. Never relax curriculum constraints.
- Difficulty per skill and target domain: after 3 independent successes among the last 4 valid attempts, increase one support level; after 2 consecutive incorrect/assisted attempts, increase support. Skip and freehand attempts without scored evidence do not change mastery. Keep minimum target sizes and legal content bounds at every level.
- Count/trace and number-focus sequences are atomic chapter activities with persisted substep state. A repeat can select a fresh instance after completion. If a child leaves, resume the same seed and progress, not a new random answer. Never penalise exit.

## Generator pseudocode
```text
pool = eligibleChapters(unlocked, mode, assignedChapter)
chapter = weightedPick(pool, progress, dueTargets, seed)
variant = pickLeastRecent(chapter.variants, recentHistory)
target = pickWithin(chapter.allowedDomain, coverage, seed)
instance = instantiate(variant, target, supportLevel, seed)
assert validateDomainAndAssets(instance)
if recentSignature(instance): reroll within bounded attempts
if no legal fresh instance: reuse oldest valid instance
persist(instance, seed, stage=0) before interaction
```

## Non-negotiable validation
Exactly one correct answer in selection tasks; matching pairs bijective; object count equals target; no overlap or offscreen targets; ordered dots contiguous; required regions use legal keys; SVG paths/edges exist; fixed number focus cannot mutate. Fail content validation before display; fall back to a prevalidated instance in the same chapter, log error in adult/developer tools. Never show malformed content to a child.

<!-- pagebreak -->
# 12 / Developer architecture and content contract
## Implementation direction
Recommended baseline: responsive HTML5 game (TypeScript + a 2D scene renderer or existing game framework), mobile/tablet touch-first with mouse support. Use SVG for accurate interactive shapes and paint regions, canvas or scene sprites for characters and environments, and DOM-accessible controls for navigation and prompts. If integrated into an existing app, keep the game engine adapter separate from account, analytics and admin APIs. Landscape 1280×720 authoring space; fit to viewport with safe areas and reflow on narrow screens rather than forcing tiny touch targets. Platform choice is a proposal, not a fixed dependency.

## Data model (illustrative JSON, K02 variant A)
```json
{
  "chapterId": "K02", "sourcePage": 2,
  "zoneId": "garden", "status": "verified_source",
  "allowedTargets": [1, 2, 3, 4, 5],
  "coverageTargets": [1, 2, 3, 4, 5],
  "variants": [{
    "id": "K02-A", "sceneId": "apple_basket",
    "objectPool": ["apple"],
    "steps": [
      {"module": "count", "target": "$N", "choiceDomain": "$domain"},
      {"module": "paint", "mode": "free", "regionId": "numeral_$N"},
      {"module": "trace", "pathId": "numeral_$N"}
    ],
    "promptKey": "count_apples", "rewardId": "garden_apple_flag"
  }]
}
```

Runtime instance: `instanceId, chapterId, variantId, seed, target, stageIndex, expectedAnswer, layout, supportLevel, state`. For painting, add `keyMap`, `regionIds`, `regionSymbolById`; for matching, `pairMap`; for connect, `pathId`, `orderedDotIds`; for tracing, `strokePathIds`; for creation, `targetCount`, `targetShape`, `inputMode`. Substitute tokens only after validating allowed values. Production configs must include all A–D variants; example shows one only.

## Shared contracts and persistence
Module API: `mount(instance, onEvent)`, `handleInput`, `showHint(level)`, `serialize`, `restore`, `dispose`. Events: `step_started`, `attempt`, `hint_used`, `step_completed`, `activity_completed`, `activity_skipped`, `session_ended`. Store a versioned local record with unlocked chapters, coverage/evidence by skill/target, recent signatures, town items, audio/accessibility preferences and active instance. Use idempotent reward writes keyed by instance ID. Optional authenticated sync may use existing app infrastructure; no new child identifiers are required for local play. Do not store raw handwriting, voice, personal information or ad identifiers. No ad SDK, external links or purchases in child flow.

<!-- pagebreak -->
# 13 / Screen specifications and interaction acceptance
## Screen 1 · Welcome
Illustrated town with Pip waving, large “Play” button and separate small adult/settings icon. Returning child gets “Continue” as primary. No account prompt or 30-button grid. One tap enters play, audio starts only after interaction where required.

## Screen 2 · Town map
Six illustrated location landmarks on a winding path. Unlocked areas are tappable, current stop gently highlighted. Selecting a landmark shows “Play here” and progress as filled objects. Play Again opens a mixed unlocked stream. Adult menu provides explicit chapter selection.

## Screen 3 · Activity stage (shared shell)
Use the same shell across modules: upper left home/pause; upper centre short spoken and visible instruction; upper right replay audio. Centre 70% reserved for task scene; Pip sits outside hit regions at left or right. Bottom holds contextual tools only (numerals, paint swatches, undo, Done). Show a small 3–5 pebble visit progress trail, not a countdown. Success action stays inside the scene. Reserve Next for completed stages and never hide the home control.

## Screen 4 · Tutorial and help
Overlay one hand demonstration without covering target labels; use a separate sample or reset state. Provide skip/replay and a persistent speaker button. If a child requests help, apply scaffolding without changing the answer or losing input state. Only one prompt plays at a time; replay interrupts prior narration.

## Screen 5 · Town reward and rest
Show the actual item made/placed into the town. Pip says one short acknowledgement. Two equally accessible choices: “Play more” and “Home.” Returning preserves progress. No forced upsell, ranking or infinite autoplay without an intentional continue action at rest.

## Screen 6 · Adult menu
Guard with existing parent/adult gate; show chapter coverage, independent vs assisted practice, skipped tasks, unassessed drawing attempts, reset controls and accessibility settings. K11 visible as provisional with source note. Admin selects chapter range, guided vs mixed play, enabled variants, locale/audio pack and difficulty support. Do not expose unsupported mastery scores.

## Layout examples (interaction placement)
**Counting:** prompt “How many apples?” at top; 4 clearly spaced apples centred; 1–5 large wooden numerals at bottom; no decorative apples elsewhere. After correct choice, replace choices with paint and trace stages. **Paint:** large picture centre; labelled colour tools bottom in source-key order; region markers stay readable until filled. **Tracing:** one large outline centre with guide start, replay voice above, undo/clear below; no other controls inside drawing zone.

<!-- pagebreak -->
# 14 / Production, testing and launch criteria
## Build order
1. Vertical slice: shared shell, Pip/tutorial, save/resume and K01-A, K02-A, K04-A, K05-A. Test counting, painting, trace and creation on actual touch hardware.
2. Add Match, keyed Paint and Count Sides. Implement K03-A, K09-A, K19-A, K23-A and K26-A to validate composites, exact keys and unscored writing.
3. Populate all 30 chapter configs, A–D variants, six location backdrops and complete asset/audio manifests. Add generator, coverage tracking and adult mode. K11 stays provisional.
4. Playtest, accessibility and performance tune; freeze content only after educator checks. No need to develop 30 separate apps or use generative runtime assets.

## Asset checklist
Six layered backdrops and map; Pip model sheet + five poses/actions; three residents + idle/celebrate; 1–10 numeral glyphs and stroke paths; 12 accurate shape silhouettes and stroke paths; 8 authored dot illustrations (4 × 5 and 4 × 10 nodes); at least four paint layouts per keyed chapter K09/K13/K18/K24 (16 scene files with region IDs); modular object/shape tokens and snap sockets for A–D recipes; consistent UI icons, stickers, paint tools, font licence, audio prompts for every numeral/shape/action, and sound cues. Reuse visual assets across recipes but preserve count clarity. Store a manifest linking assets to chapter/variant IDs and fallback images. Confirm permission before incorporating source worksheet illustrations into production assets; original artwork is preferable.

## Definition of done
- Every K01–K30 has four configured recipes; source domains, shape lists, dot order, all four colour keys and fixed targets K26–30 are unit-tested. K11 is labelled revision/provisional and excluded from new skill coverage. Original worksheet page order is preserved in the companion PDF.
- Simulate at least 1,000 seeded instances per chapter where applicable (including each variant and support level): no invalid answers, duplicate options, missing art, overlap, impossible completion or out-of-domain targets. Test finite-pool recency fallback and deterministic resume. Test exact one-time rewards after double-tap or reload.
- Manual QA: correct/wrong/undo/skip/replay/home for all modules; trace lift and tolerance; repeat tapping cannot overcount; verify touch targets and audio/mute; verify colour-key accessibility; layout at 360×640, 768×1024 and 1280×720 CSS viewport sizes (reflow, scroll or stage fit as needed).
- Playtest with educator supervision and caregiver consent: children can start, understand prompt, perform action, recover from a mistake and leave without adult explanation. Observe confusion around 6/9, shape names, matching and tracing. Tune hint delays, motor tolerances and narration; do not use elapsed time as the child's score.
- Performance target: stable 30 fps minimum on supported low-end devices, 60 fps where possible; cache essential art/audio locally, load location packs on demand; handle offline/no audio gracefully. Agree supported devices before release.

**Handoff instruction:** Build the above vertical slice first using the combined worksheet PDF as curriculum reference and this GDD as the implementation specification. Do not treat the PDF as the game's UI or artwork. Use configurable modules, verified content and the same visual language across all chapters. Before production sign-off, confirm the platform, mascot/brand, language packs, device list and actual Lesson 11.
