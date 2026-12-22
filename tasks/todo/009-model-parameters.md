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

Fill this section before the first change.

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
