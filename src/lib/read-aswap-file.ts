import { unzipSync } from "fflate";
import type { FilamentUse, LoadedPlateFile, PlateView } from "@/types/plate-file";

const decoder = new TextDecoder();
const encoder = new TextEncoder();
const headerStart = encoder.encode("HEADER_BLOCK_START");
const headerEnd = encoder.encode("HEADER_BLOCK_END");

type HeaderPlate = {
  seconds: number;
  filaments: FilamentUse[];
  fingerprint: string;
};

type FilamentProfile = {
  type: string;
  color: string;
};

export function readAswapFile(fileName: string, data: Uint8Array): LoadedPlateFile {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(data);
  } catch {
    throw new Error("This file could not be read.");
  }

  const gcode = entries["Metadata/plate_1.gcode"];
  if (!gcode) throw new Error("This file could not be read.");

  const profiles = readFilamentProfiles(entries["Metadata/project_settings.config"]);
  const headers = readHeaders(gcode, profiles);
  if (headers.length === 0) throw new Error("This file could not be read.");

  return { fileName, source: "aswap", entries: {}, plates: pairThumbnails(headers, entries) };
}

function readHeaders(gcode: Uint8Array, profiles: FilamentProfile[]): HeaderPlate[] {
  const plates: HeaderPlate[] = [];
  let from = 0;

  while (from < gcode.length) {
    const start = indexOfBytes(gcode, headerStart, from);
    if (start < 0) break;
    const end = indexOfBytes(gcode, headerEnd, start + headerStart.length);
    if (end < 0) break;

    const plate = parseHeader(decoder.decode(gcode.subarray(start, end)), profiles);
    if (plate) plates.push(plate);
    from = end + headerEnd.length;
  }

  return plates;
}

function parseHeader(header: string, profiles: FilamentProfile[]): HeaderPlate | null {
  const time = header.match(/total estimated time:\s*(\d+)\s*h\s*(\d+)\s*m\s*(\d+)\s*s/);
  if (!time) return null;

  const seconds = Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3]);
  const lengths = numberList(header.match(/total filament length \[mm\]\s*:\s*([^\r\n]+)/)?.[1]);
  const weights = numberList(header.match(/total filament weight \[g\]\s*:\s*([^\r\n]+)/)?.[1]);
  const ids = (header.match(/^; filament:\s*([^\r\n]+)/m)?.[1] ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const labelIds = header.match(/model label id:\s*([^\r\n]+)/)?.[1]?.trim() ?? "";

  const filaments: FilamentUse[] = [];
  for (let index = 0; index < ids.length; index++) {
    const id = ids[index];
    const millimeters = lengths[index];
    const grams = weights[index];
    if (!id || millimeters === undefined || grams === undefined) continue;
    if (!Number.isFinite(millimeters) || !Number.isFinite(grams)) continue;

    const profile = profiles[Number(id) - 1];
    const filament: FilamentUse = {
      id,
      type: profile?.type ?? "",
      meters: millimeters / 1000,
      grams,
    };
    if (profile?.color) filament.color = profile.color;
    filaments.push(filament);
  }

  const weightsKey = filaments.map((filament) => `${filament.id}:${filament.grams}`).join(",");
  return { seconds, filaments, fingerprint: `${seconds}|${weightsKey}|${labelIds}` };
}

function pairThumbnails(headers: HeaderPlate[], entries: Record<string, Uint8Array>): PlateView[] {
  const pngs = Object.entries(entries)
    .flatMap(([name, data]) => {
      const index = Number(name.match(/^Metadata\/plate_(\d+)\.png$/)?.[1]);
      return Number.isInteger(index) ? [{ index, data }] : [];
    })
    .sort((left, right) => left.index - right.index);

  const seen = new Map<string, Uint8Array | null>();
  let pngCursor = 0;

  return headers.map((header, index) => {
    let thumbnail = seen.get(header.fingerprint);
    if (thumbnail === undefined) {
      thumbnail = pngs[pngCursor]?.data ?? null;
      pngCursor += 1;
      seen.set(header.fingerprint, thumbnail);
    }

    return {
      id: `plate-${index + 1}`,
      index: index + 1,
      seconds: header.seconds,
      filaments: header.filaments,
      thumbnail,
    };
  });
}

function readFilamentProfiles(bytes: Uint8Array | undefined): FilamentProfile[] {
  if (!bytes) return [];
  try {
    const data = JSON.parse(decoder.decode(bytes)) as {
      filament_type?: unknown;
      filament_colour?: unknown;
    };
    const types = stringList(data.filament_type);
    const colors = stringList(data.filament_colour);
    const count = Math.max(types.length, colors.length);
    return Array.from({ length: count }, (_, index) => ({
      type: types[index] ?? "",
      color: cssColor(colors[index] ?? ""),
    }));
  } catch {
    return [];
  }
}

function stringList(value: unknown) {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function cssColor(value: string) {
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "";
}

function numberList(value: string | undefined) {
  if (!value) return [];
  return value.split(",").map((part) => Number(part.trim()));
}

function indexOfBytes(haystack: Uint8Array, needle: Uint8Array, from: number) {
  const limit = haystack.length - needle.length;
  for (let index = from; index <= limit; index++) {
    if (haystack[index] !== needle[0]) continue;
    let matched = true;
    for (let offset = 1; offset < needle.length; offset++) {
      if (haystack[index + offset] !== needle[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return index;
  }
  return -1;
}
