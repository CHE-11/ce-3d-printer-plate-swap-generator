"use client";

import { useMemo, useRef, useState, type DragEvent } from "react";
import { buildAswap } from "@/lib/build-aswap";
import { readAswapFile } from "@/lib/read-aswap-file";
import { readPlateFile } from "@/lib/read-plate-file";
import type { FilamentUse, LoadedPlateFile, PlateView } from "@/types/plate-file";
import Footer from "./Footer";
import Header, { type PrintTotals } from "./Header";
import PlateList from "./PlateList";
import { previewZoom } from "./preview-zoom";

export default function SwapModHome() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbUrlsRef = useRef<Record<string, string | null>>({});
  const [loaded, setLoaded] = useState<LoadedPlateFile | null>(null);
  const [counts, setCounts] = useState<number[]>([]);
  const [repetitions, setRepetitions] = useState(1);
  const [stem, setStem] = useState("swap");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [thumbUrls, setThumbUrls] = useState<Record<string, string | null>>({});
  const [zoom, setZoom] = useState(0);

  function replaceThumbs(next: LoadedPlateFile | null) {
    Object.values(thumbUrlsRef.current).forEach((url) => {
      if (url) URL.revokeObjectURL(url);
    });
    const urls: Record<string, string | null> = {};
    for (const plate of next?.plates ?? []) {
      if (!plate.thumbnail) {
        urls[plate.id] = null;
        continue;
      }
      const copy = new Uint8Array(plate.thumbnail.byteLength);
      copy.set(plate.thumbnail);
      urls[plate.id] = URL.createObjectURL(new Blob([copy], { type: "image/png" }));
    }
    thumbUrlsRef.current = urls;
    setThumbUrls(urls);
  }

  const totals = useMemo(() => summarize(loaded, counts, repetitions), [loaded, counts, repetitions]);
  const viewingAswap = loaded?.source === "aswap";
  const previewSize = previewZoom[zoom] ?? previewZoom[0];
  const canGenerate = loaded?.source === "gcode" && !working && counts.some((count) => count > 0);

  async function loadFile(file: File) {
    const name = file.name.toLowerCase();
    const isAswap = name.endsWith(".aswap.3mf");
    const isGcode = name.endsWith(".gcode.3mf");
    if (!isAswap && !isGcode) {
      setError("Choose a .gcode.3mf or .aswap.3mf file.");
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const next = isAswap ? readAswapFile(file.name, bytes) : readPlateFile(file.name, bytes);
      replaceThumbs(next);
      setLoaded(next);
      setCounts(next.plates.map(() => 1));
      setRepetitions(1);
      setError("");
    } catch (caught) {
      replaceThumbs(null);
      setLoaded(null);
      setCounts([]);
      setError(caught instanceof Error ? caught.message : "This file could not be read.");
    }
  }

  function addEmptyPlate() {
    if (!loaded || loaded.source !== "gcode") return;
    const plate: PlateView = {
      id: `swap-${crypto.randomUUID()}`,
      index: 0,
      seconds: 0,
      filaments: [],
      thumbnail: null,
      swapOnly: true,
    };
    setLoaded({ ...loaded, plates: [...loaded.plates, plate] });
    setCounts((current) => [...current, 1]);
  }

  function removePlate(index: number) {
    if (!loaded?.plates[index]?.swapOnly) return;
    setLoaded({ ...loaded, plates: loaded.plates.filter((_, plateIndex) => plateIndex !== index) });
    setCounts((current) => current.filter((_, countIndex) => countIndex !== index));
  }

  function reorderPlates(from: number, to: number) {
    if (!loaded || loaded.source !== "gcode" || from === to) return;
    setLoaded({ ...loaded, plates: moveItem(loaded.plates, from, to) });
    setCounts((current) => moveItem(current, from, to));
  }

  function resetAll() {
    replaceThumbs(null);
    setLoaded(null);
    setCounts([]);
    setRepetitions(1);
    setStem("swap");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function generateFile() {
    if (!loaded || !canGenerate) return;
    setWorking(true);
    setError("");
    await new Promise((resolve) => setTimeout(resolve, 20));
    try {
      const bytes = buildAswap(loaded, counts, repetitions);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const url = URL.createObjectURL(new Blob([copy]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${stem.trim() || "swap"}.aswap.3mf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "This file could not be converted.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div
      id="swap-mod-home"
      className={`flex h-dvh flex-col overflow-hidden bg-[#E8F0F8] text-[#283840] ${dragOver ? "outline outline-2 outline-[#0070F8]" : ""}`}
      onDragEnter={(event) => {
        if (!isFileDrag(event)) return;
        event.preventDefault();
        setDragOver(true);
      }}
      onDragOver={(event) => {
        if (!isFileDrag(event)) return;
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        if (!isFileDrag(event)) return;
        event.preventDefault();
        setDragOver(false);
        const file = event.dataTransfer.files[0];
        if (file) void loadFile(file);
      }}
    >
      <Header
        fileInputRef={fileInputRef}
        loaded={loaded}
        viewingAswap={viewingAswap}
        repetitions={repetitions}
        setRepetitions={setRepetitions}
        totals={totals}
        stem={stem}
        setStem={setStem}
        canGenerate={Boolean(canGenerate)}
        working={working}
        error={error}
        onLoadFile={(file) => void loadFile(file)}
        onReset={resetAll}
        onGenerate={() => void generateFile()}
        canAddEmptyPlate={Boolean(loaded) && !viewingAswap}
        onAddEmptyPlate={addEmptyPlate}
      />
      <PlateList
        loaded={loaded}
        counts={counts}
        setCounts={setCounts}
        viewingAswap={viewingAswap}
        previewSize={previewSize}
        thumbUrls={thumbUrls}
        onReorder={reorderPlates}
        onRemove={removePlate}
      />
      <Footer loaded={loaded} zoom={zoom} setZoom={setZoom} previewSize={previewSize} />
    </div>
  );
}

function isFileDrag(event: DragEvent) {
  return Array.from(event.dataTransfer.types).includes("Files");
}

function moveItem<T>(items: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = items.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function summarize(loaded: LoadedPlateFile | null, counts: number[], repetitions: number): PrintTotals {
  if (!loaded) return { seconds: 0, discs: 0, filaments: [] as FilamentUse[] };
  const factor = Math.max(1, Math.floor(repetitions) || 1);
  const grouped = new Map<string, FilamentUse>();
  let seconds = 0;

  loaded.plates.forEach((plate, index) => {
    const count = loaded.source === "aswap" ? 1 : Math.max(0, counts[index] ?? 0) * factor;
    seconds += plate.seconds * count;
    for (const filament of plate.filaments) {
      const current = grouped.get(filament.id) ?? { id: filament.id, type: filament.type, meters: 0, grams: 0 };
      current.meters += filament.meters * count;
      current.grams += filament.grams * count;
      grouped.set(filament.id, current);
    }
  });

  return { seconds, discs: loaded.plates.length, filaments: [...grouped.values()] };
}
