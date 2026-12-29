# CYBER POLICE 2.4.0 verification

All 50 Node tests and 11 offline Chrome checks passed. The runner rejects uncaught page exceptions and browser console errors. Rapier still reports its existing initialization warning. Mobile checks used Chrome touch emulation.

- The new road test drives into barriers on the airport crest, the southern tunnel slope and Summit Pass. It checks elevation change during each tumble, bounded flight height and removal of the temporary collider on recovery. The earlier flat road, manual reset and motorcycle checks still pass.
- The intersection test samples both directions every 0.01 seconds through a 64-second pedestrian return trip. It verifies that walkers clear the road before amber and that the conflicting lanes stay red. Other tests cover stopping distance, clearance, helicopter turn speed and losing and regaining tracking under cover.
- The Chrome junction check captures the crossing, wet road, crest crash and helicopter pursuit. It advances the Redline pursuit clock and places the car on a bridge and inside the tunnel. A separate simulation drives the entire Redline event. The fleet check restores an older profile.
- The traffic test runs two identical simulations at 90 Hz over 120 frames with three physics steps per frame. Preparing matrices only for the final step reduced writes from 5,659 to 1,885. The visible transform arrays matched for every frame.
- Midnight Run completed all eight gates in 31.17 s and earned 3,200 CR. The rounded FPS counter measured 86 median and 73 at the 10th percentile in a 1366 by 768 viewport with adaptive rendering. This run does not establish an overall frame rate improvement. The old version measured 88 and 71 in its earlier full suite.
- Three six-location loops ended with 416, 417 and 419 geometries. Texture and program counts held at 20 and 29. This short check does not establish long-session stability.

## Scope

Normal driving still uses wheel samples and planar chassis contacts. Pedestrians at crossings are visual agents. The air unit uses simplified downtown corridors and cover zones. Individual obstacles outside downtown can intersect its path.

![Wet city intersection](screenshots/rain24.jpg)

![Crest impact](screenshots/crestRoll.jpg)

## Historical results for CYBER POLICE 2.3.0

All 44 Node tests passed. All ten Chrome checks ran against the offline build with no page errors or console errors. The existing Rapier initialization warning remains. Chrome used a 1366 by 768 viewport and adaptive resolution for desktop runs. Mobile checks used touch emulation.

## Crashes and movement

The collision test gives each car an initial diagonal velocity of 29 m/s along each horizontal axis. After the wall strike, each car inverted, recovered within the time limit, retained its boost and accelerated again. Tests also covered manual recovery, frontal strikes, the motorcycle, brake heating and cooling, the door on either side, both sidewalk lanes and all nine events in heavy rain. Chrome verified damage, manual and automatic recovery, brake glow, climbing, hangar service, profile switching and an older save.

The chassis uses actual Rapier angular motion during a rollover. The initial angular velocity is estimated from lateral speed loss. The support plane follows road height without matching its slope. The brake heat calculation is visual. Driver transitions use procedural poses and can intersect bodywork near the seat.

## Performance

- On Summit Pass, 118,200 elevation queries took 9 ms in each of three warmed runs, compared with 91, 97 and 96 ms for 2.2. Each run sampled the center and both 3 m offsets at 197 points, repeated 200 times. Checksums matched. A separate test compares the index with an exhaustive segment search at seven offsets, including off-road positions.
- Three six-location loops ended with 416, 417 and 417 geometries, 20 textures and 29 shader programs. Reflected cameras had no attached cockpit children. This is a short renderer allocation test.
- Midnight Run finished in 31.18 s for 3,200 CR. Measurements below are rounded in-game counter samples. Hardware load and dynamic resolution can affect them. The terrain benchmark measures a separate part of the engine.

| Build | Median FPS | 10th percentile FPS |
| --- | ---: | ---: |
| 2.2 isolated retest | 88 | 84 |
| 2.3 full suite | 88 | 71 |
| 2.3 isolated retest | 88 | 84 |

![Oblique impact](screenshots/sparks.jpg)

![Driver stepping out](screenshots/door.jpg)

## Historical results for CYBER POLICE 2.2.0

All 35 Node tests passed. All nine offline browser checks completed in headless Chrome without page errors or console errors. The Rapier initialization deprecation warning remains.

- In heavy rain, the simulated stock vehicle finished Lifeline via the crest in 40.46 s and the tunnel in 40.30 s. The Chrome keyboard driver took the tunnel and won 6,200 CR in 40.41 s.
- The hangar check placed the vehicle outside, drove through the opening and into the wall, placed the damaged car on the pad and selected service. It checked boost and damage, exited and reentered the car, saved, reloaded and continued inside the hangar. Separate tests cover GPS, recovery, service eligibility and collision penalties.
- The legacy profile retained its records and inventory, with the ninth result slot initialized to zero. Mobile layout and acceleration checks used Chrome touch emulation. No physical phone or controller was tested.
- Three loops across six locations including the airport ended with 417, 418 and 418 geometries. Texture and shader program counts stayed at 20 and 29. This is a short allocation check.
- At the origin the minimap issued 73 rectangle fills and 7 circle paths, down from 129 and 24 on version 2.1. At the airport junction the count was 1 and 2, down from 129 and 24. Measured with an empty profile and a 360 px square map. The full map retains all blocks.

## Midnight Run

In a 1366 by 768 viewport with adaptive rendering, version 2.2 completed the race in 31.18 s and earned 3,200 CR. Median FPS was 55 and the 10th percentile was 48. Version 2.1 retested in the same session measured 53 median and 45 at the 10th percentile. These are samples of the rounded in-game frame counter. Adaptive resolution and machine load limit comparisons. The minimap counts measure drawing commands directly.

![Sora service bay](screenshots/service.jpg)

![Lifeline dispatch](screenshots/lifeline.jpg)

## Historical results for CYBER POLICE 2.1.0

The production build passed 28 Node tests including all eight events in heavy rain. New cases cover the airport jump and landing, motorcycle lean recovery, a losing finish against three rivals and a jump short of the required distance.

All seven local-file Chrome checks passed with no page or console errors. The fleet check loaded an older save. A second driver retained its name and power upgrade after reload while the first driver retained stock power. Three rivals passed a stationary player. Air Mail recorded a 41.42 m landing and paid 3,900 CR. The full Crown Circuit win was tested in simulation.

Three passes through six locations ended with 417, 418 and 418 geometries, 20 textures and 29 shader programs each pass. Reflection cameras had no attached cockpit children. This is a short allocation check.

Midnight Run finished in 31.19 seconds with all eight gates and 3,200 CR after the final shader optimization. Chrome used a 1366 by 768 viewport with default adaptive rendering. The figures below are rounded game counter samples.

| Build | Median FPS | 10th percentile FPS |
| --- | ---: | ---: |
| 2.0 retested during this session | 61 | 48 |
| 2.1 before shader split, first run | 53 | 46 |
| 2.1 before shader split, second run | 56 | 45 |
| 2.1 separate sun shader and CPU shadow parameters | 59 | 48 |

Race, expansion and soak were repeated after splitting the shader. These short headless tests depend on hardware load and internal resolution. The race excludes public traffic, so it does not measure the savings from distant traffic collision culling.

![Crown Circuit start](screenshots/crown.jpg)

![Morning at Azure Bay](screenshots/sunrise.jpg)

## Historical results for CYBER POLICE · Version 2 verification

## Build and gameplay

Node 24.24.0 and npm 10.9.2 were used with the pinned package lock. Verified the Vite development server and production bundling, including the offline HTML. The shipped assets and WebAssembly run from a local file. A separate clean extraction installed all packages from the local npm cache, passed 22 tests and produced a byte-identical Play.html. The browser still prints the Rapier initialization warning recorded below.

All 22 Node tests passed. Four cover wheel contacts and bank on sloping roads, spring response and load transfer, recovery on outer roads, and panel deformation and restoration. The remaining 18 include the original seven checks, three additional complete courses, GPS and elevation checks, pursuit activation, interception and escape, Redline with five levels of pursuit, vehicle purchases, credit and achievement rules, property and locker access and the solar cycle.

| Heavy-rain driving regression | Elapsed | Passed | Target |
| --- | ---: | ---: | ---: |
| Midnight Run | 30.97 s | 8 / 8 | 51 s |
| Voltage | 57.88 s | 9 / 9 | 68 s |
| Night Courier | 51.92 s | 8 / 8 | 75 s |
| Skyline Express | 51.58 s | 9 / 9 | 78 s |
| High Road | 89.47 s | 41 / 41 | 106 s |
| Redline | 68.93 s | 9 / 9 | 84 s |

The standard driving loop tests route geometry and timing. The additional Redline test starts the patrol, checks roadblock colliders and helicopter activation, reaches level five and completes the course in 68.92 seconds. The game has a separate countdown.

## Chrome measurements

All six browser checks passed on the production HTML. The runner asserts that there are no page exceptions or console errors. The suite covered custom settings, key reassignment, GPS, camera cycling, simulator pause, restart, saving, loading and a 2,166,018-byte PNG photo export. The other checks covered touch layouts, fleet progression, locker climbing and dent repair, repeated district loads and a complete race.

- An automated keyboard run of the standalone Midnight Run passed all eight gates in 31.16 seconds, earned 3,200 CR and unlocked First Light. In a 1366 × 768 Chrome viewport with adaptive rendering on Intel UHD via ANGLE D3D11, the in-game frame counter showed a median of 86 FPS and a 10th percentile of 78 FPS. An earlier version 2 run before the reflection-camera fix measured 68 and 50 respectively. System load and resolution scaling affect these results. These are samples of the rounded game counter during individual runs.
- Repeated six-area traversal three times. At the same return point Three.js reported 417, 418 and 418 geometries, 20 textures and 29 shader programs. Across 857 mirror draws, the reflection camera retained zero children. These counts cover a short rendering regression and do not measure whole-process memory.
- Verified the dealership and legacy save migration in temporary browser profiles. Purchased all three new models, equipped a suit, bought a medkit, bought the Hikari villa, traveled there and restored an independent manual checkpoint. Tested the cockpit HUD and steering, turn indicators, locker climbing, collection, damage, recovery, health and repair spending.
- Visually inspected title, garage, vehicle previews, cockpit, chase camera, map, pursuit, bridge, tunnel, airport, hillside houses, day and night lighting, driver, photo mode, race finish and touch layouts. The touch accelerator was exercised in a phone-sized Chrome viewport. Real multitouch hardware, physical gamepads, long stability runs and fixed 4K throughput remain unverified.

![Bay crossing](screenshots/bay.jpg)

![Tunnel](screenshots/tunnel.jpg)

![Cockpit](screenshots/cockpit.jpg)

![Dealership](screenshots/dealership.jpg)

## Archived first playable verification

The following notes record the original v1 baseline for comparison.


### Production and gameplay checks

- Project installed with npm 10.9.2 on Node 24.24.0. npm was bootstrapped in the workspace because the machine exposed Node alone. No global installation was required.
- Vite 7.2.4 development server launched successfully. The production build and offline packaging completed. The standalone game was opened directly as a local file in headless Chrome on Windows.
- All **7 Node tests passed**. Replay the deterministic checks with `npm test`. The last three runs use a waypoint follower in `test/driver.js`. They simulate throttle, brake and steering through the 90 Hz physics loop without moving the vehicle directly.
- **Midnight Run** also passed end to end in the standalone browser edition. Automated keyboard events drove through all eight gates in 31.13 s. The results screen awarded 3,200 CR. No browser console errors were seen. Rapier 0.19.1 emits an initialization deprecation warning inside its bundled WebAssembly loader.
- On the final automated race run at a 1366 × 768 viewport with default adaptive rendering on Intel UHD Graphics via ANGLE D3D11, the game frame counter measured a **61 FPS median** and **53 FPS 10th percentile**. These are rounded in-game FPS samples during one run. They include adaptive resolution and do not measure fixed 1080p or 4K throughput.

| Physics regression | Time | Gates passed | Target |
| --- | ---: | ---: | ---: |
| Midnight Run | 30.97 s | 8 / 8 | 51 s |
| Voltage | 57.87 s | 9 / 9 | 68 s |
| Night Courier | 51.92 s | 8 / 8 | 75 s |

### Browser coverage during development

- Visually reviewed desktop title, vehicle front and rear, chase and hood cameras, wet roads, dynamic lights, countdown, gate approach, garages, walking, jumping, menu panels, map, race results and phone layouts.
- Exercised throttle and steering, wall collision, headlights, boost, four camera positions, pause, restart, driver exit and reentry, garage paint and power upgrades, graphics presets, FPS display, keyboard rebinding, GPS selection and reopening the map.
- Verified that pause kept the vehicle stationary, manual save and Continue restored its previous road position, and photo export created a non-empty PNG.
- Checked touch-mode layouts at 844 × 390 and 390 × 844 and exercised the accelerator with a pointer. Physical-device multitouch, actual gamepads, Safari, Firefox, extended play and high-resolution performance remain unverified.

## Latest captured frames

![Title screen](screenshots/title.jpg)

![Midnight Run in play](screenshots/race.jpg)

![Phone layout](screenshots/mobile.jpg)
