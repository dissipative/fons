# Fons Studio

Fons Studio is a generator of algorithmic desktop wallpapers. Choose one of 13 models, change its pattern, choose a palette, the colors, the glow of the background, the zoom, the line weight, the rotation, a resolution and a seed, and save the result as a PNG of up to 8K UHD. The same parameters on the same machine always give the same image.

Try it in your browser: <https://dissipative.github.io/fons/>

## Quick start

You need Node.js 22.18 or newer in version 22, or Node.js 24 or newer, and npm.

```sh
npm ci
npm start
```

`npm start` builds the page and starts the server. Open <http://127.0.0.1:8787/>. The browser draws the preview, and the server renders the final PNG in a separate process. `HOST` and `PORT` change the address.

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
| `hue` | Optional. The main color, an integer from 0 to 359 degrees |
| `range` | Optional. The width of the hue range around the main color, an integer from 0 to 360 degrees |
| `saturation` | Optional. An integer from 0 to 100 percent |
| `glow` | Optional. The strength of the background and its light, an integer from 0 to 200 percent. Normal: 100 |
| `zoom` | Optional. The size of the drawing, an integer from 50 to 300 percent. Normal: 100 |
| `weight` | Optional. The width of the lines, an integer from 25 to 400 percent. Normal: 100 |
| `rotation` | Optional. The clockwise turn of the drawing, an integer from -180 to 180 degrees. Normal: 0 |

Each model also has one or two parameters for its pattern. All of them are optional integers, and the server ignores the parameter of another model.

| Model | Parameter | Values | Normal | Meaning |
| --- | --- | --- | --- | --- |
| `phase` | `lines` | 40 to 600, step 20 | 260 | Number of lines |
| | `waves` | 30 to 300, step 10 | 100 | Frequency of the large wave, percent |
| `hopf` | `lobes` | 0 to 8 | 3 | Number of lobes |
| | `fibers` | 40 to 600, step 20 | 220 | Number of lines |
| `accretion` | `tilt` | 20 to 300, step 10 | 100 | Height of the disk, percent |
| | `hole` | 20 to 270, step 10 | 100 | Radius of the hole, percent |
| `vogel` | `twist` | -100 to 100 | 0 | Added to the angle between two dots, in 0.01° |
| | `dots` | 500 to 12000, step 100 | 4900 | Number of dots |
| `bipolar` | `distance` | 20 to 260, step 10 | 100 | Distance of the two centers, percent |
| | `density` | 20 to 220, step 10 | 100 | Number of circles, percent |
| `clifford` | `shape` | 1 to 12 | 1 | One of 12 tested shapes |
| `bathymetry` | `contours` | 4 to 50 | 21 | Number of contour lines |
| | `folds` | 0 to 400, step 10 | 100 | Strength of the folds, percent |
| `trefoil` | `loops` | 2 to 7 | 3 | Number of loops |
| | `tube` | 25 to 170, step 5 | 100 | Radius of the tube, percent |
| `julia` | `shape` | 1 to 12 | 1 | One of 12 tested shapes |
| `canopy` | `spread` | 30 to 250, step 10 | 100 | Angle of the branches, percent |
| | `growth` | 80 to 105 | 100 | Length of the next branch, percent |
| `interference` | `wavelength` | 30 to 400, step 10 | 100 | Length of the waves, percent |
| | `height` | 0 to 300, step 10 | 100 | Height of the columns, percent |
| `resonance` | `rays` | 2 to 32, step 2 | from the seed | Number of rays |
| | `rings` | 1 to 14 | from the seed | Number of rings |
| `gray` | `feed` | 260 to 470 | 367 | Feed rate in 0.0001: from dots to a dense pattern |
| | `growth` | 10 to 130, step 5 | 100 | Time of the reaction, percent |

The server renders one image at a time and stores no images. It replies with 400 for bad parameters and with 429 while it is busy. A render stops after 90 seconds.

Fons Studio is for personal use on your own machine. It has no authentication and no rate limit. If you open it to a network, put it behind a reverse proxy that supplies HTTPS, authentication and a rate limit.

## Details of the output

- Without `hue`, `range` and `saturation`, each model has its own colors. In the interface, these sliders then show "Auto". The palette `mono` ignores them.
- With `glow=0`, the background is black, or white in the palette `light`. `glow` has no effect on `julia`, `bathymetry` and `interference`, because their pattern covers the background.
- `zoom` makes the image larger around its center, and it also makes the lines thicker. `weight` changes only the lines. It has no effect on `vogel`, `clifford`, `julia`, `resonance` and `gray`, because they do not consist of lines.
- `rotation` turns the drawing around the center of the image, and the image keeps its size. At 90 degrees, a landscape image cuts the top and the bottom of a wide drawing. A smaller `zoom` shows them. On the preview, two buttons turn the drawing by 90 degrees.
- A change of resolution keeps the composition. The density of small details can change.
- A portrait image turns the composition by 90 degrees.
- On an iPhone, a page with HTTPS opens the share sheet of iOS in place of a download. There, you can save the PNG in Photos or in Files.
- Lines can look slightly different between browsers and the server.
- `gray` calculates the Gray–Scott reaction on a 640 × 360 grid and interpolates it.

`bathymetry`, `clifford` and the reaction of `gray` run in WebAssembly with SIMD. The browser divides these three models and `julia` between up to six Web Workers. If WebAssembly SIMD is not available, the same models run without it, more slowly.

The models are adaptations of Form, a series of wallpapers that the author of this project first made by hand. With the default palette `dark` and the default seed 42, eight models give the original images, without their film grain: `phase`, `trefoil`, `bathymetry`, `clifford`, `julia`, `bipolar`, `vogel` and `gray`. In this palette, other seeds change the shape and keep the colors.

## Development

The project is TypeScript. Node.js runs the server files directly, Vite builds the page, and the interface consists of [Preact](https://preactjs.com/) components. One AssemblyScript file compiles to WebAssembly.

| Folder or file | Purpose |
| --- | --- |
| `src/engine/` | Options, colors, the drawing space and the jobs. The browser and the server share it |
| `src/engine/models/` | One file for each model |
| `src/engine/originals/` | Small copies of the original images, for a test |
| `src/engine/kernel.wasm` | The compiled kernel. Do not edit it |
| `assembly/kernel.ts` | The WebAssembly source of the slowest calculations |
| `src/ui/components/`, `src/ui/hooks/` | The parts of the interface and its state |
| `src/ui/rendering/` | Renders images in Web Workers, and saves the PNG |
| `src/server/` | The HTTP server and the render process |
| `vite.config.ts` | Puts the script, the styles and the kernel into one HTML page |

```sh
npm run dev
npm run format
make check
```

`npm run dev` shows each change of the interface immediately. In this mode, the browser renders the PNG.

`make check` runs the format check, ESLint, the type check, and the tests with coverage. ESLint limits function complexity to 16. CI runs the same command on Node.js 24.

After a change in `assembly/kernel.ts`, compile it and commit the new `src/engine/kernel.wasm`. A test fails if the two files do not match.

```sh
npm run build:kernel
```

`bathymetry.ts`, `clifford.ts` and `gray.ts` in `src/engine/models/` have the same formulas in TypeScript. Change both versions. The tests compare their results.

To add a model, create a file in `src/engine/models/` and add it to the list in `src/engine/models/index.ts`. The tests and the interface find it from there, with its parameters.

### GitHub Pages

After each push to `main`, CI runs the checks, builds the page and publishes it on GitHub Pages.

For a new repository, do these steps one time:

1. Push `main`. The publish job fails, because the repository has no Pages source.
2. Set **Settings → Pages → Source** to **GitHub Actions**.
3. Run the failed job again on the **Actions** tab.

Track concrete changes in [tasks/](tasks/README.md). Instructions for coding agents are in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
