# Huylighting Stage Visualizer

A browser-based stage visualizer prototype with a Depence-inspired workspace layout, simultaneous 3D perspective and 2D top view, a built-in fixture library, an inspector, and a demo cue timeline.

## Open

GitHub Pages: https://huylighting.github.io/spark-sim/

The page loads Three.js from a CDN for the 3D viewport. An internet connection is required for that library. If the 3D library is unavailable, the rest of the interface may still load but the 3D scene will not render.

## Current prototype features

- 3D stage deck, truss, backdrop and fixture objects.
- 2D top view with selectable and draggable fixtures.
- Built-in demo library: Moving Head, LED Wash, LED Bar, Sparkular, Haze, Truss and LED Wall.
- Inspector controls for position, rotation, color, intensity and visual Sparkular particle settings.
- Demo cue timeline and local simulation playback.
- Receive-only Art-Net input; no DMX output and no real-device control.

## Controls

- Select a fixture in either viewport or the Fixtures list.
- Add devices from the left Library or top toolbar.
- Drag objects in the 2D top view to reposition them.
- Edit transform values in the Inspector.
- Select a Sparkular and choose **Preview Effect**, or press **Chạy mô phỏng**.

## Save / Load

**Lưu show** downloads `spark-show.json` (fixtures, positions, rotation, settings, cues). **Mở show** loads it back and replaces the current stage.

## Art-Net input (receive only)

The GitHub Pages site cannot receive Art-Net. Run it locally (needs Node.js):

```
cd spark-sim
npm install
npm start
```

Open http://127.0.0.1:8080, select a fixture and set **Universe** (Art-Net numbering starts at 0) and **Address** (0 = not patched).

- Sparkular (2CH-N): CH1 = height level, CH2 240-255 = pre-heat on. No spray without it.
- Lights: one dimmer channel.
- The app never sends Art-Net or DMX.

## Scope and limitations

This is an early visual prototype, not a complete Depence replacement. The 3D scene uses simplified placeholder models and visual particle effects. Fixture profiles, advanced beam optics, media server/video playback, and show-file import/export are not implemented yet.

All controls operate on local visual demo data only. This app does not transmit DMX or control stage equipment.