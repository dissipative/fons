import { draw, models, palettes, split, valid } from "./engine.js";

// build.js replaces the three marked values and removes the import.
const server = /*SERVER*/ false;
const workerSource = /*WORKER*/ "";
const kernelBytes = Uint8Array.from(atob(/*KERNEL*/ ""), (c) =>
  c.charCodeAt(0),
);

/** @param {string} id @returns {any} */
const $ = (id) => document.getElementById(id);
/** @type {Record<string, string>} */
const paths = {
  down: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  reset: "M4 4v6h6M4 10a8 8 0 1 1 1 7",
  shuffle:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  link: "M10 14l4-4m-5 1 5-5a4 4 0 0 1 6 6l-3 3m-2-2-5 5a4 4 0 0 1-6-6l3-3",
  swap: "M4 7h16l-4-4m4 14H4l4 4",
};
/** @type {NodeListOf<HTMLElement>} */
const iconHosts = document.querySelectorAll("[data-icon]");
for (const el of iconHosts)
  el.insertAdjacentHTML(
    "afterbegin",
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[el.dataset.icon ?? ""] +
      '"/></svg>',
  );
const initial = { id: "phase", palette: "dark", seed: 42, w: 5120, h: 2880 };
$("mode").textContent = server
  ? "Rendered on the server"
  : "Rendered in the browser";
// A link to a local file is useless to other people. They need only the code.
const onWeb = location.protocol.startsWith("http");
if (!onWeb) $("share").lastChild.textContent = "Copy code";
let palette = "dark",
  version = 0;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let noticeTimer;
const colors = ["Dark", "Light", "Color", "Mono"];
const swatches = [
  "#060e19,#24485e,#91d8db",
  "#efece2,#cfcfc6,#7a9aaf",
  "#ff9169,#b474f6,#69c9ed",
  "#101010,#777,#fff",
];
palettes.forEach((pal, i) => {
  const el = document.createElement("button");
  el.type = "button";
  el.innerHTML = "<i></i>" + colors[i];
  el.style.setProperty(
    "--swatch",
    "linear-gradient(120deg," + swatches[i] + ")",
  );
  el.onclick = () => {
    palette = pal;
    update();
  };
  $("colors").append(el);
});
/** @param {string} msg */
function notify(msg) {
  $("notice").textContent = msg;
  $("notice").hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").hidden = true), 4000);
}
const entries = Object.entries(models);
$("count").textContent = entries.length;
for (const [id, [name, desc]] of entries) {
  $("algorithm").add(new Option(name + " · " + desc, id));
  const tile = document.createElement("button");
  tile.className = "tile";
  tile.id = "tile-" + id;
  tile.innerHTML = '<img alt=""><div>' + name + "</div>";
  tile.onclick = () => {
    $("algorithm").value = id;
    update();
  };
  $("slider").append(tile);
}
function state() {
  return {
    id: $("algorithm").value,
    palette,
    seed: $("seed").valueAsNumber,
    w: $("width").valueAsNumber,
    h: $("height").valueAsNumber,
  };
}
/** @param {any} o Options from the URL. Falls back to `initial`. */
function set(o) {
  if (!valid(o)) o = initial;
  $("algorithm").value = o.id;
  palette = o.palette;
  $("seed").value = o.seed;
  $("width").value = o.w;
  $("height").value = o.h;
  $("resolution").value = o.w + "x" + o.h;
  if (!$("resolution").value) $("resolution").value = "custom";
  update();
}
function loadHash() {
  /** @type {Record<string, any>} */
  const o = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  for (const k of ["seed", "w", "h"]) o[k] = Number(o[k]);
  set(o);
}
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;
function update() {
  const o = state(),
    v = ++version;
  $("custom").hidden = $("resolution").value !== "custom";
  if (!valid(o)) {
    $("size").textContent = "Check the settings";
    $("busy").textContent =
      "320–7680 px · up to 8K UHD · aspect ratio up to 4:1";
    $("busy").hidden = false;
    return;
  }
  $("busy").textContent = "Rendering…";
  $("busy").hidden = false;
  const [name, desc] = models[o.id];
  $("title").textContent = name;
  $("subtitle").textContent = desc;
  $("size").textContent = o.w + " × " + o.h;
  palettes.forEach((p, i) =>
    $("colors").children[i].setAttribute("aria-pressed", p === palette),
  );
  for (const [id] of entries)
    $("tile-" + id).setAttribute("aria-pressed", id === o.id);
  const tile = $("tile-" + o.id),
    list = $("slider");
  if (
    tile.offsetLeft - list.offsetLeft < list.scrollLeft ||
    tile.offsetLeft - list.offsetLeft + tile.offsetWidth >
      list.scrollLeft + list.clientWidth
  )
    list.scrollLeft = tile.offsetLeft - list.offsetLeft;
  try {
    history.replaceState(null, "", "#" + new URLSearchParams(o));
  } catch {
    // Some browsers refuse this for a local file. The page works without it.
  }
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      const cv = $("preview"),
        k = Math.min(1, 1700 / Math.max(o.w, o.h));
      const result = await render(
        { ...o, w: Math.round(o.w * k), h: Math.round(o.h * k) },
        false,
      );
      if (version !== v) {
        result.close();
        return;
      }
      cv.width = result.width;
      cv.height = result.height;
      cv.getContext("2d").drawImage(result, 0, 0);
      result.close();
      $("busy").hidden = true;
    } catch (e) {
      $("busy").textContent = "Render failed";
      console.error(e);
    }
  }, 90);
}
/**
 * Runs one message in a new Web Worker.
 * @param {Omit<import("./browser-worker.js").Message, "kernelBytes">} message
 * @returns {Promise<any>}
 */
function runWorker(message) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(
      new Blob([workerSource], { type: "text/javascript" }),
    );
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    const clean = () => {
      clearTimeout(timeout);
      worker.terminate();
    };
    const timeout = setTimeout(() => {
      clean();
      reject(Error("timeout"));
    }, 90000);
    worker.onmessage = (e) => {
      clean();
      resolve(e.data);
    };
    worker.onerror = (e) => {
      clean();
      reject(e);
    };
    const transfer = (message.parts ?? []).map((part) => part.buffer);
    worker.postMessage({ ...message, kernelBytes }, transfer);
  });
}
/**
 * @param {import("./engine.js").Options} o
 * @param {boolean} png
 * @returns {Promise<any>} A PNG Blob, or an ImageBitmap if `png` is false.
 */
async function render(o, png) {
  function local() {
    const c = document.createElement("canvas");
    c.width = o.w;
    c.height = o.h;
    draw(c, o);
    return png
      ? new Promise((resolve) => c.toBlob(resolve))
      : createImageBitmap(c);
  }
  if (!window.Worker || !window.OffscreenCanvas) return local();
  try {
    // A small image is ready before six workers can start.
    const small = o.w * o.h < 500000;
    const threads = Math.min(6, navigator.hardwareConcurrency || 1);
    const jobs = small ? [] : split(o, threads);
    const parts = await Promise.all(jobs.map((job) => runWorker({ o, job })));
    return await runWorker({ o, png, parts });
  } catch (e) {
    console.error(e);
    return local();
  }
}
$("resolution").onchange = () => {
  if ($("resolution").value !== "custom")
    [$("width").value, $("height").value] = $("resolution").value.split("x");
  update();
};
for (const k of ["width", "height", "seed", "algorithm"]) $(k).oninput = update;
$("swap").onclick = () => {
  [$("width").value, $("height").value] = [$("height").value, $("width").value];
  update();
};
$("random").onclick = () => {
  $("seed").value = Math.floor(Math.random() * 1000000);
  update();
};
$("reset").onclick = () => set(initial);
$("expand").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("stage").requestFullscreen();
document.onfullscreenchange = () => update();
$("prev").onclick = () =>
  $("slider").scrollBy({
    left: -$("slider").clientWidth * 0.8,
    behavior: "smooth",
  });
$("next").onclick = () =>
  $("slider").scrollBy({
    left: $("slider").clientWidth * 0.8,
    behavior: "smooth",
  });
$("share").onclick = async () => {
  const o = state();
  if (!valid(o)) return notify("Check the settings");
  // The address bar can be out of date: a browser can refuse replaceState.
  const code = "#" + new URLSearchParams(o);
  const text = onWeb ? location.href.split("#")[0] + code : code;
  try {
    await navigator.clipboard.writeText(text);
    notify(
      onWeb
        ? "Link copied"
        : "Code copied. Paste it after the file name in the address bar.",
    );
  } catch {
    prompt(onWeb ? "Copy the link" : "Copy the code", text);
  }
};
window.onhashchange = loadHash;
$("options").onsubmit = async (/** @type {SubmitEvent} */ e) => {
  e.preventDefault();
  const o = state();
  if (!valid(o)) return notify("Check the size and the seed");
  const btn = $("download");
  btn.disabled = true;
  btn.lastChild.textContent = "Preparing PNG…";
  try {
    let blob;
    if (server) {
      const res = await fetch("/render?" + new URLSearchParams(o));
      if (!res.ok) throw Error(await res.text());
      blob = await res.blob();
    } else blob = await render(o, true);
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.download =
      ["Fons", o.id, o.palette, o.seed, o.w + "x" + o.h].join("-") + ".png";
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    notify(
      "Could not save the PNG. " + (err instanceof Error ? err.message : err),
    );
  } finally {
    btn.disabled = false;
    btn.lastChild.textContent = "Download PNG";
  }
};
loadHash();
async function thumbnails() {
  for (const [id] of entries) {
    const b = await render({ ...initial, id, w: 320, h: 180 }, false);
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 180;
    c.getContext("2d")?.drawImage(b, 0, 0);
    b.close();
    $("tile-" + id).firstChild.src = c.toDataURL("image/jpeg", 0.9);
  }
}
thumbnails();
