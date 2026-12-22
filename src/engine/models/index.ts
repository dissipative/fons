import { accretion } from "./accretion.ts";
import { bathymetry } from "./bathymetry.ts";
import { bipolar } from "./bipolar.ts";
import { canopy } from "./canopy.ts";
import { clifford } from "./clifford.ts";
import { gray } from "./gray.ts";
import { hopf } from "./hopf.ts";
import { interference } from "./interference.ts";
import { julia } from "./julia.ts";
import type { Model } from "./model.ts";
import { phase } from "./phase.ts";
import { resonance } from "./resonance.ts";
import { trefoil } from "./trefoil.ts";
import { vogel } from "./vogel.ts";

/** The interface shows the models in this order. */
const registry = {
  phase,
  hopf,
  accretion,
  vogel,
  bipolar,
  clifford,
  bathymetry,
  trefoil,
  julia,
  canopy,
  interference,
  resonance,
  gray,
};

export type ModelId = keyof typeof registry;

export const models: Record<ModelId, Model> = registry;
export const modelIds = Object.keys(registry) as ModelId[];
