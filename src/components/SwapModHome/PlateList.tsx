import { useRef, useState, type Dispatch, type DragEvent, type SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAmount, formatDuration } from "@/lib/format-print";
import type { LoadedPlateFile } from "@/types/plate-file";

const fieldInput = "bg-white! text-[#283840]! focus-visible:border-[#0070F8]! focus-visible:ring-[#0070F8]/50!";

const plateDragType = "application/x-plate-index";

const namedColors: [string, string][] = [
  ["#000000", "Black"],
  ["#FFFFFF", "White"],
  ["#808080", "Gray"],
  ["#C0C0C0", "Silver"],
  ["#FF0000", "Red"],
  ["#800000", "Maroon"],
  ["#FFA500", "Orange"],
  ["#FFD700", "Gold"],
  ["#FFFF00", "Yellow"],
  ["#008000", "Green"],
  ["#00FF00", "Lime"],
  ["#008080", "Teal"],
  ["#00FFFF", "Cyan"],
  ["#0000FF", "Blue"],
  ["#000080", "Navy"],
  ["#800080", "Purple"],
  ["#FF00FF", "Magenta"],
  ["#FFC0CB", "Pink"],
  ["#A52A2A", "Brown"],
  ["#F5F5DC", "Beige"],
];

function colorName(color: string | undefined) {
  const rgb = parseHex(color);
  if (!rgb) return "Black";
  let best = namedColors[0][1];
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const [hex, name] of namedColors) {
    const sample = parseHex(hex);
    if (!sample) continue;
    const distance = (rgb[0] - sample[0]) ** 2 + (rgb[1] - sample[1]) ** 2 + (rgb[2] - sample[2]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = name;
    }
  }
  return best;
}

function parseHex(color: string | undefined) {
  const match = color?.match(/^#([0-9A-Fa-f]{6})$/);
  if (!match) return null;
  const value = match[1];
  return [Number.parseInt(value.slice(0, 2), 16), Number.parseInt(value.slice(2, 4), 16), Number.parseInt(value.slice(4, 6), 16)];
}

interface PlateCardProps {
  loaded: LoadedPlateFile | null;
  counts: number[];
  setCounts: Dispatch<SetStateAction<number[]>>;
  viewingAswap: boolean;
  previewSize: {
    card: string;
    preview: string;
    image: string;
  };
  thumbUrls: Record<string, string | null>;
  onReorder: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}

export default function PlateList({
  loaded,
  counts,
  setCounts,
  viewingAswap,
  previewSize,
  thumbUrls,
  onReorder,
  onRemove,
}: PlateCardProps) {
  const dragIndexRef = useRef<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const canReorder = Boolean(loaded) && !viewingAswap;

  function clearDrag() {
    dragIndexRef.current = null;
    setDragIndex(null);
    setOverIndex(null);
  }

  function startDrag(index: number, event: DragEvent<HTMLElement>) {
    event.dataTransfer.setData(plateDragType, String(index));
    event.dataTransfer.effectAllowed = "move";
    dragIndexRef.current = index;
    setDragIndex(index);
  }

  function allowDrop(index: number, event: DragEvent<HTMLElement>) {
    if (dragIndexRef.current === null) return;
    if (event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overIndex !== index) setOverIndex(index);
  }

  function dropPlate(index: number, event: DragEvent<HTMLElement>) {
    if (dragIndexRef.current === null) return;
    event.preventDefault();
    event.stopPropagation();
    const from = dragIndexRef.current;
    if (from !== index) onReorder(from, index);
    clearDrag();
  }

  return (
    <main id="plate-list" className="mx-auto flex w-full max-w-[1280px] flex-1 flex-wrap content-start items-start gap-4 overflow-auto px-4 py-6">
      {loaded ? (
        loaded.plates.map((plate, index) => {
          const thumbUrl = thumbUrls[plate.id];
          const dragging = dragIndex === index;
          const dropTarget = overIndex === index && dragIndex !== null && dragIndex !== index;
          return (
            <article
              id={`plate-card-${plate.id}`}
              key={plate.id}
              draggable={canReorder}
              onDragStart={(event) => {
                if (!canReorder) return;
                startDrag(index, event);
              }}
              onDragEnd={clearDrag}
              onDragOver={(event) => allowDrop(index, event)}
              onDrop={(event) => dropPlate(index, event)}
              className={`flex h-fit shrink-0 flex-col rounded-md border border-[#C8D0E0] bg-[#F8F8F8] p-3 shadow-sm ${previewSize.card} ${canReorder ? "cursor-grab active:cursor-grabbing" : ""} ${dragging ? "opacity-50" : ""} ${dropTarget ? "ring-2 ring-[#0070F8]" : ""}`}
            >
              <div id={`plate-card-heading-${plate.id}`} className="flex gap-2 text-sm">
                <span id={`plate-card-index-${plate.id}`} className="font-semibold">
                  {plate.swapOnly ? "Swap" : plate.index}
                </span>
                <span id={`plate-card-name-${plate.id}`} className="min-w-0 flex-1">
                  <span id={`plate-card-file-${plate.id}`} className="block truncate">
                    {plate.swapOnly ? "Plate switch" : loaded.fileName}
                  </span>
                  <span id={`plate-card-path-${plate.id}`} className="block text-xs text-[#687888]">
                    {plate.swapOnly ? "Empty plate" : `/plate_${plate.index}`}
                  </span>
                </span>
                {plate.swapOnly ? (
                  <Button
                    id={`plate-remove-${plate.id}`}
                    className="h-7 cursor-pointer! rounded-full! bg-white! px-2 text-xs font-semibold text-[#0070F8]! hover:bg-[#E8F2FF]!"
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                    }}
                    onClick={() => onRemove(index)}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <div
                id={`plate-preview-${plate.id}`}
                className={`mt-2 flex items-center justify-center rounded bg-[#E8EEF4] ${previewSize.preview}`}
              >
                {thumbUrl ? (
                  <div
                    id={`plate-image-${plate.id}`}
                    aria-hidden="true"
                    className={`w-full bg-contain bg-center bg-no-repeat ${previewSize.image}`}
                    style={{ backgroundImage: `url("${thumbUrl}")` }}
                  />
                ) : (
                  <span id={`plate-image-empty-${plate.id}`} className="text-xs text-[#687888]">
                    No preview
                  </span>
                )}
              </div>
              <div id={`plate-time-row-${plate.id}`} className="mt-3 flex items-center justify-between gap-2 text-sm">
                <span id={`plate-time-${plate.id}`}>{formatDuration(plate.seconds)}</span>
                {viewingAswap ? null : (
                  <Input
                    id={`plate-count-${plate.id}`}
                    className={`h-8 w-14 cursor-auto! text-center ${fieldInput}`}
                    type="number"
                    min={0}
                    draggable
                    value={counts[index] ?? 0}
                    onDragStart={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                    }}
                    onChange={(event) => {
                      const next = Math.max(0, Math.floor(Number(event.target.value) || 0));
                      setCounts((current) => current.map((count, countIndex) => (countIndex === index ? next : count)));
                    }}
                  />
                )}
              </div>
              <div
                id={`plate-filament-${plate.id}`}
                className="mt-3 grid grid-cols-[auto_auto_auto_auto_auto] items-center gap-x-2 gap-y-2 text-xs leading-4 whitespace-nowrap"
              >
                {plate.swapOnly ? (
                  <p id={`plate-filament-empty-${plate.id}`} className="col-span-5 text-[#687888]">
                    No filament
                  </p>
                ) : (
                  (plate.filaments.length > 0 ? plate.filaments : [{ id: "1", type: "", meters: 0, grams: 0 }]).map(
                    (filament) => {
                      const fill = filament.color || "#000000";
                      return (
                        <div id={`plate-filament-${plate.id}-${filament.id}`} key={filament.id} className="contents">
                          <span
                            id={`plate-filament-swatch-${plate.id}-${filament.id}`}
                            className="size-4 shrink-0 rounded-full border-2 border-[#687888]"
                            style={{ backgroundColor: fill }}
                          />
                          <span id={`plate-filament-label-${plate.id}-${filament.id}`} title={colorName(filament.color)}>
                            #{filament.id}
                          </span>
                          <span id={`plate-filament-type-${plate.id}-${filament.id}`}>{filament.type || "—"}</span>
                          <span id={`plate-filament-grams-${plate.id}-${filament.id}`} className="text-right">
                            {formatAmount(filament.grams)} g
                          </span>
                          <span id={`plate-filament-meters-${plate.id}-${filament.id}`} className="text-right">
                            {formatAmount(filament.meters)} m
                          </span>
                        </div>
                      );
                    },
                  )
                )}
              </div>
            </article>
          );
        })
      ) : (
        <p id="plate-list-empty" className="text-sm text-[#687888]">
          Drop a .gcode.3mf or .aswap.3mf file here, or use Upload file.
        </p>
      )}
    </main>
  );
}
