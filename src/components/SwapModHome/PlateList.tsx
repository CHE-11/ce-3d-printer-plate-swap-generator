import { Dispatch, SetStateAction } from "react";
import { LoadedPlateFile } from "@/types/plate-file";
import { Input } from "@/components/ui/input";
import { formatAmount, formatDuration } from "@/lib/format-print";


const fieldInput = "bg-white! text-[#283840]! focus-visible:border-[#0070F8]! focus-visible:ring-[#0070F8]/50!";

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
  thumbUrls: (string | null)[];
}

export default function PlateList({ loaded, counts, setCounts, viewingAswap, previewSize, thumbUrls }: PlateCardProps) {

  return (
    <main id="plate-list" className="mx-auto flex w-full max-w-[1280px] flex-1 items-start gap-4 overflow-x-auto px-4 py-6">
      {loaded ? (
        loaded.plates.map((plate, index) => (
          <article
            id={`plate-card-${plate.index}`}
            key={plate.index}
            className={`flex h-fit shrink-0 flex-col rounded-md border border-[#C8D0E0] bg-[#F8F8F8] p-3 shadow-sm ${previewSize.card}`}
          >
            <div id={`plate-card-heading-${plate.index}`} className="flex gap-2 text-sm">
              <span id={`plate-card-index-${plate.index}`} className="font-semibold">
                {plate.index}
              </span>
              <span id={`plate-card-name-${plate.index}`} className="min-w-0">
                <span id={`plate-card-file-${plate.index}`} className="block truncate">
                  {loaded.fileName}
                </span>
                <span id={`plate-card-path-${plate.index}`} className="block text-xs text-[#687888]">
                  /plate_{plate.index}
                </span>
              </span>
            </div>
            <div
              id={`plate-preview-${plate.index}`}
              className={`mt-2 flex items-center justify-center rounded bg-[#E8EEF4] ${previewSize.preview}`}
            >
              {thumbUrls[index] ? (
                <div
                  id={`plate-image-${plate.index}`}
                  aria-hidden="true"
                  className={`w-full bg-contain bg-center bg-no-repeat ${previewSize.image}`}
                  style={{ backgroundImage: `url("${thumbUrls[index]}")` }}
                />
              ) : (
                <span id={`plate-image-empty-${plate.index}`} className="text-xs text-[#687888]">
                  No preview
                </span>
              )}
            </div>
            <div id={`plate-time-row-${plate.index}`} className="mt-3 flex items-center justify-between gap-2 text-sm">
              <span id={`plate-time-${plate.index}`}>{formatDuration(plate.seconds)}</span>
              {viewingAswap ? null : (
                <Input
                  id={`plate-count-${plate.index}`}
                  className={`h-8 w-14 text-center ${fieldInput}`}
                  type="number"
                  min={0}
                  value={counts[index] ?? 0}
                  onChange={(event) => {
                    const next = Math.max(0, Math.floor(Number(event.target.value) || 0));
                    setCounts((current) => current.map((count, countIndex) => (countIndex === index ? next : count)));
                  }}
                />
              )}
            </div>
            <div
              id={`plate-filament-${plate.index}`}
              className="mt-3 grid grid-cols-[auto_auto_auto_auto_auto] items-center gap-x-2 gap-y-2 text-xs leading-4 whitespace-nowrap"
            >
              {(plate.filaments.length > 0 ? plate.filaments : [{ id: "1", type: "", meters: 0, grams: 0 }]).map(
                (filament) => {
                  const fill = filament.color || "#000000";
                  return (
                    <div id={`plate-filament-${plate.index}-${filament.id}`} key={filament.id} className="contents">
                      <span
                        id={`plate-filament-swatch-${plate.index}-${filament.id}`}
                        className="size-4 shrink-0 rounded-full border-2 border-[#687888]"
                        style={{ backgroundColor: fill }}
                      />
                      <span
                        id={`plate-filament-label-${plate.index}-${filament.id}`}
                        title={colorName(filament.color)}
                      >
                        #{filament.id}
                      </span>
                      <span id={`plate-filament-type-${plate.index}-${filament.id}`}>{filament.type || "—"}</span>
                      <span id={`plate-filament-grams-${plate.index}-${filament.id}`} className="text-right">
                        {formatAmount(filament.grams)} g
                      </span>
                      <span id={`plate-filament-meters-${plate.index}-${filament.id}`} className="text-right">
                        {formatAmount(filament.meters)} m
                      </span>
                    </div>
                  );
                },
              )}
            </div>
          </article>
        ))
      ) : (
        <p id="plate-list-empty" className="text-sm text-[#687888]">
          Drop a .gcode.3mf or .aswap.3mf file here, or use Upload file.
        </p>
      )}
    </main>
  );
}