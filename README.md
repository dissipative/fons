# Fons Studio

Fons Studio is a generator of algorithmic desktop wallpapers. Choose one of 13 models, a palette, a resolution and a seed, and save the result as a PNG of up to 8K UHD. The same parameters on the same machine always give the same image.

Try it in your browser: <https://dissipative.github.io/fons/>

## Quick start

You need Node.js 22 or newer and npm.

```sh
npm ci
npm start
```

Open <http://127.0.0.1:8787/>. The browser draws the preview, and the server renders the final PNG in a separate process. `HOST` and `PORT` change the address.

### One file, no server

```sh
npm run build
```

Open `dist/index.html` in a browser. The page has no external files, and the browser renders the PNG. Each static host can serve this file.

### Docker

```sh
docker build -t fons .
docker run --rm -p 127.0.0.1:8787:8787 fons
```

## Export from the command line

```sh
curl -f 'http://127.0.0.1:8787/render?id=phase&palette=dark&seed=42&w=5120&h=2880' -o phase.png
```

| Parameter | Values |
| --- | --- |
| `id` | `phase`, `hopf`, `accretion`, `vogel`, `bipolar`, `clifford`, `bathymetry`, `trefoil`, `julia`, `canopy`, `interference`, `resonance`, `gray` |
| `palette` | `dark`, `light`, `color`, `mono` |
| `seed` | An integer from 0 to 999999 |
| `w`, `h` | From 320 to 7680 pixels, maximum 33,177,600 pixels in total, maximum aspect ratio 4:1 |

The server renders one image at a time and stores no images. It replies with 400 for bad parameters and with 429 while it is busy. A render stops after 90 seconds.

Fons Studio is for personal use on your own machine. It has no authentication and no rate limit. If you open it to a network, put it behind a reverse proxy that supplies HTTPS, authentication and a rate limit.

## Details of the output

- A change of resolution keeps the composition. The density of small details can change.
- A portrait image turns the composition by 90 degrees.
- Lines can look slightly different between browsers and the server.
- `gray` calculates the Gray–Scott reaction on a 420 × 250 grid and interpolates it.

`bathymetry` and `clifford` run in WebAssembly with SIMD. The browser divides these two models and `julia` between up to six Web Workers. If WebAssembly SIMD is not available, the same models run in JavaScript, more slowly.

The models are adaptations of Form, a series of wallpapers that the author of this project first made by hand.

## Development

The project is JavaScript with ES modules, plus one AssemblyScript file that compiles to WebAssembly. TypeScript only checks the types, from JSDoc comments.

| File | Purpose |
| --- | --- |
| `src/engine.js` | The models, palettes and parameter limits. The browser and the server share it |
| `assembly/kernel.ts` | The WebAssembly source of the two heaviest models |
| `src/kernel.wasm` | The compiled kernel. Do not edit it |
| `src/app.js`, `src/page.html` | The user interface |
| `src/browser-worker.js` | Runs one part of a render, or draws the final image, in a Web Worker |
| `src/build.js` | Puts the engine and the interface into one HTML page |
| `src/server.js`, `src/worker.js` | The HTTP server and the render process |

```sh
npm run format
make check
```

`make check` runs the format check, ESLint, the type check, and the tests with coverage. ESLint limits function complexity to 16. CI runs the same command on Node.js 24.

After a change in `assembly/kernel.ts`, compile it and commit the new `src/kernel.wasm`. A test fails if the two files do not match.

```sh
npm run build:kernel
```

The JavaScript versions of the same formulas are in `src/engine.js`. Change both. The tests compare their pixels.

To add a model, add an entry to `models` and a function with the same key to `renderers` in `src/engine.js`. The tests and the interface find it from there.

### GitHub Pages

After each push to `main`, CI runs the checks, builds the page and publishes it on GitHub Pages.

For a new repository, do these steps one time:

1. Push `main`. The publish job fails, because the repository has no Pages source.
2. Set **Settings → Pages → Source** to **GitHub Actions**.
3. Run the failed job again on the **Actions** tab.

Track concrete changes in [tasks/](tasks/README.md). Instructions for coding agents are in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
