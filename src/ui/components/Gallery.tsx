import { useEffect, useRef, useState } from "preact/hooks";
import { modelIds, models, type ModelId } from "../../engine/index.ts";
import { renderThumbnail } from "../rendering/thumbnail.ts";
import { Icon } from "./Icon.tsx";

interface GalleryProps {
  selected: ModelId;
  onSelect: (id: ModelId) => void;
}

export function Gallery({ selected, onSelect }: GalleryProps) {
  const slider = useRef<HTMLDivElement>(null);
  const thumbnails = useThumbnails();

  useEffect(() => {
    const tile = slider.current?.children[modelIds.indexOf(selected)];
    if (slider.current && tile instanceof HTMLElement) {
      scrollToTile(slider.current, tile);
    }
  }, [selected]);

  function scrollPage(direction: -1 | 1) {
    const list = slider.current;
    const left = direction * (list?.clientWidth ?? 0) * 0.8;
    list?.scrollBy({ left, behavior: "smooth" });
  }

  return (
    <section class="shelf">
      <div class="row">
        <h2>
          Collection <span class="badge">{modelIds.length}</span>
        </h2>
        <div class="tools">
          <button type="button" title="Back" onClick={() => scrollPage(-1)}>
            <Icon name="left" />
          </button>
          <button type="button" title="Forward" onClick={() => scrollPage(1)}>
            <Icon name="right" />
          </button>
        </div>
      </div>
      <div class="slider" ref={slider}>
        {modelIds.map((id) => (
          <button
            key={id}
            type="button"
            class="tile"
            aria-pressed={id === selected}
            onClick={() => onSelect(id)}
          >
            <img alt="" src={thumbnails[id]} />
            <div>{models[id].name}</div>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Scrolls only if a part of the tile is not visible. */
function scrollToTile(list: HTMLElement, tile: HTMLElement) {
  const start = tile.offsetLeft - list.offsetLeft;
  const end = start + tile.offsetWidth;
  const isVisible =
    start >= list.scrollLeft && end <= list.scrollLeft + list.clientWidth;
  if (!isVisible) list.scrollLeft = start;
}

/** Renders one thumbnail after the other, so the preview stays fast. */
function useThumbnails() {
  const [thumbnails, setThumbnails] = useState<
    Partial<Record<ModelId, string>>
  >({});

  useEffect(() => {
    async function renderAll() {
      for (const id of modelIds) {
        const url = await renderThumbnail(id);
        setThumbnails((current) => ({ ...current, [id]: url }));
      }
    }
    renderAll().catch(console.error);
  }, []);

  return thumbnails;
}
