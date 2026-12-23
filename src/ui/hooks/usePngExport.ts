import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { RenderOptions } from "../../engine/index.ts";
import {
  canShareFile,
  downloadFile,
  exportPng,
  shareFile,
} from "../rendering/export.ts";

/** Renders the PNG, and then downloads it or opens the share sheet. */
export function usePngExport(
  options: RenderOptions | undefined,
  notify: (text: string) => void,
) {
  const [isExporting, setIsExporting] = useState(false);
  /** The PNG of these options. The share sheet can open without a new render. */
  const [readyFile, setReadyFile] = useState<File>();
  const newestOptions = useRef(options);
  newestOptions.current = options;

  // Before the next touch: an effect after the paint is too late.
  useLayoutEffect(() => setReadyFile(undefined), [options]);

  async function save() {
    if (!options) return notify("Check the size and the seed");
    try {
      const file = readyFile ?? (await render(options));
      if (!canShareFile(file)) return downloadFile(file);
      // The user can change the settings during the render.
      const isNewest = newestOptions.current === options;
      if (isNewest) setReadyFile(file);
      if (await shareFile(file)) return;
      notify(
        isNewest
          ? "The PNG is ready. Touch Share PNG."
          : "The settings changed. Touch Download PNG again.",
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      notify(`Could not save the PNG. ${reason}`);
    }
  }

  async function render(options: RenderOptions) {
    setIsExporting(true);
    try {
      return await exportPng(options);
    } finally {
      setIsExporting(false);
    }
  }

  return { isExporting, isReady: Boolean(readyFile), save };
}
