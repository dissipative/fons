import { useState } from "preact/hooks";
import { pngFileName } from "../engine/index.ts";
import { Gallery } from "./components/Gallery.tsx";
import { Header } from "./components/Header.tsx";
import { Preview } from "./components/Preview.tsx";
import { SettingsForm } from "./components/SettingsForm.tsx";
import { useNotice } from "./hooks/useNotice.ts";
import { useSettings } from "./hooks/useSettings.ts";
import { exportPng, isServerRenderer, saveFile } from "./rendering/export.ts";
import { copyLink } from "./share.ts";

export function App() {
  const { settings, options, change, reset } = useSettings();
  const { notice, notify } = useNotice();
  const [isExporting, setIsExporting] = useState(false);

  async function share() {
    notify(options ? await copyLink(options) : "Check the settings");
  }

  async function download() {
    if (!options) return notify("Check the size and the seed");
    setIsExporting(true);
    try {
      saveFile(await exportPng(options), pngFileName(options));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      notify(`Could not save the PNG. ${reason}`);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <>
      <Header onShare={share} />
      <main>
        <div class="main">
          <Preview modelId={settings.id} options={options} />
          <SettingsForm
            settings={settings}
            isExporting={isExporting}
            onChange={change}
            onReset={reset}
            onSubmit={download}
          />
          <Gallery selected={settings.id} onSelect={(id) => change({ id })} />
        </div>
        <footer class="row">
          <span>Fons Studio &nbsp; / &nbsp; Algorithmic wallpapers</span>
          <span>
            {isServerRenderer()
              ? "Rendered on the server"
              : "Rendered in the browser"}
          </span>
        </footer>
      </main>
      <div class="notice" role="status" hidden={!notice}>
        {notice}
      </div>
    </>
  );
}
