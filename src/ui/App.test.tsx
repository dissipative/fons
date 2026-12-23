// @vitest-environment happy-dom
import assert from "node:assert/strict";
import { render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, test, vi } from "vitest";
import type { ModelId, RenderOptions } from "../engine/index.ts";
import { App } from "./App.tsx";
import { renderPixels, renderPng } from "./rendering/render-image.ts";

// The test DOM has no canvas and no Web Workers.
vi.mock("./rendering/render-image.ts", () => ({
  renderPixels: vi.fn(async ({ width, height }: RenderOptions) => ({
    width,
    height,
  })),
  renderPng: vi.fn(async () => new Blob(["png"])),
}));
vi.mock("./rendering/thumbnail.ts", () => ({
  renderThumbnail: vi.fn(async (id: ModelId) => `data:image/jpeg,${id}`),
}));

const DEFAULT_LINK = "#id=phase&palette=dark&seed=42&w=5120&h=2880";
const JULIA_LINK = "#id=julia&palette=mono&seed=7&w=1920&h=1080";

let container: HTMLElement;

async function openPage(link = "") {
  history.replaceState(null, "", link || location.pathname);
  await act(() => render(<App />, container));
}

function find<Type extends HTMLElement>(selector: string): Type {
  const element = container.querySelector<Type>(selector);
  assert.ok(element, `No element ${selector}`);
  return element;
}

function button(text: string): HTMLButtonElement {
  const found = [...container.querySelectorAll("button")].find(
    (element) => element.textContent === text || element.title === text,
  );
  assert.ok(found, `No button ${text}`);
  return found;
}

/** Runs the timers of the page, and then waits until its promises end. */
function wait(milliseconds: number) {
  return act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
    await new Promise(setImmediate);
  });
}

async function click(text: string) {
  await act(() => button(text).click());
  await wait(0);
}

async function enter(selector: string, value: string) {
  const field = find<HTMLInputElement | HTMLSelectElement>(selector);
  await act(() => {
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

/** The page changes the link after a pause. */
async function linkOfPage() {
  await wait(300);
  return location.hash;
}

/** The test DOM sends this event after `replaceState`. A browser does not. */
function ignoreFalseHashChange(event: Event) {
  if (event instanceof HashChangeEvent) event.stopImmediatePropagation();
}

beforeEach(() => {
  addEventListener("hashchange", ignoreFalseHashChange);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.clearAllMocks();
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(() => {
  removeEventListener("hashchange", ignoreFalseHashChange);
  render(null, container);
  container.remove();
  document.querySelector("meta")?.remove();
  Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
  Reflect.deleteProperty(document, "fullscreenElement");
  Reflect.deleteProperty(document, "exitFullscreen");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("a link sets all fields", async () => {
  await openPage(JULIA_LINK);
  assert.equal(find("h1").textContent, "Julia");
  assert.equal(find(".tag").textContent, "1920 × 1080");
  assert.equal(find<HTMLSelectElement>("#algorithm").value, "julia");
  assert.equal(find<HTMLSelectElement>("#resolution").value, "1920x1080");
  assert.equal(find<HTMLInputElement>("#seed").value, "7");
  assert.equal(button("Mono").getAttribute("aria-pressed"), "true");
  assert.equal(button("Dark").getAttribute("aria-pressed"), "false");
  assert.equal(button("Julia").getAttribute("aria-pressed"), "true");
});

test("a bad link gives the default settings", async () => {
  await openPage("#id=unknown&palette=mono&seed=7&w=1920&h=1080");
  assert.equal(await linkOfPage(), DEFAULT_LINK);
});

test("a new link in the address bar changes the page", async () => {
  await openPage();
  history.replaceState(null, "", JULIA_LINK);
  await act(() => void dispatchEvent(new Event("hashchange")));
  assert.equal(find("h1").textContent, "Julia");
});

test("a new link wins against the link that the page wants to write", async () => {
  await openPage();
  await enter("#seed", "1");
  await wait(290);
  // The browser changes the address first, and sends the event a little later.
  history.replaceState(null, "", JULIA_LINK);
  await wait(50);
  await act(() => void dispatchEvent(new Event("hashchange")));
  assert.equal(find("h1").textContent, "Julia");
  assert.equal(await linkOfPage(), JULIA_LINK);
});

test("each control changes the link", async () => {
  await openPage();
  await click("Vogel");
  await click("Light");
  await enter("#seed", "123");
  await enter("#resolution", "1320x2868");
  assert.equal(
    await linkOfPage(),
    "#id=vogel&palette=light&seed=123&w=1320&h=2868",
  );
  await enter("#algorithm", "gray");
  assert.match(await linkOfPage(), /^#id=gray&/);
  await click("Random variant");
  assert.match(await linkOfPage(), /&seed=\d+&/);
  await click("Reset");
  assert.equal(await linkOfPage(), DEFAULT_LINK.replace("phase", "gray"));
});

function patternLabels() {
  const labels = container.querySelectorAll(".pattern label");
  return [...labels].map((label) => label.textContent);
}

test("each model has its own sliders for the pattern", async () => {
  await openPage(`${DEFAULT_LINK}&lines=100`);
  assert.deepEqual(patternLabels(), ["Lines", "Waves"]);
  assert.equal(find<HTMLInputElement>("#parameter-lines").value, "100");
  await enter("#parameter-waves", "150");
  assert.equal(find('output[for="parameter-waves"]').textContent, "150%");
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&lines=100&waves=150`);

  await click("Julia");
  assert.deepEqual(patternLabels(), ["Shape"]);
  await enter("#parameter-shape", "5");
  assert.match(await linkOfPage(), /^#id=julia&[^#]*&h=2880&shape=5$/);
  await enter("#algorithm", "phase");
  assert.equal(await linkOfPage(), DEFAULT_LINK);
});

test("a button resets only the pattern", async () => {
  await openPage(`${DEFAULT_LINK}&lines=100&hue=220`);
  await click("Reset pattern");
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&hue=220`);
  assert.equal(button("Reset pattern").disabled, true);
  await enter("#parameter-lines", "300");
  assert.equal(button("Reset pattern").disabled, false);
  await click("Reset adjustments");
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&lines=300`);
  await enter("#parameter-lines", "260");
  assert.equal(await linkOfPage(), DEFAULT_LINK);
  assert.equal(button("Reset pattern").disabled, true);
});

test("the seed sets the rays of Resonance until the user does", async () => {
  await openPage("#id=resonance&palette=dark&seed=42&w=5120&h=2880");
  const rays = () => find<HTMLInputElement>("#parameter-rays").value;
  const text = () => find('output[for="parameter-rays"]').textContent;
  assert.deepEqual([rays(), text()], ["12", "Auto"]);
  await enter("#seed", "44");
  assert.deepEqual([rays(), text()], ["16", "Auto"]);
  await enter("#parameter-rays", "20");
  await enter("#seed", "42");
  assert.deepEqual([rays(), text()], ["20", "20"]);
  await enter("#seed", "");
  assert.equal(text(), "20");
});

test("a slider sets a color, and a button removes all color settings", async () => {
  await openPage(`${DEFAULT_LINK}&range=100`);
  const textOf = (name: string) => find(`output[for="${name}"]`).textContent;
  assert.equal(find<HTMLInputElement>("#hueRange").value, "100");
  assert.deepEqual(["hue", "hueRange"].map(textOf), ["Auto", "100°"]);

  await enter("#hue", "220");
  await enter("#saturation", "0");
  assert.equal(textOf("hue"), "220°");
  assert.equal(textOf("saturation"), "0%");
  assert.equal(
    await linkOfPage(),
    `${DEFAULT_LINK}&hue=220&range=100&saturation=0`,
  );
  const { calls } = vi.mocked(renderPixels).mock;
  assert.equal(calls.at(-1)?.[0].hue, 220);

  await click("Reset adjustments");
  assert.equal(await linkOfPage(), DEFAULT_LINK);
  assert.equal(textOf("hue"), "Auto");
  assert.equal(button("Reset adjustments").disabled, true);
});

test("the zoom and the line weight change the link, except the normal value", async () => {
  await openPage();
  const textOf = (name: string) => find(`output[for="${name}"]`).textContent;
  assert.deepEqual(["zoom", "lineWeight"].map(textOf), ["100%", "100%"]);
  await enter("#zoom", "150");
  await enter("#lineWeight", "50");
  await enter("#hue", "220");
  assert.equal(
    await linkOfPage(),
    `${DEFAULT_LINK}&hue=220&zoom=150&weight=50`,
  );
  assert.deepEqual(["zoom", "lineWeight"].map(textOf), ["150%", "50%"]);

  await enter("#zoom", "100");
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&hue=220&weight=50`);
  await enter("#zoom", "150");
  await click("Reset adjustments");
  assert.equal(await linkOfPage(), DEFAULT_LINK);
  await enter("#zoom", "105");
  assert.equal(button("Reset adjustments").disabled, false);
  await enter("#zoom", "100");
  assert.equal(button("Reset adjustments").disabled, true);
});

test("the glow changes the link, and has no use for a covered background", async () => {
  await openPage();
  const glow = () => find<HTMLInputElement>("#glow");
  assert.equal(find('output[for="glow"]').textContent, "100%");
  await enter("#glow", "0");
  assert.equal(find('output[for="glow"]').textContent, "0%");
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&glow=0`);
  await click("Mono");
  assert.equal(glow().disabled, false);
  for (const name of ["Julia", "Bathymetry", "Interference"]) {
    await click(name);
    assert.equal(glow().disabled, true, name);
  }
  await click("Clifford");
  assert.equal(glow().disabled, false);
  await click("Reset adjustments");
  assert.ok(!(await linkOfPage()).includes("glow"));
});

test("the line weight has no use for a model without lines", async () => {
  await openPage(`${DEFAULT_LINK}&weight=50`);
  assert.equal(find<HTMLInputElement>("#lineWeight").disabled, false);
  await click("Julia");
  assert.equal(find<HTMLInputElement>("#lineWeight").disabled, true);
  assert.equal(find<HTMLInputElement>("#zoom").disabled, false);
  await click("Mono");
  assert.equal(find<HTMLInputElement>("#zoom").disabled, false);
  await click("Phase");
  assert.equal(find<HTMLInputElement>("#lineWeight").disabled, false);
  assert.match(await linkOfPage(), /&weight=50$/);
});

test("the slider and the two buttons turn the drawing", async () => {
  await openPage(`${DEFAULT_LINK}&rotation=30`);
  const slider = () => find<HTMLInputElement>("#rotation").value;
  const text = () => find('output[for="rotation"]').textContent;
  const { calls } = vi.mocked(renderPixels).mock;
  assert.deepEqual([slider(), text()], ["30", "30°"]);

  for (const [name, angle] of [
    ["Rotate right 90°", 120],
    ["Rotate right 90°", -150],
    ["Rotate right 90°", -60],
    ["Rotate left 90°", -150],
    ["Rotate left 90°", 120],
  ] as const) {
    await click(name);
    assert.deepEqual([slider(), text()], [`${angle}`, `${angle}°`]);
    assert.equal(await linkOfPage(), `${DEFAULT_LINK}&rotation=${angle}`);
    assert.equal(calls.at(-1)?.[0].rotation, angle);
  }

  await enter("#rotation", "-180");
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&rotation=-180`);
  await click("Rotate left 90°");
  await click("Rotate right 90°");
  assert.equal(slider(), "180");
  for (const angle of ["90", "0", "-90", "180"]) {
    await click("Rotate left 90°");
    assert.equal(slider(), angle);
  }
});

test("a rotation of 0 is the normal value", async () => {
  await openPage();
  assert.equal(button("Reset adjustments").disabled, true);
  await click("Rotate left 90°");
  assert.equal(button("Reset adjustments").disabled, false);
  await click("Rotate right 90°");
  assert.equal(button("Reset adjustments").disabled, true);
  assert.equal(await linkOfPage(), DEFAULT_LINK);

  await enter("#rotation", "45");
  await click("Reset adjustments");
  assert.equal(await linkOfPage(), DEFAULT_LINK);
  assert.equal(find('output[for="rotation"]').textContent, "0°");
  assert.equal(vi.mocked(renderPixels).mock.lastCall?.[0].rotation, undefined);
});

test("the full view has the buttons for the rotation", async () => {
  await openPage(JULIA_LINK);
  await click("Full screen");
  assert.ok(find(".full-view").contains(button("Rotate right 90°")));
  await click("Rotate right 90°");
  assert.equal(await linkOfPage(), `${JULIA_LINK}&rotation=90`);
  assert.equal(isFullView(), true);
  assert.equal(find<HTMLInputElement>("#rotation").disabled, false);
});

test("the automatic sliders show the colors of the model and the palette", async () => {
  await openPage();
  const valueOf = (name: string) => find<HTMLInputElement>(`#${name}`).value;
  const sliders = ["hue", "hueRange", "saturation"];
  assert.deepEqual(sliders.map(valueOf), ["165", "36", "65"]);
  await click("Vogel");
  await click("Color");
  assert.deepEqual(sliders.map(valueOf), ["8", "260", "90"]);
});

test("the sliders have no use in the mono palette, and keep their values", async () => {
  await openPage(`${DEFAULT_LINK}&hue=220`);
  await click("Mono");
  assert.equal(find<HTMLInputElement>("#hue").disabled, true);
  assert.match(await linkOfPage(), /palette=mono.*&hue=220$/);
  await click("Dark");
  assert.equal(find<HTMLInputElement>("#hue").disabled, false);
  assert.equal(find<HTMLInputElement>("#hue").value, "220");
});

test("the samples of the palettes have the colors of the model", async () => {
  await openPage();
  const sampleOf = (name: string) => {
    const sample = button(name).querySelector("i");
    return sample?.style.background ?? "";
  };
  const [phase, mono] = ["Dark", "Mono"].map(sampleOf);
  assert.match(phase, /gradient/);
  await click("Vogel");
  assert.notEqual(sampleOf("Dark"), phase);
  assert.equal(sampleOf("Mono"), mono);
  await enter("#hue", "165");
  assert.equal(sampleOf("Dark"), phase);
});

test("a fast change of a slider changes the link only once", async () => {
  await openPage();
  await wait(300);
  const replaceState = vi.spyOn(history, "replaceState");
  for (let hue = 100; hue < 200; hue++) {
    await enter("#hue", String(hue));
    await wait(10);
  }
  assert.equal(await linkOfPage(), `${DEFAULT_LINK}&hue=199`);
  assert.equal(replaceState.mock.calls.length, 1);
});

test("a bad value does not stop the link of the valid change before it", async () => {
  await openPage("#id=julia&palette=mono&seed=7&w=1000&h=1080");
  await wait(300);
  await enter('[aria-label="Width"]', "1200");
  await wait(150);
  await enter('[aria-label="Width"]', "12000");
  assert.match(await linkOfPage(), /&w=1200&h=1080$/);
});

test("the main reset keeps the model, and resets everything else", async () => {
  const settings = "loops=5&tube=60&hue=220&zoom=150&weight=50&rotation=9";
  await openPage(`#id=trefoil&palette=light&seed=7&w=1000&h=1080&${settings}`);
  await enter('[aria-label="Width"]', "");
  await click("Reset");
  assert.equal(find("h1").textContent, "Trefoil");
  assert.equal(find<HTMLSelectElement>("#algorithm").value, "trefoil");
  assert.equal(await linkOfPage(), DEFAULT_LINK.replace("phase", "trefoil"));
  assert.equal(container.querySelector('[aria-label="Width"]'), null);
});

test("a custom size has two fields and a swap button", async () => {
  await openPage(JULIA_LINK);
  assert.equal(container.querySelector('[aria-label="Width"]'), null);
  await enter("#resolution", "custom");
  await enter('[aria-label="Width"]', "1000");
  await click("Swap width and height");
  assert.match(await linkOfPage(), /&w=1080&h=1000$/);
});

test("a number field keeps the typed text", async () => {
  await openPage("#id=julia&palette=mono&seed=7&w=1080&h=1000");
  const width = '[aria-label="Width"]';
  await enter(width, "080");
  assert.equal(find<HTMLInputElement>(width).value, "080");
  await enter(width, "2080");
  assert.match(await linkOfPage(), /&w=2080&h=1000$/);
  await click("Swap width and height");
  assert.equal(find<HTMLInputElement>(width).value, "1000");
});

test("a bad size keeps the last link and starts no render", async () => {
  await openPage("#id=julia&palette=mono&seed=7&w=1000&h=1080");
  await wait(100);
  vi.mocked(renderPixels).mockClear();
  for (const width of ["100", ""]) {
    await enter('[aria-label="Width"]', width);
    await wait(100);
    assert.equal(find(".tag").textContent, "Check the settings");
    assert.match(find(".status").textContent, /^320–7680 px/);
  }
  assert.match(await linkOfPage(), /&w=1000&h=1080$/);
  assert.equal(vi.mocked(renderPixels).mock.calls.length, 0);

  await click("Copy link");
  assert.equal(find(".notice").textContent, "Check the settings");
  await wait(4000);
  assert.equal(find(".notice").hidden, true);
});

test("the preview is small, and a fast change starts one render", async () => {
  await openPage(JULIA_LINK);
  await enter("#seed", "1");
  await enter("#seed", "12");
  assert.equal(find(".status").textContent, "Rendering…");
  await wait(100);
  const { calls } = vi.mocked(renderPixels).mock;
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0].seed, 12);
  assert.deepEqual([calls[0][0].width, calls[0][0].height], [1700, 956]);
  assert.equal(find(".status").hidden, true);
});

test("only the newest render starts, after the end of the old one", async () => {
  const putImageData = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData,
  } as unknown as null);
  await openPage(JULIA_LINK);
  await wait(100);
  const { mock } = vi.mocked(renderPixels);
  mock.calls.length = 0;
  putImageData.mockClear();
  let endOldRender = () => {};
  vi.mocked(renderPixels).mockImplementationOnce(
    ({ width, height }) =>
      new Promise((resolve) => {
        endOldRender = () => resolve({ width, height, old: true } as never);
      }),
  );
  await enter("#seed", "1");
  await wait(100);
  for (const seed of ["2", "3", "4"]) {
    await enter("#seed", seed);
    await wait(100);
  }
  const seeds = () => mock.calls.map(([options]) => options.seed);
  assert.deepEqual(seeds(), [1], "The old render still uses the processor");
  assert.equal(mock.calls[0][1]?.aborted, true);
  assert.equal(find(".status").textContent, "Rendering…");

  endOldRender();
  await wait(0);
  assert.deepEqual(seeds(), [1, 4]);
  assert.deepEqual(putImageData.mock.calls, [
    [{ width: 1700, height: 956 }, 0, 0],
  ]);
  assert.equal(find(".status").hidden, true);
});

test("a new render starts also after the old one failed", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  vi.mocked(renderPixels).mockRejectedValueOnce(new Error("no memory"));
  await openPage(JULIA_LINK);
  await wait(100);
  assert.equal(find(".status").textContent, "Render failed");
  await click("Random variant");
  await wait(100);
  assert.equal(find(".status").hidden, true);
});

test("the preview puts the finished image on its canvas", async () => {
  const putImageData = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData,
  } as unknown as null);
  await openPage(JULIA_LINK);
  await wait(100);
  const image = { width: 1700, height: 956 };
  const { width, height } = find<HTMLCanvasElement>(".stage canvas");
  assert.deepEqual({ width, height }, image);
  assert.deepEqual(putImageData.mock.calls, [[image, 0, 0]]);
});

test("the frame of the preview has the ratio of the shown image", async () => {
  await openPage("#id=julia&palette=mono&seed=7&w=1000&h=1080");
  const ratio = () =>
    Number(find(".stage").style.getPropertyValue("--ratio")).toFixed(3);
  assert.equal(ratio(), (1000 / 1080).toFixed(3));
  await wait(100);
  await enter('[aria-label="Width"]', "2160");
  assert.equal(ratio(), (1000 / 1080).toFixed(3), "The old image is visible");
  await wait(100);
  assert.equal(ratio(), (1700 / 850).toFixed(3));
  await enter('[aria-label="Width"]', "");
  await wait(100);
  assert.equal(ratio(), (1700 / 850).toFixed(3), "The size is not valid");
});

/** The test DOM has no full screen function, the same as Safari on an iPhone. */
function addFullscreenFunction(requestFullscreen: () => Promise<void>) {
  Object.assign(HTMLElement.prototype, { requestFullscreen });
}

const isFullView = () => container.querySelector(".full-view") !== null;

/** Returns false if the page stops the default action of the key. */
async function press(key: string) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
  });
  await act(() => void document.body.dispatchEvent(event));
  return !event.defaultPrevented;
}

test("the button uses the full screen function of the browser", async () => {
  const requestFullscreen = vi.fn(async () => {});
  const exitFullscreen = vi.fn(async () => {});
  addFullscreenFunction(requestFullscreen);
  await openPage(JULIA_LINK);
  await click("Full screen");
  assert.equal(requestFullscreen.mock.calls.length, 1);
  assert.ok(requestFullscreen.mock.contexts[0] === find(".stage"));
  assert.equal(isFullView(), false);

  Object.assign(document, {
    fullscreenElement: find(".stage"),
    exitFullscreen,
  });
  await click("Full screen");
  assert.equal(exitFullscreen.mock.calls.length, 1);
  assert.equal(requestFullscreen.mock.calls.length, 1);
  assert.equal(isFullView(), false);
});

test("without this function, the page has its own full view", async () => {
  await openPage(JULIA_LINK);
  await click("Full screen");
  assert.equal(isFullView(), true);
  await click("Close full screen");
  assert.equal(isFullView(), false);

  await click("Full screen");
  assert.equal(await press("Tab"), false, "The focus stays in the view");
  assert.equal(await press("Enter"), true, "The button gets this key");
  assert.equal(isFullView(), true);
  await press("Escape");
  assert.equal(isFullView(), false);
  assert.equal(await press("Tab"), true);
});

test("a refusal of the browser opens the view of the page", async () => {
  addFullscreenFunction(async () => {
    throw new TypeError("Permissions check failed");
  });
  await openPage(JULIA_LINK);
  await click("Full screen");
  assert.equal(isFullView(), true);
  await click("Close full screen");
  assert.equal(isFullView(), false);
});

test("the full view keeps the image and the position of the page", async () => {
  await openPage(JULIA_LINK);
  const canvas = find(".stage canvas");
  scrollTo(0, 120);
  await click("Full screen");
  assert.ok(find(".full-view canvas") === canvas);
  scrollTo(0, 500);
  await click("Close full screen");
  assert.equal(scrollY, 120);
  assert.ok(find(".stage canvas") === canvas);
});

test("a failed preview shows a message", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  vi.mocked(renderPixels).mockRejectedValueOnce(new Error("no memory"));
  await openPage(JULIA_LINK);
  await wait(100);
  assert.equal(find(".status").textContent, "Render failed");
});

test("the share button copies the full link", async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  await openPage(JULIA_LINK);
  await click("Copy link");
  assert.deepEqual(writeText.mock.calls, [[location.href]]);
  assert.match(location.href, /^http.*#id=julia/);
  assert.equal(find(".notice").textContent, "Link copied");
});

function catchDownloads() {
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  return names;
}

test("the browser renders the PNG in the published page", async () => {
  const names = catchDownloads();
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.deepEqual(names, ["Fons-julia-mono-7-1920x1080.png"]);
  assert.equal(vi.mocked(renderPng).mock.calls.length, 1);
});

test("the server renders the PNG in the page of the server", async () => {
  const names = catchDownloads();
  const mark = document.createElement("meta");
  mark.name = "renderer";
  mark.content = "server";
  document.head.append(mark);
  const fetchPng = vi.fn(async () => new Response("png"));
  vi.stubGlobal("fetch", fetchPng);
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.deepEqual(fetchPng.mock.calls, [
    ["/render?id=julia&palette=mono&seed=7&w=1920&h=1080"],
  ]);
  assert.equal(names.length, 1);
  assert.equal(vi.mocked(renderPng).mock.calls.length, 0);

  fetchPng.mockResolvedValueOnce(new Response("busy", { status: 429 }));
  await click("Download PNG");
  assert.equal(names.length, 1);
  assert.equal(find(".notice").textContent, "Could not save the PNG. busy");
  assert.equal(button("Download PNG").disabled, false);
});

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)";
const OTHER_DEVICES = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)",
  "Mozilla/5.0 (Linux; Android 16; Pixel 10)",
];

/** Each error ends one call of the share sheet. The other calls succeed. */
function openWithShareSheet(userAgent: string, ...errors: string[]) {
  const share = vi.fn<(data: ShareData) => Promise<void>>(async () => {});
  for (const name of errors)
    share.mockRejectedValueOnce(new DOMException("broken", name));
  vi.stubGlobal("navigator", { userAgent, canShare: () => true, share });
  return share;
}

test("on an iPhone, the share sheet gets the PNG file", async () => {
  const names = catchDownloads();
  const share = openWithShareSheet(IPHONE);
  await openPage(JULIA_LINK);
  await click("Download PNG");
  const files = share.mock.calls.flatMap(([data]) => data.files ?? []);
  assert.deepEqual(
    files.map(({ name, type }) => [name, type]),
    [["Fons-julia-mono-7-1920x1080.png", "image/png"]],
  );
  assert.equal(await files[0]?.text(), "png");
  // With a link next to the file, an app can send only the link.
  assert.deepEqual(Object.keys(share.mock.calls[0]?.[0] ?? {}), ["files"]);
  assert.deepEqual(names, []);
  assert.equal(find(".notice").textContent, "");
});

test("after a slow render, a second touch opens the share sheet", async () => {
  const downloads = catchDownloads();
  const share = openWithShareSheet(IPHONE, "NotAllowedError");
  await openPage(JULIA_LINK);
  await click("Download PNG");
  const message = "The PNG is ready. Touch Share PNG.";
  assert.equal(find(".notice").textContent, message);
  await click("Share PNG");
  assert.equal(share.mock.calls.length, 2);
  assert.equal(vi.mocked(renderPng).mock.calls.length, 1);

  await enter("#seed", "8");
  await click("Download PNG");
  assert.equal(vi.mocked(renderPng).mock.calls.length, 2);
  const names = share.mock.calls.map(([data]) => data.files?.[0]?.name);
  assert.equal(names.at(-1), "Fons-julia-mono-8-1920x1080.png");

  await enter("#zoom", "150");
  assert.ok(button("Download PNG"));
  assert.deepEqual(downloads, []);
});

test("a change during a slow render does not keep the old PNG", async () => {
  openWithShareSheet(IPHONE, "NotAllowedError");
  let endRender: (png: Blob) => void = () => {};
  vi.mocked(renderPng).mockReturnValueOnce(
    new Promise((resolve) => (endRender = resolve)),
  );
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.equal(button("Preparing PNG…").disabled, true);
  await enter("#seed", "8");
  endRender(new Blob(["png"]));
  await wait(0);
  const message = "The settings changed. Touch Download PNG again.";
  assert.equal(find(".notice").textContent, message);
  assert.equal(button("Download PNG").disabled, false);
});

test("a closed share sheet and a second touch show no message", async () => {
  openWithShareSheet(IPHONE, "AbortError", "InvalidStateError");
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.equal(find(".notice").textContent, "");
  await click("Share PNG");
  assert.equal(find(".notice").textContent, "");
});

test("a failure of the share sheet shows a message", async () => {
  openWithShareSheet(IPHONE, "DataError");
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.equal(find(".notice").textContent, "Could not save the PNG. broken");
});

test.each(OTHER_DEVICES)("the page downloads the PNG on %s", async (agent) => {
  const names = catchDownloads();
  const share = openWithShareSheet(agent);
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.deepEqual(names, ["Fons-julia-mono-7-1920x1080.png"]);
  assert.equal(share.mock.calls.length, 0);
  assert.ok(button("Download PNG"));
});

test.each([
  ["has no share sheet", undefined],
  ["refuses the file", () => false],
])("an iPhone that %s downloads the PNG", async (_, canShare) => {
  const names = catchDownloads();
  vi.stubGlobal("navigator", { userAgent: IPHONE, canShare });
  await openPage(JULIA_LINK);
  await click("Download PNG");
  assert.deepEqual(names, ["Fons-julia-mono-7-1920x1080.png"]);
});

test("the button explains a bad seed and starts no render", async () => {
  await openPage(JULIA_LINK);
  await enter("#seed", "");
  await act(() => {
    find("form").dispatchEvent(new Event("submit"));
  });
  assert.equal(find(".notice").textContent, "Check the size and the seed");
  assert.equal(vi.mocked(renderPng).mock.calls.length, 0);
});
