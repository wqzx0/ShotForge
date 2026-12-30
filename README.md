# ShotForge

A local screenshot editor by [WQZX](https://github.com/wqzx0). Turn a screenshot into a polished image for a README, portfolio, or product announcement. The editor runs in your browser without accounts, uploads, or watermarks.

![ShotForge editing a screenshot with a window frame and a mesh background](docs/preview.png)

## Features

- Drop, paste, or import PNG, JPG, JPEG, WebP, and AVIF images. Replace an image while keeping its design.
- Choose from 36 backgrounds, 12 design presets, six shadows, and six window frames plus frameless mode.
- Adjust padding, crop, position, rotation, color, and scale. Compare the original with the edited preview.
- Add text, arrows, shapes, numbered markers, highlights, blur, pixelation, and solid redactions.
- Export PNG, JPEG, or WebP at 1×–4×, original image dimensions, or a custom size. Copy a PNG directly to the clipboard.

## Run locally

Install Node.js 22.12 or newer and npm. From the project folder, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **Import** or paste a screenshot. Drag the image to reposition it. Use the sidebar to adjust the design, then choose **Export**.

## Development and static hosting

```sh
npm test
npm run build
npm run preview
```

The build produces `dist/` with relative asset paths. Publish its contents to any static host or a GitHub Pages branch. Use HTTPS or localhost for clipboard access. When the browser blocks clipboard writing, ShotForge downloads a PNG instead.

For browser tests, build first, then run

```sh
npx playwright install chromium
npm run test:browser
```

## Keyboard shortcuts

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Paste / open | Ctrl+V / Ctrl+O | Cmd+V / Cmd+O |
| Undo / redo | Ctrl+Z / Ctrl+Shift+Z | Cmd+Z / Cmd+Shift+Z |
| Export | Ctrl+S | Cmd+S |
| Copy image | Ctrl+Shift+C | Cmd+Shift+C |
| Fit to screen | Ctrl+0 | Cmd+0 |
| Zoom | Ctrl+Plus / Minus | Cmd+Plus / Minus |
| Remove selected annotation | Delete | Delete |
| Cancel or leave fullscreen | Esc | Esc |

## Privacy and export

All processing happens in memory. Browser storage contains design settings, favorites, and custom presets. Uploaded screenshots, background images, and icons are excluded. Reloading clears the images and annotations. Export re-encodes the canvas without the source file's metadata or editable layers.

Use **Redact** for sensitive content and inspect the downloaded result. Blur and pixelation can leave information recognizable. PNG supports transparency. JPEG uses a white matte. Custom dimensions preserve the composition's aspect ratio and may introduce margins.

The editor limits images and output to 8192 pixels per side and 32 megapixels. The file size estimate uses a reduced preview. Image decoding and format support depend on the browser.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance. ShotForge is released under the [MIT License](LICENSE). Geist and Geist Mono are bundled through Fontsource under the SIL Open Font License.
