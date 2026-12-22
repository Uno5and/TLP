# THE LAST PROTOCOL · 最终协议 V0.3

**Live Demo:** [THE LAST PROTOCOL · 最终协议](https://tlp.tcommon.top/)

[中文](README.md) | [English](README.en.md)

Extract the full archive and keep the sibling JS, CSS, `js`, `levels`, and `vendor` directories together, then open `index.html` in a WebGL 2–capable browser. No installation or local server is required. The page loads Three.js r170 from jsDelivr first, falling back to the local bundle on failure or timeout. Audio unlocks after the first keypress or click. Keyboard or landscape touch controls are recommended.

## First Playthrough

Move right from the start and press `Space` to clear the first low wall. Stand on the cyan short rail before the hydraulic gate pillar and press `Q`. Your wave travels along the wired line; switch directions at corners. Reach the golden controller and press `E`, then press `Q` to recall and walk your parked chassis through the gate. Press `F` once for a hint, and a second time for the exact solution.

| Input | Action |
| --- | --- |
| `A` / `D`, Left / Right | Move chassis, or steer signal along horizontal lines |
| `W` / `S`, Up / Down | Move along vertical lines, or choose direction at junctions |
| `Q` | Enter the network from a cyan access rail, blue relay, or wired groove. Press again to recall |
| `E` | Open doors, trigger pulse, read logs, take over a carrier, or initiate handshake. Hold for low-profile scan terminals |
| `Shift` | Slow down early to pass through viscous non-Newtonian fluid |
| `Space` | Jump. While mimicked in a groove, eject along the opening (`A` / `D` + `Space` to the sides, `S` + `Space` to drop) |
| `R` | Abandon chassis, leaving a wreck behind and reconstructing at the checkpoint |
| `Tab`, top-right map | Pause and inspect the wiring map; select discovered zones to view circuits and logs |
| `F` / `H` / `Esc` / `M` | Step-by-step hint, controls guide, pause, mute/unmute audio |

## Wiring & Backtracking

- **Cyan** indicates powered/live lines; **amber dashed lines** indicate breaks. Both your chassis and wrecks can bridge pressure-sensitive contacts. Crossing lines without a solder node do not connect.
- **Blue relay stations** unlock after visiting them on foot. Stand on one, press `Q`, then press Down to enter the underground trunk line. Press Left/Right to pick a station (release the key between stations). Press `E` at the destination to take over the local carrier, or `Q` to cancel and return to your original chassis.
- **Circular coils** release an 8-second pulse when triggered with `E`. Within range, pads stay powered, scanners are disabled, and lit metal access rails and wrecks boost your jump height. The top-right HUD shows the remaining time of the latest pulse.
- While disembodied, your parked chassis is still subject to gravity, weight, and scanners. If it is destroyed, you have a 5-second emergency transfer window (still restricted to wired lines) before reconstructing at the checkpoint.
- **Purple echoes** can be read on any revisit and persist for the current run. Collecting all three changes the ending handshake sequence.
- The pause menu lets you clear wrecks and pulses and return to the checkpoint. Refreshing the page restarts the run (there is no cross-refresh save).

<details>
<summary>Spoilers · Zone 01 Branching & Backtracking</summary>

Leave your chassis on the pressure pad in `01-C`, or branch downward along the bypass to discharge the coil and power the high antenna while energized. Once in `01-D`, you can return to the opening zone via the relay station, bridge the orange break with your chassis or a wreck, and read the first echo. Return to `01-D`, take either the upper interference line or the underground shielded line past the divider, and take over the white chassis.
</details>

<details>
<summary>Spoilers · Zone 02 Launch Timing</summary>

Hold `Shift` to walk slowly before the first pool, release it after exiting to run toward the second pool, climb the ledge, and run off into the third pool. The fixed groove works as an access point: go up then left for the coil, or right for the second echo; recall and eject. In the crossing corridor, wait for the lift groove to lower and the horizontal rail to reach the left side, then eject right; eject again at the right end of the horizontal rail. On the giant wheel, eject right in the upper-right quadrant. For the hunter array, chain through the horizontal rail, lift groove, and wheel rim. Dashed lines preview the initial trajectory; later inputs and collisions alter the landing spot.
</details>

<details>
<summary>Spoilers · Two Routes Through Zone 03</summary>

- **Wreck route:** Press `R` on the pressure plate. Leave one wreck in front of the next high wall, jump onto it, and press `R` again; climb the stacked wrecks over the wall. Jump past the start of the low beam, leave a wreck to the right of the terminal, respawn, and hold `E` at the terminal.
- **Maintenance route:** Stand on the pad, enter the network, and discharge the coil to the upper right; recall and pass through the timed gate. Energize the coil to the left of the high wall, jump from the right end of the access rail, and follow the upper maintenance catwalk. At the end, tap into the overhead cable and route down-right to discharge the coil near the scanner. Recall, drop to the floor, and hold `E` at the terminal. Walk right to the break, enter while energized, and climb to read the third echo.
- **Finale:** Trigger the upper antenna from pad A, follow the line back down to the junction, and move right to take over. On pad B, either leave a wreck or discharge remotely. Cross the patrol area and press `E` at the final terminal.
</details>

## Development & Verification

- `CONFIG` at the top of `js/config.js` centralizes speed, gravity, access distance, turn tolerance, pulse range, scanner, and wreck parameters. `+X` is right and `+Y` is up, measured in pixels and seconds.
- `levels/network.js` defines the electromagnetic graph, wiring, echoes, and maintenance catwalk. Junctions must be split into segments sharing identical endpoints. Other level data lives in `levels/zone01.js` through `zone03.js`.
- `game.js` orchestrates the 120 Hz simulation. `js/carrier.js` manages network access and rail traversal, while `js/mechanism.js` handles circuits and pulses. `art.js` and `js/ui.js` render the scene and map from the same wiring data. The entry point boots via an inline ES module; all other local scripts load as classic script tags for `file://` compatibility.
- Optionally install Node.js 18.12+ and run `node test.cjs` and `node test.cjs --explore`. Both runs simulate from start to handshake and verify at every step that the wave never leaves a line or cuts diagonally across a corner. Changing physics or rail periods may require recalibrating the replay inputs.
- The local Three.js 0.170.0 bundle comes from the official minified module and exposes exports on `window.THREE`. See `vendor/LICENSE.txt` for licensing.
- Design comparisons and playtest notes are in [DESIGN.md](./DESIGN.md) (Chinese).
