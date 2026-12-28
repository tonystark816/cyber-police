# NEON REIGN 2099

**First playable · Kairo City, Downtown · v1.0.0**

Race a Vesper VX–01 through a rainy, neon-lit city at night. This release covers a single dense district, one customizable player car and three repeatable events. The wider game is still in development.

## Play immediately

Open **Play.html** in a desktop browser with hardware acceleration and WebGL 2 enabled. The downloadable standalone file embeds the renderer, physics WebAssembly, fonts, billboards and music. It can run offline. Use a normal browser tab if a file previewer blocks scripts. The game starts audio after your first interaction.

1. Choose **Start race**, then **Midnight Run**. Hold W during the countdown.
2. Go straight through the first yellow gate. Slow down for a right at gate two. Aim for about 50–65 km/h on tight corners. The yellow banner shows the upcoming turn and distance. A red cue means it is time to brake.
3. Follow the yellow line on the minimap and pass through all eight gates in order. Use Shift on straights. The cyan bar tracks boost.
4. If stuck, press R. During an event this returns you to your last checkpoint with the timer still running.

**Free roam** starts at the central intersection. Drive in traffic, explore on foot and collect eight cyan caches for 850 CR and 250 XP each. Open the map and pick a street for a GPS route. Spend credits on power and grip in the garage. Choose from seven paint finishes for free.

## Events

| Event | Objective | Gates | Target | Win payout |
| --- | --- | ---: | ---: | ---: |
| Midnight Run | Race a non-contact pace car | 8 | 51 s | 3,200 CR |
| Voltage | Beat the clock on a longer route | 9 | 68 s | 4,600 CR |
| Night Courier | Deliver cargo. Heavy collisions add 3 s | 8 | 75 s | 5,100 CR |

The race uses a scripted pink pace car and a fixed finish time. Public traffic is removed for events. Finishing the race in second still records your time. The other events end at their deadline. A win awards 600 XP. Other results award 150 XP and 350 CR. Every 1,000 XP increases your level.

## Controls

| Key | Driving | On foot |
| --- | --- | --- |
| W / S | Accelerate / brake, then reverse | Forward / back |
| A / D | Turn left / right | Move left / right |
| Shift | Boost | Sprint |
| Space | Handbrake | Jump |
| Left Ctrl | — | Crouch |
| E | Exit at a stop in free roam | Enter within 4.4 m |
| Drag mouse or finger | Orbit the chase camera | Rotate view |
| C | Chase, low chase, hood, tracking | — |
| F | Toggle headlights | Toggle parked headlights |
| R | Recover on road or at last gate | Return to car |
| M | Open or close map | Same |
| G | Garage in free roam | Same |
| T | Events in free roam | Same |
| P | Photo mode. Drag to orbit, scroll to zoom and save a PNG | Same |
| Esc | Pause / back | Same |

Open **Controls** to reassign keys. Select the binding, then press the new key. Assigning a key already in use swaps the two bindings. Escape cancels rebinding.

**Touch** works best in landscape. Use the left arrows to steer and the right arrows to accelerate and brake. Hold Drift or Boost alongside the arrows. Tap the minimap to navigate, the flag for events, the car to enter or exit, the camera to cycle views and the circular arrow to recover. On foot, Low crouches, Jump jumps and Run sprints. The pause menu gives access to headlights, settings and photo mode. Tap + or − to zoom in photo mode.

**Standard gamepad** support is optional. Use RT and LT to drive, the left stick to steer, the right stick to look around, A for boost, B for handbrake, Y to enter or exit, X to recover, LB to cycle cameras, View for map and Start to pause. Use a pointer for menu choices. Gamepad mappings have not been tested on a physical controller.

## Save data

Position and heading autosave every ten seconds in free roam. **Pause → Save drive** saves immediately. Select **Continue drive** from the title screen to restore the car. When walking, the saved position is the parked car. Race checkpoints are session-only. Rewards, upgrades, paint, caches, records and preferences persist in browser local storage. A different browser, site address, server port or local file location may have separate saves. Private browsing and blocked storage can prevent persistence.

## Run from source

Use Node.js 22.12 or later in the 22 series, or Node.js 24 with npm. Development was verified with Node 24.24.0 and npm 10.9.2. Extract the source ZIP, open a terminal in the directory containing package.json and run the following commands.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, normally http://127.0.0.1:5173/. For mobile testing on a trusted network use `npm run dev -- --host 0.0.0.0` and visit the printed network URL on the same Wi-Fi. Stop the server with Ctrl+C.

```sh
npm test
npm run build
npm run preview
```

Vite emits **dist/index.html**, **dist/assets/** and **dist/THIRD-PARTY.txt** for static hosting. The post-build step creates **dist/Play.html** for double-click use. Distribute that file on its own or host the complete dist directory. The raw source index.html requires the Vite server. Do not open it directly.

## Rendering and performance

- Start on High for a capable desktop. Mobile and lower-core devices start on Medium. Low turns off the bloom pass. Ultra and Cinematic increase reflection resolution, detail range and the automatic pixel ratio cap.
- Choose automatic sizing or a 720, 1080, 1440 or 2160 pixel vertical target. The renderer preserves display aspect ratio within hardware and memory caps. Adaptive resolution reduces internal dimensions during slow frames. Disable it for a fixed target.
- Enable **FPS display** for the measured frame rate and actual render size. Lower the preset, switch off bloom or select 720p if performance drops. Speed blur is optional.
- Dynamic weather varies rainfall and fog over time. Clear, Drizzle, Heavy and Storm let you fix the target. The road retains some moisture even in clear weather. Sound effects, background music and ambience have independent volume controls.
- This version uses WebGL 2 and GLSL. The renderer uses half-float targets when available and falls back to 8-bit targets. A reflected camera supplies wet road reflections. A baked-at-launch environment capture lights the car. Exposure, glow, directional edge smoothing and an ACES-style curve are handled in the final pass.
- The city is generated at startup from a deterministic seed. Visibility is managed by sector distance and frustum culling. Street fixtures are batched. Cars and pedestrians are instanced. Rain and splashes animate on the GPU. Tire spray uses pooled particles.

## Source guide

| Files under src | Responsibility |
| --- | --- |
| main.js, common.js | Startup, game loop, screen state, shared geometry and math |
| render.js, road.js, atmosphere.js, effects.js | WebGL passes, road shader, weather particles and vehicle effects |
| environment.js, landmarks.js, textures.js | 64 city blocks, building facades, elevated train, orbital sculptures, underpass, aircraft and signage |
| physics.js, vehicle.js, camera.js | Fixed 90 Hz Rapier simulation, vehicle mesh and lights, camera rig |
| character.js, traffic.js, weather.js | Animated driver, free-roam traffic, pedestrian motion, rain and storm transitions |
| missions.js, map.js, storage.js | Events, routes, checkpoints, caches, records and player progression |
| ui.js, brand.js, style.css, input.js | Menus, wordmark, HUD, key bindings, touch and controller input |
| audio.js, midnight.mp3, ads.png | Procedural effects, score and billboard atlas |

## Verification

The Node test suite exercises acceleration, shifting, braking, boost, reverse, collision at buildings and perimeter, recovery, route geometry, checkpoint ordering, cargo penalties, timeouts and a complete heavy-rain run on every course. The test driver sends normal throttle, brake and steering inputs through the same physics loop used in play.

Chrome browser checks covered the Vite project and self-contained build, menu and HUD screenshots, driving, jumping, exiting and entering, garage purchases, settings, key remapping, GPS, pause, save and restore, event restart, touchscreen layouts and photo export. Mobile checks used emulated phone viewports. See QA.md for measured results and remaining checks.

## Scope and development backlog

This is the first playable milestone. Its focus is a single approximately 0.86 km by 0.86 km downtown grid. Vehicle motion uses arcade steering and a speed-dependent lateral grip model with planar rigid-body collisions. Wheel motion, pitch and roll are visual. The car and driver use original procedural meshes. NPCs follow simplified lane and sidewalk rules. Street furniture and pedestrians are decorative. Entering a car switches control immediately.

Further work includes the following.

- Expand the road network to distinct residential, industrial, waterfront, airport, villa, mountain and underground districts. Add highways, accessible properties and true asynchronous sector streaming.
- Add vehicles, interiors, functioning doors, a cockpit view, four-wheel suspension, deformation, tire wear, richer driver animation, climbing, health, inventory and character customization.
- Build reactive drivers, lane changes, pedestrian avoidance, five-level police pursuit, roadblocks, helicopter tracking and additional missions. Expand the economy with dealerships, property, achievements and multiple named save slots.
- Develop a 24-hour cycle, sun and moon, standing water and more atmospheric effects. Explore WebGPU, temporal antialiasing, moving reflection probes, full shadow mapping, ambient occlusion, volumetric lighting and depth of field.
- Profile physical phones and controllers, extend accessibility options, test more GPUs and browsers, and conduct longer stability and memory tests. A steady 60 FPS on every device has not been established.

## Assets and credits

The VX–01, pilot, city geometry, signage, logo and material maps are original to this project. The four fictional poster designs were generated for the game with OpenAI image generation. The 48-second instrumental score was generated with OpenAI Sound and encoded as MP3 for the game. Engine, tires, impacts, passing traffic, wind and weather effects are generated with Web Audio. No remote media is required.

Three.js, Rapier, Barlow Condensed and Chakra Petch are included through npm. Runtime license notices are in public/THIRD-PARTY.txt and embedded in Play.html. The dependency lockfile captures the installed versions.
