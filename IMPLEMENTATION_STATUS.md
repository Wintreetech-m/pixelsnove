# Implementation status

Updated: 2026-12-18

## Arcade Points

- The Admin panel shows each player's balance and offers Edit Points. Saving a new total records the signed difference in the player's Points history. The API checks the administrator role and rejects edits based on a stale balance.
- An isolated API test verified permissions, validation, conflict handling, and persistence. Chrome verified the admin editor and the saved balance after reload. The requested administrator was provisioned and authenticated against the local server. All 55 tests and the production build passed.
- Localhost development runs allow temporary playtesting of all six games without a sign-in or Points. Playtest runs are unsaved. Chrome verified all six guest starts locally, a Kingdom Builder level transition, and the sign-in gates in the production build.
- The header and Point Box show one balance. Players start with 40 Points. A successful level clear uses 10 Points across all six games, including each Kingdom Builder contract.
- Players must sign in and have at least 10 Points to start or continue a game. Guests can browse the catalog and read the guides. Signed-in players can earn more through daily rewards and achievements.
- Pricing includes a USD/EUR package preview and level-clear calculator. The footer places Visa and Mastercard artwork below Player account and the company address and support email below the Pixelsnove logo.
- Chrome verified the sign-in gate on all six routes, the return to Kingdom Builder after registration, the 10-Point charge for completing a contract, and the zero-balance gate after spending the rest in Tower Defense. The isolated API test verified account grants, shared deductions, idempotent retries, and concurrent requests competing for the final 10 Points.

## Navigation and support

- The cookie banner sits on the left with Accept and Reject. The footer's Cookie preferences button reopens it. The preference cookie lasts 180 days.
- Tawk.to has a separate launcher on the right and loads when a visitor opens chat. Cookie choices do not change the chat state. The launcher offers the direct Tawk.to chat link if the embedded widget is unavailable.
- Chrome verified both controls on desktop and mobile, cookie choice persistence, and opening chat after Reject. The widget callbacks and fallback were tested with intercepted responses. All 54 game tests and the production build passed.
- A new Pixelsnove mark leads the right-side icon navigation. Labels appear on hover and keyboard focus, and the compact menu shows labels on small screens. Icon and menu animation respects reduced motion.
- About, FAQ, and Contact are public routes. The footer Legal button opens a full-screen reader with nine policy choices. Chat sits at the bottom of the desktop rail and at the bottom right on phones.
- The footer, Contact page and four policy pages show VIREXONIX COP LTD, its Birmingham registered office and support@pixelsnove.com. The policy pages describe Points, USD/EUR previews, digital delivery, refund and cancellation enquiries, and browser storage.
- The shared public company details omit the registration jurisdiction line.
- Chrome verified the company block, email links and policy navigation at desktop and phone widths.
- Contact submissions are validated and stored through the Express memory store. Authorized administrators can read them in the admin inbox.
- The production build and 31 existing tests passed. Chrome checked the right rail, focus labels, phone menu, FAQ, About, and all four footer policies. An isolated API test verified contact storage, the admin inbox, and access checks for guests and ordinary players.

## Game discovery and shared design

- The homepage opens with a full-viewport twilight gateway hero and an Explore games button. The interactive showcase opens on Zombie Survival, with Kingdom Builder and Racing Rivals last in the selector, collection, and Games library. A Zombie Survival spotlight with a direct play link follows the collection, alongside the existing About, player resources, and FAQ sections.
- Chrome verified the spotlight image and play link, the homepage and library ordering, category filtering, and the 390-pixel layout. All 54 game tests and the production build passed.
- Zombie Survival uses a shared 3D-style cover of the teal scout and green zombies across its spotlight, showcase, thumbnails, library card, details dialog, and pre-game cover. Chrome verified the artwork at desktop and phone widths, and confirmed the rainy arena still loads when play starts.
- The spaced masthead and five-column desktop footer use the same Pixelsnove brand component. The footer links to filtered game listings, accounts, support topics, and platform policies. It identifies checkout as simulated.
- Shared navy and purple surfaces, typography, spacing, buttons, guides, and controls connect the main site and all six game pages. The Games library supports search and URL-linked category filters, and signed-in players can see their saved best scores.
- The production build and 31 game tests passed. Chrome verified the six hero selections, the details dialog, collection scrolling, footer destinations, the layout at 1440, 900, and 390 pixels, and guest start, guide, and canvas cleanup for all six games. Native fullscreen and the guide passed at 1920 × 1030 for Kingdom Builder and Puzzle Master.
- Chrome verified the full-viewport hero at 1440 and 390 pixels, the shared display font, and the Explore games jump to the showcase.

## Puzzle Master campaign

- Boards continue beyond Level 30 with a different backdrop from the preceding level. Seven illustrated settings pair with rotating board frames and lighting. Level 30 is in the Eclipse Sanctuary, followed by the Jade Gallery at Level 31.
- Score and match targets rise through the opening 30 boards and gradually increase toward bounded targets on later boards. Clearing at least four gems or starting a cascade in one swap earns a Power Match and 20 bonus points.
- Chrome cleared Levels 1 through 36 using scripted legal swaps and verified the backdrop changes, manual next-level pauses, and the same-board retry on Level 31. The isolated API accepted and saved a Level 123 result.

## Tower Defense arena

- Tower Defense uses an illustrated fortress valley at dusk, with a waterfall, mountain ridges, and lanterns at the gate. The stone-edged road, enemy movement, and tower placement buffer use the same route.
- The responsive tower controls show the violet Dart crossbow, copper Mortar launcher, and blue Frost crystal, with matching previews, roles, prices, and a separate upgrade button.
- All Tower Defense enemies use the supplied robot design. Standard units are red, runners green, armored units blue, and champions purple. Chrome verified that all four variants spawn with distinct shell colors and retain the original eyes and silhouette.
- Chrome verified the new art, road alignment and placement rejection, placement and selection for all three towers, a Frost upgrade, native fullscreen, and touch selection and placement at 390 pixels. All 42 game tests and the production build passed.
- The first wave has 18 enemies. Waves 2 through 8 add three enemies each and increase speed, health, and spawn pressure. Later waves keep increasing pressure gradually within bounded spawn settings. The dusk fortress and red canyon artwork combine with wave lighting and unit palette variations.
- Waves continue without a fixed final wave. Each clear waits for Play next level, and Retry restores the same wave's starting defenses. Chrome cleared Waves 1 through 12 with scripted placement and regular combat, then retried Wave 13. The isolated API accepted a Wave 123 clear and saved progress at Wave 123. All 49 game tests and the production build passed.

## Treasure Hunt temple

- Treasure Hunt uses a twilight jungle backdrop with turquoise waterfalls, carved guardians, and jade-lit stonework. The maze has a subtle boundary, and the exit changes from a violet lock to a jade arrow when it opens.
- Temples continue past Temple 20 with deterministic new maze layouts. Later temples add coins and obstacles and increase cannon pressure within bounded timing. The gate requires every coin and the key. Stepping onto the open gate unlocks the next temple, which waits for Play next level.
- Chrome progressed from Temple 1 through Temple 24 using scripted movement with hazard damage suppressed for the clears. It verified the locked gate at Temple 20, the manual transition to Temple 21, and a same-temple retry on Temple 21. The isolated API accepted and saved a Temple 123 result.
- The Jade Temple, Moonstone Sanctuary, and later variations combine illustrated backdrops, new lighting and stone finishes, and explorer color accents.
- The temple status bar displays the coin count, key status, and remaining hearts. The in-game hint gives the current objective.
- The production build and all 28 tests passed. Chrome verified the new map, collectibles, keyboard movement, cannon hazards, and native fullscreen. Touch movement passed at an emulated width of 390 pixels.

## Zombie Survival arena

- The white-and-teal scout renders as a live Three.js model on a transparent, high-DPI canvas over the existing Phaser arena. Browsers without WebGL use the four-frame survivor sprite. Chrome verified high-DPI drawing resolution, laptop resizing, movement, firing, cleanup, and the fallback. The production build passed.
- Zombies render as animated 3D models on the scout's shared canvas. They have oversized eyes, reaching arms, and ragged clothing. Wave-based colors and the original spawn, pursuit, and hit rules still apply. The sprite fallback displays both actor types when WebGL is unavailable.

- The opening five waves spawn 18, 21, 24, 27 and 30 zombies. Beyond wave five, the game generates arena variations, zombie colors and progressively harder waves. Stalkers weave at a distance, Armored zombies absorb more shots, and Brutes charge in range.
- A clear pauses on the next wave preview until the player selects Play next level. Production still charges 10 Points per cleared wave and pauses if the next wave cannot be started. Losing the last heart shows Retry wave and restores that wave's opening score, health, position and enemy count within the current run.
- Hold Space for normal fire or hold F or the touch Rapid Fire button for about 11 shots per second. Firing uses elapsed frame time so slower rendering preserves the rate, with catch-up capped at a quarter second. Shots continue between spawns and check the entire projectile path, including at point-blank range.
- The opening arenas are Rainy Intersection, Rail Depot, Overgrown Greenhouse, Frozen Quarantine and Redlight Foundry. Later sectors use these base arenas with generated lighting, floor markings, and zombie palettes. The transition overlay previews the incoming arena, enemy type and count.
- Chrome verified keyboard movement and shooting, all five rendered wave configurations, and the Points and victory transitions using test fixtures. The production build and all 37 automated tests passed.
- Chrome also verified zombie-contact losses and retries on all five waves, including two consecutive retries on wave five and the subsequent victory. The production build and all 38 automated tests passed for this change.
- Chrome verified both keyboard fire rates, touch press and release, and Wave 5 hits at short and long range. The production build and all 40 automated tests passed.
- Chrome verified automatic progression through wave 13, distinct generated arena and zombie textures, and a retry on wave 7. The production build charged waves 1–7 once and paused before wave 8 at zero Points. The isolated API accepted clears for waves 6 and 123. All 42 tests passed.

- The in-game arena uses the new rain-soaked night intersection in `client/public/game-art/zombie-survival-night.webp`. Lighting stays near the perimeter while the asphalt playfield provides a darker backdrop for the survivor and zombies.
- Animated rain runs behind the sprites and respects reduced-motion settings. The start screen, overlays, and compact HUD use the same palette.
- Chrome verified keyboard movement, zombie spawning, manual fire, native fullscreen, and 390-pixel touch movement with rain animation disabled by reduced-motion settings.

## Fullscreen controls

- How to Play and Exit Fullscreen share a compact toolbar. Previously, fullscreen positioning rules stretched the help button across the game.
- Kingdom Builder fits the village map into the vertical space left by its resource, contract, and building controls.
- Chrome verified native fullscreen, a visible canvas, opening and closing the guide, and exiting fullscreen in Kingdom Builder and Puzzle Master. Kingdom Builder also advanced a contract after exiting.

## Game guides, level breaks, and pricing

- Each game has a How to Play guide with its own objectives and desktop and touch controls. Opening the guide pauses an active run and closing it restores its previous pause state.
- Completing a contract, qualified race, wave, puzzle board, or temple pauses at a summary. **Play next level** starts the unlocked stage in the same run. A failed attempt offers a retry from the start of the current stage, with the score and stage-specific resources rolled back.
- Chrome verified next-level pauses and same-level retries in the five updated games. Scripted play cleared all 30 Puzzle Master boards and all eight Tower Defense waves. All 46 game tests and the production build passed.
- Chrome verified the manual button in all six games and confirmed that Zombie Survival remains paused after Wave 5 until the player selects it. The production build passed.
- The public `/pricing` page shows the starter offer and previews point packages. The legacy checkout link redirects to pricing.
- All 28 game rule and guide tests passed.
- The production build passed. Desktop Chrome verified the guides and Next Level controls in all six games, using normal Kingdom Builder play and level-boundary fixtures for the other five. The 390-pixel pricing layout and account-to-checkout flow passed with Chrome's isolated demo store.

## Kingdom Builder royal contracts

- Contracts continue sequentially without a fixed final contract. Each set of twenty requests cottages, farms, and watchtowers across three clearings. Later districts vary the order of the contracts.
- Farms need a nearby cottage in the same clearing. Towers draw from a nearby farm, and each farm supplies up to two towers. Extra support buildings spend the same wood and permits as contract buildings.
- The first contract requires a cottage, a farm, and a watchtower. Each district requires 37 new buildings and starts with 39 permits. The next district opens with fresh plots, wood, and permits, while the contract number and score carry forward. Buildings become more expensive up to a bounded surcharge. Each contract changes the seasonal lighting, building trim, and villager clothing.
- Rule tests cover support range and capacity, permit, land and treasury losses, and a complete winning plan within the available resources.
- Chrome reached Contract 43 through scripted legal builds, verified manual progression at Contracts 20 and 40, and retried Contract 21. The isolated API accepted and saved Contract 123. All 54 game tests and the production build passed.
- The production build passed. Desktop Chrome verified construction, rejection of an unsupported farm, the full 20-contract victory, permit-based defeat, and restart. A 390-pixel emulated touch screen passed building selection and placement.

## Game launch repair

- The shared Phaser HUD now reads only the active game's state. Previously Kingdom Builder, Racing Rivals, Zombie Survival, and Puzzle Master tried to format Tower Defense's selected tower type on every frame and threw before the gameplay update.
- Phaser now skips setup for the React Strict Mode effect that is immediately cleaned up, preventing duplicate canvases during initial mount.
- Desktop Chrome smoke tests passed for all six games as a guest. Each game started, rendered during play, restarted with one canvas, and returned to the library with its canvas removed. The checks exercised mouse or keyboard input, including scoring from building and tower placement. Mobile touch, fullscreen, and full campaigns remain unverified.
- All 20 game rule tests passed with Node test process isolation disabled to accommodate the Windows sandbox.
- The production build passed. Vite still reports a size warning for the lazy Phaser chunk, about 1.5 MB minified.

## Game status

| Game | Status | Implemented now | Still missing / unverified |
|---|---|---|---|
| Kingdom Builder | PARTIALLY WORKING | Endless sequential contracts, new districts with fresh land and supplies, local farm and tower support, and same-contract retry. | Additional illustrated map layouts, building upgrades, and resuming an exited run. |
| Racing Rivals | PARTIALLY WORKING | Two laps each in Forest Circuit and Canyon Loop, then three in Alpine Switchbacks. Tracks have distinct artwork and liveries, tightening qualification, and a time limit. | Vehicle selection, upgrades, and race modes. |
| Zombie Survival | PARTIALLY WORKING | Five distinct arenas and enemy types, 18–30 zombies per wave, animated sprites, three hearts, a manual rifle and healing pickups. | Weapon progression and manual play balance across the full campaign. |
| Puzzle Master | PARTIALLY WORKING | Endless seeded boards across seven illustrated settings, with a different backdrop on each consecutive level and escalating score, matching-swap, and Power Match targets. | Multiple puzzle types, hints, and authored board layouts. |
| Treasure Hunt | PARTIALLY WORKING | Endless deterministic temples with varied artwork, a growing coin objective, a key, escalating hazards, a gated exit, and same-temple retry. | Additional clue and inventory mechanics, authored maze layouts, and long-run hazard balance through manual play. |
| Tower Defense | PARTIALLY WORKING | Endless waves starting at 18 enemies, with manual continuation, same-wave retry, two illustrated backdrops and three upgradable tower roles. | Additional tower types and road layouts. |

## Platform status

- Guest game access remains enabled. Signed-in users save score, level and a compact game-specific final state after game over; resuming from that snapshot is not implemented.
- The Node.js cPanel archive uses Linux-compatible ZIP paths and serves the built React app and Express API on one origin. MongoDB mode persists the API’s versioned state in `arcade_state`. Production API routes require a MongoDB URI and a configured JWT secret. The health endpoint reports configuration and database startup failures while the hosting listener is up.
- The production build succeeded and the 55 existing Node tests passed. The extracted ZIP passed a standalone dependency install and a local MongoDB integration test that checked game-page assets, the API health route, and persistence of player and admin accounts, Points, and transaction history after restart. See [Namecheap setup](docs/NAMECHEAP-SETUP.md).
- The live Namecheap health endpoint returned HTTP 200 with MongoDB storage. An account-route regression test verified that signed-out visits to the dashboard, profile, and shop render the sign-in prompt. The rebuilt ZIP contains the account-route fix.
- Daily reward is fixed at 10 Points and has UTC-day duplicate protection.
- Public pricing offers package previews. Live card payments are unavailable.
- Level clears are metered in all six games. Gameplay outcome verification and resumable game-state saving remain open.
- Admin overview and several catalog/reward/package operations exist, but moderation, credit grants and audit log are incomplete.

## Next repair priorities

1. Extend deterministic game-logic tests as mechanics change.
2. Extend browser coverage to mobile touch controls, fullscreen, and complete runs.
3. Add pause-safe timers, game-specific save state, objective validation and explicit win/loss handling where missing.
4. Implement full game mechanics in small verified increments rather than marking prototype features complete.
5. Verify the deployment on Namecheap and Atlas. Move beyond the 16 MiB single-document cap if data growth requires it.

## Earlier level progression repair

- Added level-specific objectives and progression rules across all six games. Levels currently advance sequentially during a run; there is no level-select or saved per-level unlock menu.
- Added deterministic rule tests for Kingdom mission requirements, Puzzle difficulty scaling, swap easing and adjacent click-selection rules, Treasure relic layouts, Zombie Survival contact/lives, and manual firing. They are present in the suite but were not executed during this pass.
- The production build passed in that repair pass. Desktop browser evidence for the launch repair is listed above.

- Tower Defense was expanded with three tower roles, interactive build/upgrade cards, three upgrade tiers, elite enemy variants, and champion waves. Added rule coverage for tower stat scaling and upgrade affordability; test suite not run.
- The player Points editor offers Add Points and Set balance with a live balance preview. The API checks the current balance and records the resulting change in the Points ledger.
- Admin rewards, demo packages, and player adjustments share styled numeric controls. Chrome verified reward increment and decrement, the player balance preview, package status, and the single-column mobile form layout with mock admin data.
- Contact submissions are saved to the admin inbox and emailed when SMTP is configured. Account creation sends a welcome message, and password resets use short-lived, single-use email links. Production mail delivery depends on the cPanel mailbox configuration.
