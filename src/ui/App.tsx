import { Gallery } from "./components/Gallery.tsx";
import { Header } from "./components/Header.tsx";
import { Preview } from "./components/Preview.tsx";
import { SettingsForm } from "./components/SettingsForm.tsx";
import { useNotice } from "./hooks/useNotice.ts";
import { usePngExport } from "./hooks/usePngExport.ts";
import { useSettings } from "./hooks/useSettings.ts";
import { isServerRenderer } from "./rendering/export.ts";
import { copyLink } from "./share.ts";

export function App() {
  const { settings, options, change, reset } = useSettings();
  const { notice, notify } = useNotice();
  const { isExporting, isReady, save } = usePngExport(options, notify);

  async function share() {
    notify(options ? await copyLink(options) : "Check the settings");
  }

  return (
    <>
      <Header onShare={share} />
      <main>
        <div class="main">
          <Preview
            modelId={settings.id}
            options={options}
            rotation={settings.rotation ?? 0}
            onRotate={(rotation) => change({ rotation: rotation || undefined })}
          />
          <SettingsForm
            settings={settings}
            isExporting={isExporting}
            isReady={isReady}
            onChange={change}
            onReset={reset}
            onSubmit={save}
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
