# 009: Parameters of each model

**Area:** `src/engine/models/`, `assembly/kernel.ts`, `src/ui/`. **Depends on:** 008.

## Goal

The user looks at Resonance and wants 16 rays in place of 12. Only the seed can change the number of rays, and it changes all other values at the same time.

Each model has one or two numbers that make its pattern. The user can change these numbers directly with sliders. Without a change, each image stays the same.

## Scope

- Change: each model describes its own one or two parameters: a name, a minimum, a maximum, a step and a default.
- Change: the panel shows the sliders of the selected model. Another model shows other sliders.
- Change: the link, the `/render` request and the file name contain the parameters that are set.
- Do not change: an image without parameters, and its link and file name.
- Do not change: the original images for seed 42 in the `dark` palette.
- Do not add: a parameter that only repeats the color settings, the zoom or the line weight.

### Candidates

The values are the constants in the code now. The work must select the parameters and their ranges with sample images. A range must not contain empty or broken images.

| Model | First candidate | Second candidate |
| --- | --- | --- |
| Phase | Number of lines, 260 | Frequency of the wave, 7.9 |
| Hopf | Number of lobes, 3 | Number of fibers, 220 |
| Accretion | Winding of the spiral, 3.2 | Tilt of the disk, 0.28 |
| Vogel | Angle between two dots, the golden angle | Number of dots, 4900 |
| Bipolar | Distance of the two centers, 265 | Density of the circles, 140 |
| Clifford | `u`, 1.4 | `v`, 1.6 |
| Bathymetry | Number of contours, 21 | Strength of the folds, 0.26 |
| Trefoil | Radius of the tube, 0.56 | Number of ribs of the tube, 3 |
| Julia | Real part of the constant, -0.8 | Imaginary part of the constant, 0.156 |
| Canopy | Angle of the branches, 0.13 to 0.59 | Length of the next branch, 0.695 to 0.855 |
| Interference | Length of the waves, 32 to 44 | Height of the columns, 151 |
| Resonance | Number of rays, 8 to 16 from the seed | Number of rings, 5 to 7 from the seed |
| Gray–Scott | Feed rate, 0.0367 | Kill rate, 0.06 |

### Known problems

- Bathymetry and Gray–Scott have these constants in `assembly/kernel.ts`, so the kernel needs new arguments. The kernel already gets `u` and `v` of Clifford.
- Many values of Clifford, Julia and Gray–Scott give an empty or a flat image. For Julia, one slider along a good path can be better than two free numbers.
- More lines, dots or branches make a render slower. The server stops a render after 90 seconds.
- Two more sliders make the panel higher.

## Plan

### Current mechanism

Each model has its numbers as constants in its file in `src/engine/models/`. `createFrame` in `src/engine/frame.ts` gives a model the size, the zoom and three random values of the seed. Resonance also takes its rays and rings from the seed. `checkOptions`, `parseQuery` and `formatQuery` know the same settings for all models.

A copy of the engine outside the repository drew the candidates with many values. The results:

1. Phase, Hopf, Vogel, Bipolar, Canopy, Interference, Resonance and the feed rate of Gray–Scott give good images in a wide range.
2. The winding of Accretion and the ribs of Trefoil are almost not visible. The size of the hole and the number of loops change the image much more.
3. For Clifford, 3.2 percent of the images are almost empty if only `u` changes, and 7 percent if only `v` changes. The empty zones are between good values, so no range without them exists.
4. For Julia, many constants near the original give large flat areas.
5. With more than about 3200 steps, the pattern of Gray–Scott touches the edge of its grid.

### Parameters

| Model | Name | Label | Range | Step | Normal | Meaning |
| --- | --- | --- | --- | --- | --- | --- |
| Phase | `lines` | Lines | 40 to 600 | 20 | 260 | Number of lines |
| Phase | `waves` | Waves | 30 to 300 % | 10 | 100 | Frequency of the large wave |
| Hopf | `lobes` | Lobes | 0 to 8 | 1 | 3 | Number of lobes |
| Hopf | `fibers` | Fibers | 40 to 600 | 20 | 220 | Number of lines |
| Accretion | `tilt` | Tilt | 20 to 300 % | 10 | 100 | Height of the disk, from the edge to the top view |
| Accretion | `hole` | Hole | 20 to 270 % | 10 | 100 | Radius of the hole |
| Vogel | `twist` | Twist | -100 to 100 | 1 | 0 | Added to the angle between two dots, in 0.01° |
| Vogel | `dots` | Dots | 500 to 12000 | 100 | 4900 | Number of dots. Fewer dots are larger |
| Bipolar | `distance` | Distance | 20 to 260 % | 10 | 100 | Distance of the two centers |
| Bipolar | `density` | Density | 20 to 220 % | 10 | 100 | Number of circles |
| Clifford | `shape` | Shape | 1 to 12 | 1 | 1 | One of 12 pairs of `u` and `v` |
| Bathymetry | `contours` | Contours | 4 to 50 | 1 | 21 | Number of contour lines |
| Bathymetry | `folds` | Folds | 0 to 400 % | 10 | 100 | Strength of the folds |
| Trefoil | `loops` | Loops | 2 to 7 | 1 | 3 | Number of loops of the knot |
| Trefoil | `tube` | Tube | 25 to 170 % | 5 | 100 | Radius of the tube |
| Julia | `shape` | Shape | 1 to 12 | 1 | 1 | One of 12 constants |
| Canopy | `spread` | Spread | 30 to 250 % | 10 | 100 | Angle of the branches |
| Canopy | `growth` | Growth | 80 to 110 % | 1 | 100 | Length of the next branch |
| Interference | `wavelength` | Wavelength | 30 to 400 % | 10 | 100 | Length of the waves |
| Interference | `height` | Height | 0 to 300 % | 10 | 100 | Height of the columns |
| Resonance | `rays` | Rays | 2 to 32 | 2 | from the seed | Number of rays |
| Resonance | `rings` | Rings | 1 to 14 | 1 | from the seed | Number of rings |
| Gray–Scott | `feed` | Feed | 260 to 470 | 1 | 367 | Feed rate in 0.0001, from dots to a dense pattern |
| Gray–Scott | `growth` | Growth | 10 to 130 % | 5 | 100 | Time of the reaction |

### Defaults and risks

- Default chosen: Clifford and Julia have one parameter, a number from a list of tested shapes. Two free numbers would give empty or flat images.
- Default chosen: all values are integers, and a value must be on a step of its slider. A bad value makes the link bad, as for the other parameters.
- Default chosen: the link and the file name do not contain a normal value. For Resonance, they contain each value that is set, because the normal value depends on the seed.
- Default chosen: a link ignores the parameter of another model, as it ignores each unknown name.
- Default chosen: a change of the model removes the parameters of the old model.
- Default chosen: the sliders are below the list "Algorithm", in the same part of the panel, with their own reset button.
- Risk: the normal values must give the same bits as the constants. A factor is `value / 100`, which is exactly 1 for 100.
- Risk: the line width of the contours of Bathymetry depends on the number of contours. The formula must keep the width in scene units.
- Risk: the TypeScript and the WebAssembly version of Bathymetry and Gray–Scott can differ. The test in `src/engine/kernel.test.ts` compares them.

### Steps

1. `src/engine/parameters.ts`: the description of a parameter, its check, and the full set of values for a render.
2. `src/engine/frame.ts`, `src/engine/scene.ts`, `src/engine/render.ts`, `src/engine/models/model.ts`: a frame contains the values.
3. The 13 files in `src/engine/models/`.
4. `assembly/kernel.ts`, `src/engine/kernel.ts`, `src/engine/kernel.wasm`: contours, folds, feed rate and removal rate.
5. `src/engine/options.ts`, `src/engine/query.ts`: check, link and file name.
6. `src/ui/components/SliderRow.tsx`, `src/ui/components/PatternSliders.tsx`, `src/ui/components/Adjustments.tsx`, `src/ui/components/SettingsForm.tsx`, `src/ui/hooks/useSettings.ts`, `src/ui/styles.css`.
7. Tests and `README.md`.

## Validation

`make check`, a comparison of pixel hashes before and after the change, and sample images at the minimum and the maximum of each parameter.

## Done when

1. `make check` passes.
2. Without parameters, the pixel hashes of all models are the same as before the change.
3. Each of the 13 models has one or two parameters, and a test proves that each parameter changes the image.
4. A test proves for each parameter that its minimum and its maximum give an image with contrast, for three seeds.
5. A test proves that the kernel and the TypeScript version give the same levels at the minimum and the maximum of each parameter of the models in the kernel.
6. Tests prove that the link, the `/render` request and the file name keep the parameters, and that bad values and the parameters of another model are rejected or ignored in one defined way.
7. Tests of the page prove that the sliders belong to the selected model, and that the reset button removes the parameters.
8. The slowest export at 7680 × 4320 takes maximum 45 seconds.

## Needs a person

- The selection of the parameters and their names, from sample images.

## Changes
