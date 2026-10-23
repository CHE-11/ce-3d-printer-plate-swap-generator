import { unzipSync } from "fflate";
import type { FilamentUse, LoadedPlateFile, PlateView } from "@/types/plate-file";

const decoder = new TextDecoder();

export function readPlateFile(fileName: string, data: Uint8Array): LoadedPlateFile {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(data);
  } catch {
    throw new Error("This file could not be read.");
  }

  const sliceBytes = entries["Metadata/slice_info.config"];
  if (!sliceBytes) throw new Error("This file could not be read.");

  const plates = parsePlates(decoder.decode(sliceBytes), entries);
  if (plates.length === 0) throw new Error("This file could not be read.");

  return { fileName, source: "gcode", entries, plates };
}

function parsePlates(slice: string, entries: Record<string, Uint8Array>): PlateView[] {
  const blocks = slice.match(/<plate>[\s\S]*?<\/plate>/g) ?? [];
  const plates: PlateView[] = [];

  for (const block of blocks) {
    const index = numberAttr(block, "index");
    const seconds = numberAttr(block, "prediction");
    if (index === null || seconds === null) continue;
    if (!entries[`Metadata/plate_${index}.gcode`]) continue;

    const filaments: FilamentUse[] = [];
    for (const tag of block.match(/<filament\b[^>]*>/g) ?? []) {
      const id = attr(tag, "id");
      const type = attr(tag, "type");
      const meters = Number(attr(tag, "used_m"));
      const grams = Number(attr(tag, "used_g"));
      if (!id || !Number.isFinite(meters) || !Number.isFinite(grams)) continue;
      const color = attr(tag, "color") || attr(tag, "colour");
      const filament: FilamentUse = { id, type, meters, grams };
      if (/^#[0-9A-Fa-f]{6}$/.test(color)) filament.color = color;
      filaments.push(filament);
    }

    plates.push({
      id: `plate-${index}`,
      index,
      seconds,
      filaments,
      thumbnail: entries[`Metadata/plate_${index}.png`] ?? null,
    });
  }

  return plates;
}

function numberAttr(block: string, key: string) {
  const value = block.match(new RegExp(`<metadata key="${key}" value="([^"]*)"\\s*/>`))?.[1];
  if (value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function attr(tag: string, name: string) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
}
