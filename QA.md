# First playable verification

## Production and gameplay checks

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

## Browser coverage during development

- Visually reviewed desktop title, vehicle front and rear, chase and hood cameras, wet roads, dynamic lights, countdown, gate approach, garages, walking, jumping, menu panels, map, race results and phone layouts.
- Exercised throttle and steering, wall collision, headlights, boost, four camera positions, pause, restart, driver exit and reentry, garage paint and power upgrades, graphics presets, FPS display, keyboard rebinding, GPS selection and reopening the map.
- Verified that pause kept the vehicle stationary, manual save and Continue restored its previous road position, and photo export created a non-empty PNG.
- Checked touch-mode layouts at 844 × 390 and 390 × 844 and exercised the accelerator with a pointer. Physical-device multitouch, actual gamepads, Safari, Firefox, extended play and high-resolution performance remain unverified.

## Captured frames

![Title screen](screenshots/title.jpg)

![Midnight Run in play](screenshots/race.jpg)

![Phone layout](screenshots/mobile.jpg)
