import { zipSync } from "fflate";
import type { LoadedPlateFile } from "@/types/plate-file";
import { md5Hex } from "@/lib/md5";
import { plateEnding, plateSuffix } from "@/lib/plate-ending";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const modelSettings = encoder.encode(
  '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n  <plate>\n    <metadata key="plater_id" value="1"/>\n    <metadata key="plater_name" value="automatic_plate_swap"/>\n    <metadata key="locked" value="false"/>\n    <metadata key="gcode_file" value="Metadata/plate_1.gcode"/>\n    <metadata key="thumbnail_file" value="Metadata/plate_1.png"/>\n    <metadata key="top_file" value="Metadata/top_1.png"/>\n    <metadata key="pick_file" value="Metadata/pick_1.png"/>\n    <metadata key="pattern_bbox_file" value="Metadata/plate_1.json"/>\n  </plate>\n</config> ',
);

export function buildAswap(file: LoadedPlateFile, counts: number[], repetitions: number) {
  const runs = Math.max(1, Math.floor(repetitions));
  const parts: Uint8Array[] = [encoder.encode(";\n")];
  const included = new Set<number>();

  for (let round = 0; round < runs; round++) {
    file.plates.forEach((plate, index) => {
      const count = Math.max(0, Math.floor(counts[index] ?? 0));
      if (count === 0) return;
      included.add(plate.index);
      const gcode = file.entries[`Metadata/plate_${plate.index}.gcode`];
      if (!gcode) throw new Error("This file could not be converted.");
      const rewritten = rewritePlate(gcode);
      for (let copy = 0; copy < count; copy++) parts.push(rewritten);
    });
  }

  const merged = concat(parts);
  const sliceSource = decoder.decode(file.entries["Metadata/slice_info.config"] ?? new Uint8Array());
  const archived: Record<string, Uint8Array> = {};

  for (const [name, data] of Object.entries(file.entries)) {
    if (/^Metadata\/plate_\d+\.gcode$/.test(name) || name === "Metadata/") continue;
    if (name === "Metadata/model_settings.config") {
      archived[name] = modelSettings;
      continue;
    }
    if (name === "Metadata/slice_info.config") {
      archived[name] = encoder.encode(rewriteSliceInfo(sliceSource, included));
      continue;
    }
    if (name === "Metadata/plate_1.gcode.md5") {
      archived[name] = encoder.encode(md5Hex(merged));
      continue;
    }
    archived[name] = data;
  }

  if (!archived["Metadata/plate_1.gcode.md5"]) {
    archived["Metadata/plate_1.gcode.md5"] = encoder.encode(md5Hex(merged));
  }

  archived["Metadata/"] = new Uint8Array(0);
  archived["Metadata/plate_1.gcode"] = merged;
  return zipSync(archived);
}

function rewritePlate(gcode: Uint8Array) {
  const text = decoder.decode(gcode);
  if (!text.endsWith(plateSuffix)) throw new Error("This file could not be converted.");
  return encoder.encode(text.slice(0, -plateSuffix.length) + plateEnding);
}

function concat(parts: Uint8Array[]) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function rewriteSliceInfo(source: string, included: Set<number>) {
  const normalized = source.replaceAll("\r\n", "\n");
  const header = normalized.match(/<header>[\s\S]*?<\/header>/)?.[0];
  const plate = normalized.match(/<plate>[\s\S]*?<\/plate>/)?.[0];
  if (!header || !plate) throw new Error("This file could not be converted.");

  let next = plate
    .split("\n")
    .filter((line) => !line.includes("<filament "))
    .join("\n");
  next = next.replaceAll(/\s+\/>/g, "/>");
  next = next.replaceAll(/error_code\s*=\s*"/g, 'error_code="');
  next = next.replace("\n    <warning ", "\n    \n    \n    <warning ");
  next = next.replace("\n  </plate>", `\n  ${filamentTags(normalized, included)}</plate>`);

  return (
    '<?xml version="1.0" encoding="UTF-8"?><config>\n  ' +
    header +
    "\n  " +
    next +
    "\n  \n</config>"
  );
}

function filamentTags(source: string, included: Set<number>) {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const block of source.match(/<plate>[\s\S]*?<\/plate>/g) ?? []) {
    const index = Number(block.match(/<metadata key="index" value="([^"]*)"/)?.[1]);
    if (!included.has(index)) continue;
    for (const tag of block.match(/<filament\b[^>]*>/g) ?? []) {
      const id = tag.match(/\bid="([^"]*)"/)?.[1];
      if (!id || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
  }
  if (ids.length === 0) ids.push("1");
  return ids.map((id) => `<filament id="${id}" used_m="0" used_g="0"/>`).join("");
}
