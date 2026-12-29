# CYBER POLICE development handoff

## Baseline

The v1 source, standalone build, tests and documentation were present. No prior PROGRESS.md was found. The baseline archive and playable file were backed up before edits. All seven original tests passed. Continue from this project directory with the commands in README.md.

## Version 2.0.0

- Full map with 10 districts. The original city now connects to three bridges, an airport, an industrial port, a tunnel and a 66 m high mountain drive. Outer areas stream in and out. GPS routes follow a connected road graph.
- A 12-minute sun and moon cycle, selectable hours, storm lightning and thunder, wet asphalt and water shaders, depth of field for photos, ambient occlusion and staggered environment captures on High or above.
- The Vesper, Talon SUV, Kestrel motorcycle and Nova hypercar have selectable bodies and different handling. The bike has a narrower collision shape. Z and X control signals. C cycles through the original four cameras and a cockpit. New showroom purchases, driver colors, medkits, health, damage, repairs, property travel, driver achievements, an independent manual position and existing autosave.
- Three additional events, 16 total caches, police pursuit with five levels, physical roadblocks, sirens, helicopter tracking, escape and capture. Lane changes and nearby pedestrian reactions in free roam. Downtown has 108 active cars. Another 12 drive the bay loop.
- Verified the legacy profile in Chrome. All four vehicles, buying property, traveling and loading a manual save worked. All six routes were driven in the 90 Hz regression loop. The separate Redline test also ran with pursuit enabled.
- Climb the eight violet supply lockers by moving toward the marked edge while holding Jump. Kits go to the shared inventory. Driver health, paint finish wear, repairs, switchable signals, moving door panels, skid trails and a live instrument cluster are implemented.
- Added Custom graphics settings, distant traffic meshes, cached map legs and stationary reflections. Mirror cameras copy the view without cloning the attached cockpit. Outer chunks release their geometry when the player leaves the area.
- Wheel heights, four spring and damper responses and load-dependent grip run at 90 Hz. The motorcycle uses paired axle samples at its centerline. A collision records its local impact direction. Cars update the affected panel vertices and the garage restores the original geometry.
- The browser save key remains nr2099.v1. Preserve the first three event indices, first eight cache indices, existing binding keys and model order during future changes.

## Version 2.1.0

- Added the illuminated crest on the central airport approach. Grade changes can launch the vehicle. The simulation integrates vertical velocity, wheel droop, airborne pitch and touchdown response. The motorcycle leans with lateral acceleration. Shadows soften in flight and spray and skid marks stop.
- Crown Circuit has three independently paced non-contact rivals, weather-sensitive braking, different lines, live ranking and map markers. Air Mail measures a landed jump against a 20 m minimum. The two events follow the six original event IDs.
- Three named driver slots share settings. Slot one keeps the original profile key. New slots use profile.1 and profile.2 under the existing prefix.
- Added optional sun rays and flare with depth sampling. Distant traffic continues moving while its collision bodies are disabled beyond 105 m and reactivate within 85 m. Crowd animation updates are capped at 48 Hz.
- Production build and all 28 Node checks passed. All seven offline browser checks passed. See QA.md for measurements.

## Version 2.2.0

- Extended the airport road graph and physical barriers with a service spur at (1040, 156). The covered hangar has a walkable interior, a GPS marker, strip lighting, repair cabinets and a marked service pad at (1115, 156). Moved the aircraft flight path clear of the building. The roof shelters the camera from rain and breaks helicopter tracking.
- The Sora button or rebindable B key repairs the active vehicle and refills boost when stopped on the pad outside events and pursuits. Ownership also restores health. Property fast travel and paid garage repairs still work.
- Added Lifeline at event index 8, with two six-gate routes from Sora. Turning south selects the tunnel. Turning north selects the crest. A hard impact adds three seconds. Both routes share a record. Existing save keys, event order and Series champion criteria remain unchanged.
- Reduced redundant HUD writes and offscreen minimap drawing. Road shading skips daytime work at night and limits local vehicle lighting calculations by distance. The final pass skips blend samples in flat areas and when bloom is off.
- All 35 automated Node tests and nine browser checks passed, including both Lifeline routes, damage cooldown, the airport junction, collision wall, recovery and service restrictions. QA.md contains offline test results.

## Version 2.3.0

- Added a 3D crash state for the Vesper, Talon and Nova. A sharp loss of lateral velocity at speed can trip the car. Rapier integrates translation, spin and contact with a temporary road-relative floor. Automatic recovery restores the normal controller and preserves remaining boost. R still returns to the last race checkpoint or a safe road. Garage, save and exit actions are unavailable during the roll.
- Added a pooled spark effect with gravity and bounce. Disc heat follows braking power, airflow and rain and drives visible rotor glow. Bike lean response changes with speed and carries angular momentum in flight.
- Added procedural seated and standing poses with side-aware door selection. Controls switch immediately. Pedestrians follow opposing sidewalk routes with rounded corners, distance-based stride, locker avoidance and nearby reactions.
- Indexed Summit Pass road segments in 32 m cells with a full-search fallback beyond the 24 m margin. Shared one screen triangle across post-processing passes, limited instance buffer updates to populated ranges and culled pedestrians in groups by block.
- Kept save keys, event IDs and property data unchanged. All 44 Node tests and ten offline browser checks passed. See QA.md for performance and verification.

## Version 2.4.0

- Severe impacts now create a temporary Rapier triangle mesh on graded roads. The local patch is 24 m square, sampled at 1 m intervals and recentered after 8 m. Vertical rebasing keeps the vehicle close to the existing road-relative barriers. Level streets retain their cheaper flat collider.
- Added 49 signal-controlled pedestrian crossings alongside the original 512 sidewalk pedestrians. Crossing traffic stays out of races. Vehicle approaches, lamps, embedded crossing lights and walkers use the same phase clock, including amber and all-red clearance. Fixed the orientation of the original lamps.
- Added nearby rain ripples to wet reflections on High and above. Traffic physics still updates at 90 Hz, with instance transforms prepared on the last physics step of each frame. District visibility checks use squared distance.
- A separate helicopter controller anticipates motion, banks into turns, uses street waypoints around city blocks and loses tracking under cover. A map marker shows its position and tracking state. Save keys and all nine event IDs are unchanged.
- All 50 Node tests and 11 Chrome checks passed. See QA.md for measurements and known limitations.

## Reproduction

From the directory containing package.json, run npm install, npm test and npm run build. Use npm run dev for local editing. Open dist/Play.html to check the offline game. Run npm run test:browser with Chrome installed. README.md explains controls, setup and test selection. QA.md records the measured results.

## Remaining work in priority order

1. Extend terrain mesh contact to regular driving and physical motorcycle balance. Normal driving still uses planar chassis collisions. Tire height and spring forces use the road surface separately. Dents modify visible car bodywork while the collision hull stays unchanged. Retain the existing slope, recovery, damage and handling checks.
2. Extend the Sora interior work to the city garage, loft, villa and airport terminal. The loft and villa currently give fast travel and service. Build fuel stops, parking levels, extra interchanges and more unique residential art. The highway spans use the same traffic system as the city with an independent route.
3. Extend climbing to arbitrary ledges. Align hands and feet with the door and seat, especially when entering from behind the car. Connect the sidewalk loops and signal crossings into longer pedestrian journeys with destination schedules.
4. Expand traffic routing beyond the existing lanes. Improve how patrols handle complex junctions. Extend helicopter obstacle checks to individual bridge towers, aerial cables and aircraft. Midnight Run uses a timed non-contact rival. Expand the Lifeline route choice into longer mission chains and extend the Crown Circuit opponents beyond their fixed racing lines.
5. Keep the tested WebGL 2 path while exploring WebGPU. Roads and water use planar reflections. Day shadows and ambient occlusion are approximations. Evaluate ray-marched screen-space reflections, shadow maps, volumetric fog and light scattering, temporal antialiasing, more detailed surfaces and compressed textures. Outer regions stream through a main-thread creation budget. Consider workers to prepare large meshes.
6. Test physical phones, controllers, slower integrated graphics, high-resolution targets, Safari and Firefox. Extend the automated soak to long sessions and record frame time percentiles and memory counters on several devices. Preserve offline distribution and migration of older profiles.

