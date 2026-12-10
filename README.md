# MAPS — Maps Archiving Political Simulator

A political sandbox. Draw a country on raster layers like in Paint.NET, turn the drawing into states, municipalities, districts and wards, then fill them with data and run elections under any system: first past the post, instant-runoff with preference flows, STV, D'Hondt or Sainte-Laguë. The counts play out on screen.

The whole app is one file, `index.html`. It runs as a website on GitHub Pages or any static host, and as a desktop app for Windows, macOS and Linux (Electron).

## The folders

```
maps/
├── index.html            the whole app (website and desktop)
├── main.js, preload.js   the desktop app's window (Electron)
├── build/icon.png        the app icon (Windows, macOS and Linux icons are made from it)
├── package.json          version, scripts and the desktop-app settings ("build")
└── .github/workflows/
    └── desktop.yml       GitHub Actions: Windows, Mac and Linux installers
```

`node_modules/` and `release/` are made on build and are not committed.

## The website

GitHub Pages serves `index.html` from the main branch: Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / root. The site is at https://achhieng.github.io/maps/ and every commit to `main` republishes it.

## Windows and Mac apps

The **Desktop apps** workflow builds:

- Windows: `MAPS Setup 1.0.0.exe` (installer with a desktop shortcut) and `MAPS-Portable-1.0.0.exe` (runs without installing)
- macOS: `MAPS-1.0.0-x64.dmg` (Intel) and `MAPS-1.0.0-arm64.dmg` (Apple Silicon)
- Linux: `MAPS-1.0.0.AppImage`

To run it: Actions → Desktop apps → Run workflow. When it finishes, the installers are under **Artifacts** at the bottom of the run. To publish them as a release instead, push a version tag (or create a release for tag `v1.0.0` on GitHub):

```
git tag v1.0.0
git push origin v1.0.0
```

The apps aren't code-signed (that needs a paid Apple Developer or Windows code-signing certificate):

- Windows: SmartScreen may say "Windows protected your PC". Choose More info → Run anyway.
- macOS: the first time, right-click (or Control-click) MAPS in Applications and choose Open, then Open again. Or run `xattr -dr com.apple.quarantine /Applications/MAPS.app` in Terminal.

To build on your own computer: `npm install`, then `npm run dist:win` on Windows, `npm run dist:mac` on a Mac, `npm run dist:linux` on Linux. The output goes in `release/`.

## Versions

MAPS 1.0 is the first full release. Raise `"version"` in `package.json` for a new release; the installers and the start screen carry that number.

## What's in 1.0

- New maps start with ready-made layers: Background, Trace (50 % opacity, for tracing a picture), Coastline (blue), States / Provinces (purple), Municipalities (orange), Districts (red) and Wards (green). The brush changes colour with the layer.
- Districts → Convert drawn layers: each border layer becomes its own level of shapes and groups. Only the levels you draw are used.
- Before converting, unclosed shapes are listed one at a time (1 of 12…) with Fix, Skip, Fix all or Ignore. Borders are smoothed (de-pixelated) to an even width.
- Layers panel: ＋ Above and ＋ Below with a type picker, plus delete, move up/down and properties. RASTER, BORDER and VECTOR badges show the layer type.
- Pasted images have Paint.NET-style handles: Shift keeps proportions and dragging outside the box rotates. Raster lines can be bent into curves, and new lines snap to the last line's end.
- Shapes snap to the page centre when moved, and Shift+Alt centres them. Clicking off the canvas deselects.
- Generate population, enrolment and names from ranges (e.g. 55,000–65,000 people, 70–75 % enrolled) with a data year. Export → Excel (.xlsx) writes every level.
- Elections: preference flows per party, automatic two-candidate-preferred counts, STV counts, and an animated count viewer for IRV, STV, D'Hondt and Sainte-Laguë.

All places, parties and people in MAPS are fictional.
