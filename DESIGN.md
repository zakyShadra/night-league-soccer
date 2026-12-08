# Azure City vs Ember United design system

Direction: a televised five-a-side night final in a readable 1-2-1 shape, not a generic neon dashboard. The design
uses design-md-studio references as token sources: Sunset Fusion for the dusk
navy, sky blue and sunset orange palette; the dark console chapter structure
for quiet chrome and 8px panels; athletic uppercase display type for match
moments. Team names, crests, kits and stadium art stay original. Azure City and Ember United are fictional elite clubs; no real club, sponsor, player name or likeness is used.

## Tokens

- Night base: `#0B132B`
- Stadium deep: `#1C2541`
- Stadium slate: `#3A506B`
- Azure: `#5BC0DE`, deep Azure: `#0070D1`
- Ember: `#F97316`, deep Ember: `#D97706`
- Broadcast cream: `#F4D6B0`
- Ink: `#111111`, paper: `#FFFFFF`
- Pitch dark: `#0B3D2E`, pitch mid: `#10543C`, pitch light: `#177245`
- Warning and active marker: `#FACC15`
- Panel radius: 8px. Scorebug corners are clipped, not pill shaped.
- Hairlines: 1px to 2px, white at 18 to 55 percent opacity.
- Display type: `"Arial Narrow", "Liberation Sans Narrow", "Noto Sans Condensed", sans-serif`, uppercase, tight leading.
- UI type: `Inter, "Noto Sans", system-ui, sans-serif`.
- Scores and clock use tabular figures where the font supports them.

## Scene

- The pitch is the hero, rendered in 3D from a broadcast camera that keeps both
  goals in frame. Surrounding space becomes stadium depth: tiered crowd with a
  goal wave, LED boards with original team words, dugouts with bench staff,
  a tunnel, floodlight rigs with light cones in frame, stand banners and a subtle vignette.
- Grass has two-way mowing bands, fine deterministic texture, worn centre and penalty
  areas, and brighter line work. Texture must not reduce ball readability.
- Goals have depth, a visible net grid, bright posts and a short net ripple on
  a goal.
- Players are 3D models with generic detailed faces: eyes,
  brows, nose, mouth, ears, jaw shading, varied hair and facial hair, plus
  shoulders, sleeves, kit pattern, crest mark, shorts, animated legs, number
  and contact shadow. Azure City wear a white sash on sky with navy shorts;
  Ember United wear a black chest band on orange with black shorts. Goalkeepers
  get distinct kits. The controlled player keeps a yellow ring and marker.
- The ball has panel markings, spin, a height shadow and a short trail on a
  fast shot or pass.

## Broadcast UI

- One angular scorebug carries original geometric crests, AZC, score, EMU and
  a 90-minute broadcast clock with half label. A thin momentum strip under it
  follows ball position and possession.
- Side chips carry real possession, shots, Floodlight Surge pips with shot
  bonus, tactic, pass chain and best chain. The active player wears a name tag
  and stamina bar, a dotted arc previews charged shot flight, and a match log
  keeps the last events with broadcast timestamps.
- A one-line commentary ticker sits above compact controls. Full time shows a
  real stats table. A referee and bench staff fill the stadium without turning
  the pitch into a dashboard. Help, pause, goal and full time
  use the same 8px panel language, with team colour used as a slash or edge,
  never as a full gradient wash.
- Goal and full time use large condensed uppercase type, confetti in team
  colours and crowd lift. The score remains readable at thumbnail size.
- Team identity never relies on colour alone: labels, crest shapes, kit stripes
  and numbers stay visible.

## Motion and limits

- Animation blends idle, jog, sprint, dribble, charge backswing, pass and shot follow-through, standing tackle, sliding tackle, keeper ready and dive, celebration and recovery. Foot contact lines up with ball release. Crowd lift follows the existing crowd
  state. Floodlights stay steady enough for screenshots.
- No external assets, fonts, images or network requests. Models and textures
  are generated in code; Three.js is vendored under game/vendor.
- Reuse existing state and systems first. Throw-ins, corners and goal kicks restart play from the last touch. Mistimed slides can draw a yellow card and free kick. A radar minimap tracks shape and ball position. New depth must be real, readable and tested, with no fake stats or decorative clutter.
