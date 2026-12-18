# Pixelsnove implementation audit

Audit date: 2026-12-18  
Scope: current repository files and local development services. This audit distinguishes code inspection/build evidence from interactive browser evidence; no browser automation is configured in the repository.

## Architecture observed

- The cookie preferences component stores Accept or Reject in a first-party cookie. Live chat is a separate control. The right-side launcher inserts the Tawk.to widget script on demand and links to the provider's direct chat page if the embed fails. Chrome verified both positions, independent behavior, and the fallback with intercepted widget responses. Live chat initialization remains unverified because local Chrome blocked the vendor script during the previous live check.
- Client: React 18, Vite, React Router, CSS, and Phaser 3.87. Game pages lazy load `client/src/games/ArcadeGame.jsx`, which mounts the dedicated Kingdom Builder scene or the shared scene for the other five games.
- The Express API uses scrypt password hashes and signed bearer tokens. Routes use `server/src/services/memoryStore.js`, backed by a local JSON file in development or a versioned MongoDB document when MongoDB is enabled.
- The MongoDB adapter hydrates the shared store for each API request and commits mutations through a revision-checked atomic update. The cPanel entry point serves the Vite build and the API on the same origin.
- Client progress: run summaries and compact game-specific final state are submitted after game over for signed-in players. Guest runs are playable but not persisted. No game state is restored on launch.
- Game engine: most objects use Phaser Graphics and custom update logic. Kingdom Builder draws buildings and villagers over the original map. React plot buttons provide pointer, touch, and keyboard input. Zombie Survival and Treasure Hunt load generated four-frame character sprite sheets. Zombie Survival uses a night-intersection WebP with an animated rain layer behind those sprites. The engine does not configure Phaser Arcade/Matter physics.
- The production build and all 54 game rule and guide tests passed. Vite reports Phaser's lazy game chunk at about 1.5 MB minified.
- Kingdom Builder reached Contract 43 in Chrome using scripted legal builds. Chrome verified manual continuation into two new districts with fresh supplies, score carryover, and same-contract retry on Contract 21. The isolated API accepted a Contract 123 clear and progress save.
- Puzzle Master continued past Level 30. Chrome cleared through Level 36 using scripted legal swaps, verified consecutive backdrop changes and the manual next-level button, and retried Level 31. The isolated API accepted and saved Level 123.
- Treasure Hunt advanced from Temple 1 through Temple 24 in Chrome using scripted movement with hazard damage suppressed for the clears. The gate stayed locked with missing items at Temple 20. The browser verified manual continuation and retry on Temple 21, and the isolated API accepted a Temple 123 clear and progress save.
- Tower Defense advanced from Wave 8 through Wave 13 in Chrome using scripted placement and regular combat. Manual continuation and same-wave retry passed. The isolated Points and progress API accepted Wave 123 and rejected a fractional wave number.
- Chrome verified all four reference-based Tower Defense robot variants. Standard enemies are red, runners green, armored units blue, and champions purple. The variants preserve the sprite's transparent silhouette and glowing yellow eyes. The same run reached Wave 13 and verified retry. All 49 game tests and the production build passed.
- Chrome verified the manual next-level button and a second-level retry in Kingdom Builder, Racing Rivals, Puzzle Master, Treasure Hunt and Tower Defense. Scripted legal swaps cleared all 30 puzzle boards. Scripted placement and normal combat logic cleared all eight defense waves. The opening defense lasted about 26 seconds of simulated game time. Zombie Survival's Wave 7 keyboard and touch firing checks also passed.
- A local desktop Chrome smoke test started all six games as a guest, exercised keyboard or pointer input, restarted each game with one canvas, and returned to the library with the canvas removed. No JavaScript exceptions or HTTP errors were reported during those checks.
- Desktop Chrome verified both victory across the twenty royal contracts and defeat after overspending permits. An emulated phone viewport verified touch selection and construction on the illustrated map.
- Chrome verified the new Zombie Survival arena during desktop movement, enemy spawning, shooting and native fullscreen. Emulated touch movement passed at 390 pixels, with the animation disabled by the reduced-motion preference.
- Chrome verified same-wave retries on all five Zombie Survival waves, including repeated losses on wave five. The retry restores that wave's opening state and keeps the existing run. Retrying does not emit a level-clear event.
- Chrome verified Wave 5 normal fire on Space, rapid fire on F and the mobile button, continued fire between spawns, and projectile hits at point-blank and long range.
- Chrome verified Wave 7 through the normal level transition buttons using test-assisted clears. Holding F or the touch Rapid Fire button fired 12 shots in the first simulated second at 5 FPS, including the immediate shot. The keyboard rate matched at 60 FPS. Releasing the control stopped new shots, and a simulated five-second stall produced only three shots. All 42 game tests and the production build passed.
- Chrome verified the white-and-teal scout as a live WebGL model at two device pixels per CSS pixel. Its canvas follows the Phaser playfield through laptop resizing and is released when leaving the game. The existing 2D sprite remains playable without WebGL.
- Zombie Survival uses the same transparent WebGL layer for the scout and the animated zombie horde. Instanced meshes share geometry for up to 40 active zombies. Phaser continues to drive positions, wave variants, and combat, with 2D sprites available on browsers without WebGL.
- Chrome exercised automatic progression through wave 13, generated texture variation, and a retry on wave 7. The production UI paused at zero Points after seven clears. The isolated API accepted clears beyond wave five without relaxing the limits for finite games.

## Game-by-game findings

| Game | Load / start | Controls and mechanics present in code | Scoring, objectives, progression and end states | Save, mobile and fullscreen | Status |
|---|---|---|---|---|---|
| Kingdom Builder | The village scene changes seasonal lighting, weather details and building and villager colors each contract. | Players place cottages, farms and watchtowers. Farms need nearby cottages, and towers need a farm with spare capacity. | Contracts continue in consecutive districts of twenty. Each district requires 37 buildings with 39 permits. Moving to a new district refreshes usable plots and supplies and carries the contract number and score forward. | Rule tests complete multiple districts with the opening and late-game construction costs. Restoring a saved campaign after leaving is unimplemented. | PARTIALLY WORKING |
| Racing Rivals | Forest Circuit, Canyon Loop and Alpine Switchbacks have distinct course art, layouts and player car liveries. | Keyboard or touch controls accelerate, brake and steer. Off-track movement slows and recovers, and collisions cost lives. | Two laps on the first two tracks and three on the third. Finish in the top three, top two and first respectively, within the race clock. | Chrome verified lap count, qualification failure and same-track retry with scripted checkpoint crossings. | PARTIALLY WORKING |
| Zombie Survival | Five opening arena backgrounds and zombie variants. Later waves generate different colors, lighting, and floor markings using reusable textures. | WASD/arrows and touch d-pad move the survivor. Space fires. F and the touch Rapid Fire button fire faster. Contact takes one heart and grants 1.25 seconds of grace. | Each clear pauses until Play next level is selected, subject to the Points balance. Count, speed, and spawn pressure increase beyond wave five, with retry at the current wave after defeat. | Three heart icons, touch movement and game-stage fullscreen exist. Long-run balance through manual play remains unverified. | PARTIALLY WORKING |
| Puzzle Master | Seven illustrated settings continue to rotate beyond Level 30, with different backdrops on consecutive levels. | Adjacent swaps make matches. A swap that clears four or more gems or starts a cascade earns one Power Match and 20 extra points. Seeded opening boards and refills make retries repeatable. | Boards continue without a fixed final level. Later score and match targets increase toward bounded values within the move budget. | Chrome cleared through Level 36 and verified the backdrop changes, same-board retry, and next-level pauses. | PARTIALLY WORKING |
| Treasure Hunt | The Jade Temple, Moonstone Sanctuary and other variations use changing lighting, stone, and explorer accents. | Move a tile at a time, avoid timed fire and cannon shots, and collect every coin and the key. | Temples generate sequentially with reachable objectives, bounded hazard timing, and no fixed final temple. The open gate unlocks Play next level. | Chrome reached Temple 24 and retried Temple 21. Long-run hazard balance through manual play remains unverified. | PARTIALLY WORKING |
| Tower Defense | The dusk fortress and red canyon have an illustrated road aligned to the route used by enemies and tower clearance. | Dart, Mortar, and Frost buttons show art, roles and prices. Placed towers offer range indicators and three upgrade tiers. The enemy roster gains runners, armored units and champions. | Sequential waves continue past Wave 8 with gradually increasing pressure and bounded spawn settings. Leaks damage the gate and kills reward coins. Play next level resumes after a clear. Retry restores the opening towers, coins, score and gate. | Chrome progressed through Wave 13 and verified same-wave retry. Earlier checks covered upgrades, fullscreen and touch. | PARTIALLY WORKING |

The Treasure Hunt arena uses `client/public/game-art/treasure-hunt-jade-temple.webp` and `client/public/game-art/treasure-moonstone.webp`. Phaser draws the maze, traps, collectibles, and exit over the illustrated floors.

The gate check reads the coins placed in the current temple. A browser test moved the explorer through the maze and verified the locked, missing-key, missing-coins, and open states. The next-level prompt appeared only when the explorer stepped onto the open gate.

The homepage opens with the twilight gateway artwork above the selectable showcase and horizontal game collection. Zombie Survival leads the showcase and has a dedicated spotlight with a play link. Kingdom Builder and Racing Rivals appear last in the selector, collection, and library. Chrome verified the updated order at desktop and phone widths, the spotlight artwork, opening and starting Zombie Survival from the spotlight, and filtering the library to Racing Rivals. The library supports search and URL-linked category filters. The masthead and five-column footer share the Pixelsnove logo component. The contact form writes to the Express memory store and the inbox is available to authenticated administrators.

Zombie Survival's shared cover features a 3D-style render of the teal scout facing zombies at the rainy intersection. Chrome verified the cover in the homepage spotlight, showcase selector, collection, details dialog, library card, and pre-game screen. The gameplay arena loads its existing map. All 54 game tests and the production build passed.

Chrome exercised the six selectors, details dialog, collection controls, phone navigation, footer routes, and layout at 1440, 900, and 390 pixels. Each game was launched as a guest with its guide and canvas cleanup checked. Kingdom Builder and Puzzle Master also passed native fullscreen and guide checks at 1920 × 1030.

Chrome verified that the gateway hero fills the first viewport at 1440 and 390 pixels, uses the shared display font, and links to the showcase below.

## Shared game defects and priorities

- The game route pauses for the How to Play guide and after each completed stage. Restarting discards the old run and pending level screen. Chrome verified the guide and continuation for every game, using level-boundary fixtures for five and normal play for Kingdom Builder.

### P0 — blocks loading or starting

- Fixed a per-frame exception that blocked gameplay in Kingdom Builder, Racing Rivals, Zombie Survival, and Puzzle Master. The HUD evaluated the Tower Defense label in these scenes even though only Tower Defense initializes the selected tower type. The HUD now evaluates the label for the active game.
- Deferred Phaser initialization until React's effect setup settles. React Strict Mode's initial cleanup previously allowed a second canvas to appear briefly on game startup. The effect still destroys the Phaser instance when the game unmounts and ignores reports during teardown.
- Fixed the fullscreen How to Play button stretching over the game. A shared toolbar now positions both fullscreen actions, and the Kingdom Builder map fits the remaining viewport. Native Chrome fullscreen verified the guide and visible canvas in Kingdom Builder and Puzzle Master.

### P1 — core gameplay completeness/reliability

- Game logic is concentrated in one large scene with a shared lifecycle. The rule tests cover logic extracted from all six games.
- Six games are playable prototypes, not feature-complete games described in the master brief. Most lack proper victory/objective states, authored stage progression, and complete mobile input.
- Racing has three distinct tracks. Road edges use sampled-distance slowdown and recovery. Vehicle selection and race modes are still open work.
- Kingdom uses one map. Building upgrades and restoring a saved campaign remain unimplemented.
- Puzzle has one match mechanic and generated goals rather than an authored puzzle curriculum.
- Treasure Hunt now has procedural obstacles, collectible relics/key, and a locked exit. Clue/inventory screens and authored maps remain absent.
- Tower Defense now has three tower roles, three upgrade tiers, varied enemy types and champion waves; additional authored maps/tower roles and browser balance testing remain.
- Survival still lacks manual aim/attack, weapon progression, varied enemy types, and authored environments.
- Desktop smoke tests exercised pause/resume and restart in all six scenes. Mobile touch, fullscreen, and resizing still need browser coverage.

### P2 — controls, collisions, scoring

- Collision rules are hand-written overlap/distance checks, not configured Phaser physics. Racing uses nearest sampled spline distance and recovery rather than a physical track collider.
- Touch controls use a shared multi-direction d-pad. Survival auto-aims; there is no independent aim/fire touch interface.
- Game scores are generated on the client. The API applies simple duration/score bounds but cannot verify a result or completed objective.

### P3 — progression, saving and rewards

- Progress saves score, level, duration and compact game-specific final state from game over. The `/complete-level` endpoint records a Points deduction for a reported clear and deduplicates by player, game, run ID, and level. The API trusts the client game's completion report.
- Client estimates duration from score, and the API accepts level increments without game-specific validation.
- A signed-in account and at least 10 Points are required to start or continue a game in the production build. The public catalog and guides remain accessible to guests. Vite development on a loopback hostname allows temporary unsaved playtesting without deductions. Chrome verified both modes.
- All six games share a one-time 40-Point starter balance for signed-in accounts and deduct 10 Points per clear. Kingdom Builder charges per completed contract.
- UTC daily claims are stored by the API. The local browser fallback is available during Vite development.

### P4 — presentation, audio and performance

- Six original WebP maps are used as static backdrops; gameplay characters, objects and UI are mostly Graphics primitives rather than game-specific sprite sheets/animations.
- Sound toggle currently controls a short generated beep; no shared music/effects manager or audio cleanup lifecycle exists.
- Phaser is lazy-loaded, but all six maps are not atlas-packed and the Phaser bundle remains large.

## Platform/backend findings

- Registration/login, password hashing, signed tokens, profile update, daily 10-credit claim, demo payment create/finalize/history, wallet transactions, cosmetics purchase, leaderboards and admin read/update routes exist.
- Local JSON storage is available for development. MongoDB mode uses an atomic compare-and-swap on one snapshot with a 16 MiB BSON document limit.
- The development client supports a browser storage fallback when the API is unreachable. The production client uses the hosted API.
- Demo payments are explicitly simulated; no real payment processor is configured.
- Public pricing shows the starter balance rules and previews USD/EUR point packages. The footer links to the payment and delivery policy and shows the current card-payment availability. Visa and Mastercard logos appear in the labeled localhost design preview. The production footer does not show acceptance marks while checkout is unavailable.

### Merchant disclosures

- The company identity, UK postal address, and support email appear on Contact, the footer, and all four policy pages. The public company number and registration jurisdiction line were removed at the user's request. [UK trading-disclosure guidance](https://www.gov.uk/running-a-limited-company/signs-stationery-and-promotional-material) calls for both disclosures on a limited company's website. The policies and Pricing describe digital delivery and the current preview-only currency and billing flow.
- [Visa rules](https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf), sections 5.8.4.1 and 5.4.2.5, cover merchant contact, location during checkout, and acknowledgement when applicable to restricted refunds or cancellations. [Mastercard Transaction Processing Rules](https://www.mastercard.com/content/dam/mccom/shared/business/support/rules-pdfs/transaction-processing-rules.pdf), section 5.1.1, cover support contact, displayed prices and currency, billing and fulfillment timing, and purchase confirmation. The [Mastercard Brand Center](https://www.mastercard.com/brandcenter/us/en/faq.html) limits merchants to acceptance marks for brands they accept.
- Live checkout disclosure, payment acceptance and receipt requirements still depend on the acquiring provider, merchant location and terms. The public privacy policy describes observable data uses. Confirm operational retention, legal bases and data processors before treating it as a complete privacy notice.
- Chrome checked public pricing at phone width and verified that registering from its sign-in link led to simulated checkout using a browser-local test account.
- Payment finalization checks prior completion. In MongoDB mode, a successful mutation saves the balance and ledger in one update and rejects stale concurrent writers.
- Admin screens and routes include overview, player, catalogue, transaction and payment lists, package and reward updates, game status updates, and Points editing. The Points endpoint checks the user's current balance before updating, records the signed change and the administrator reference in the transaction ledger, and persists the balance and ledger entry together. API tests verified permissions, invalid inputs, stale balance handling, and persistence. Chrome verified the edit flow and persistence on reload using an isolated player account. The requested local administrator was verified through sign-in and the authenticated admin API.
- The production API requires a configured JWT secret. The cPanel build archives Linux-compatible ZIP paths and starts its HTTP listener before initializing MongoDB, so a configuration or database failure can be reported by the health route. The live Namecheap health endpoint returned HTTP 200 and reported MongoDB storage.
- The dashboard, profile, and shop defer session-dependent rendering until the account guard has checked for a signed-in user. A regression test rendered all three routes without a session and verified that each shows the sign-in prompt.

## Verification still required

- Complete desktop and mobile runs, touch controls, audio, resizing, and fullscreen.
- Game-specific unit tests and API integration tests run against an isolated data store.
- Live cPanel and Atlas connectivity, production security configuration, and concurrent wallet/payment load tests.

## Earlier repairs

- Zombie Survival uses transparent pixel-art survivor/zombie sprite sheets with four walk frames. Both animate while remaining upright; Spacebar/touch FIRE controls the rifle, and zombie contact costs one of three hearts with temporary grace. Kingdom, Racing, Puzzle, Survival and Defense have sequential level progression. Treasure Hunt now uses a new temple map, animated explorer, deterministic reachable stone mazes, a six-star-coin/key/exit objective loop and 20 sequential levels. Test additions exist but were not run. Browser play remains unverified.
- Added rule tests for Kingdom, Puzzle level/swap easing/click-selection behavior, Treasure deterministic layouts/reachability/blocked movement, and Zombie Survival contact/lives/manual-fire behavior. The latest additions have not been run; the latest production build passed.

- Puzzle Master now generates a board with no automatic matches and at least one legal adjacent swap. A deterministic fallback is used if the random source repeatedly yields invalid boards. A level goal, move-limit loss and 30-level victory condition replace the previous endless move reset.
- Racing Rivals now has direct player velocity/heading controls, braking, off-track slowdown/recovery, three-lap crossing and collision lives. Rival cars remain spline-driven opponents.
- Zombie Survival now uses finite waves, avoids spawning enemies near the player, drops occasional health pickups, heals on collection and has a five-wave victory condition.
- Kingdom Builder has a resource-gated build grid, passive income, visible villagers, a 20-step construction progression and a victory trigger.
- Tower Defense advances through eight finite waves with tower placement, Dart/Mortar/Frost roles, upgradable range/damage/fire rate, splash damage, slow effects, varied enemies, champion waves, traveling projectiles, kill rewards, and gate health. Upgrade/stat rule tests were added but not run; browser play is unverified.
- Game pages now expose browser fullscreen. Mobile d-pad directions are represented independently so racing can hold throttle while steering.
- Before the current progression changes, 7 Node rule tests passed. Six additional deterministic level/contact/weapon/puzzle-input tests have since been added but were not run in the latest repair pass; none substitute for six-game browser play testing.
- Signed-in final-run submissions now include a compact game-specific state snapshot. The client does not yet restore a snapshot as a resumable session.
- Production build remains successful. Fullscreen, touch, pause and actual Phaser interactions remain unverified in a real browser in this environment.
- Racing Rivals now draws a closed road over its map, uses a countdown/grid start, direct movement controls, sequential checkpoint-gated laps, AI progress, collisions/lives and a finish position/time result. Race-control and checkpoint unit tests pass; live browser driving remains unverified.

- The admin Points editor defaults to additive grants and keeps a separate Set balance option. Both changes use the existing Points ledger and stale-balance check.
- SMTP delivers contact notifications, registration welcome emails, and password reset links after their associated state is saved. Password reset tokens are stored as digests and invalidate earlier sessions when consumed. The deployment template includes the cPanel SMTP settings and leaves the mailbox password blank.
- The updated cPanel ZIP passed a clean server dependency install and the application regression suite passed 58 tests. Verification covered the refreshed admin page, a 500-Point grant from an initial balance of 40, simulated SMTP delivery, and an actual local MongoDB restart. Live mailbox credentials and delivery remain to be verified in cPanel. The release uses MongoDB driver 7.9.1 after updating Mongoose for the Atlas driver advisories.
