# Contributing to ShotForge

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev` from the repository root.

- Keep rendering in `src/rendering` so previews, exports, and thumbnails share the same pipeline.
- Keep images in memory. Do not introduce analytics, remote processing, or image persistence.
- Add a unit test for geometry or preset changes and a browser test for interactive behavior.
- Verify keyboard access, mobile layouts, and reduced motion for new controls.

Before submitting a pull request, run `npm test`, `npm run build`, and `npm run test:browser`. Install Chromium with `npx playwright install chromium` or set `SHOTFORGE_BROWSER` to an installed Chromium-based browser executable.

Include reproduction steps, the tested browser and OS, and a screenshot for visible changes. Commit the lockfile with dependency changes. Exclude generated output, credentials, and private screenshots.

Contributions are licensed under MIT.
