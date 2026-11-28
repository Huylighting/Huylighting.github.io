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
- No DMX output and no real-device control.

## Controls

- Select a fixture in either viewport or the Fixtures list.
- Add devices from the left Library or top toolbar.
- Drag objects in the 2D top view to reposition them.
- Edit transform values in the Inspector.
- Select a Sparkular and choose **Preview Effect**, or press **Chạy mô phỏng**.

## Save / Load

**Lưu show** downloads `spark-show.json` (fixtures, positions, rotation, settings, cues). **Mở show** loads it back and replaces the current stage.

## Scope and limitations

This is an early visual prototype, not a complete Depence replacement. The 3D scene uses simplified placeholder models and visual particle effects. Fixture profiles, advanced beam optics, media server/video playback, and show-file import/export are not implemented yet.

All controls operate on local visual demo data only. This app does not transmit DMX or control stage equipment.
## Visualizer Input (Demo)

Open **Visualizer Input** in the toolbar and press **Connect Demo Input**. Adjust intensity, pan, tilt and color to apply a demo frame to virtual Moving Head/Wash fixtures. This is an in-browser demonstration only: it does not create a network listener, receive MA2 data, send Art-Net/DMX, or control real equipment.
