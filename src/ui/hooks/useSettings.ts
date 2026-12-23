import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  checkOptions,
  defaultOptions,
  formatQuery,
  parseQuery,
  type ParameterValues,
  type RenderOptions,
} from "../../engine/index.ts";
import { findResolution } from "../resolutions.ts";

/**
 * A slider changes the settings many times each second, and browsers limit the
 * changes of the address: Safari permits 100 in 30 seconds.
 */
const LINK_DELAY_MS = 300;

/** What the form shows. A number is NaN while its field is empty. */
export interface Settings extends Omit<RenderOptions, "parameters"> {
  isCustomSize: boolean;
  parameters?: Partial<ParameterValues>;
}

function toSettings(options: RenderOptions): Settings {
  const { width, height } = options;
  return { ...options, isCustomSize: !findResolution(width, height) };
}

function readLink(): Settings {
  return toSettings(parseQuery(location.hash.slice(1)) ?? defaultOptions);
}

function writeLink(options: RenderOptions) {
  try {
    history.replaceState(null, "", `#${formatQuery(options)}`);
  } catch {
    // Some browsers refuse this for a local file. The page works without it.
  }
}

/** Keeps the settings of the form and the link in the address bar equal. */
export function useSettings() {
  const [settings, setSettings] = useState(readLink);
  const options = useMemo(() => checkOptions(settings), [settings]);
  // While a field is not valid, the link keeps the last valid settings.
  const lastValid = useRef(options);
  if (options) lastValid.current = options;
  const linkOptions = lastValid.current;

  useEffect(() => {
    const onHashChange = () => setSettings(readLink());
    addEventListener("hashchange", onHashChange);
    return () => removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!linkOptions) return;
    const address = location.hash;
    const timer = setTimeout(() => {
      // A new link can be in the address bar before the page gets its event.
      if (location.hash === address) writeLink(linkOptions);
    }, LINK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [linkOptions]);

  function change(changes: Partial<Settings>) {
    setSettings((current) => {
      const next = { ...current, ...changes };
      // Each model has its own parameters.
      if (next.id !== current.id) next.parameters = undefined;
      return next;
    });
  }

  /** Resets everything except the model. */
  function reset() {
    setSettings(({ id }) => toSettings({ ...defaultOptions, id }));
  }

  return {
    settings,
    /** Undefined while the settings are not valid. */
    options,
    change,
    reset,
  };
}
