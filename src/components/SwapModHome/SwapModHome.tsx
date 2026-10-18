"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildAswap } from "@/lib/build-aswap";
import { formatAmount, formatDuration } from "@/lib/format-print";
import { readAswapFile } from "@/lib/read-aswap-file";
import { readPlateFile } from "@/lib/read-plate-file";
import type { FilamentUse, LoadedPlateFile } from "@/types/plate-file";

const actionButton =
  "h-7 rounded-full! bg-[#F8F8F8]! px-3 text-xs font-semibold text-[#0070F8]! hover:bg-[#E8F2FF]!";

const fieldInput =
  "bg-white! text-[#283840]! focus-visible:border-[#0070F8]! focus-visible:ring-[#0070F8]/50!";

const previewZoom = [
  { card: "w-56", preview: "h-40", image: "h-36", percent: 100 },
  { card: "w-80", preview: "h-72", image: "h-64", percent: 178 },
  { card: "w-[26rem]", preview: "h-[22rem]", image: "h-[20rem]", percent: 222 },
  { card: "w-[34rem]", preview: "h-[32rem]", image: "h-[30rem]", percent: 333 },
  { card: "w-[46rem]", preview: "h-[44rem]", image: "h-[42rem]", percent: 467 },
  { card: "w-[60rem]", preview: "h-[58rem]", image: "h-[56rem]", percent: 622 },
] as const;

export default function SwapModHome() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbUrlsRef = useRef<(string | null)[]>([]);
  const [loaded, setLoaded] = useState<LoadedPlateFile | null>(null);
  const [counts, setCounts] = useState<number[]>([]);
  const [repetitions, setRepetitions] = useState(1);
  const [stem, setStem] = useState("swap");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [thumbUrls, setThumbUrls] = useState<(string | null)[]>([]);
  const [zoom, setZoom] = useState(0);

  function replaceThumbs(next: LoadedPlateFile | null) {
    thumbUrlsRef.current.forEach((url) => {
      if (url) URL.revokeObjectURL(url);
    });
    const urls = next
      ? next.plates.map((plate) => {
          if (!plate.thumbnail) return null;
          const copy = new Uint8Array(plate.thumbnail.byteLength);
          copy.set(plate.thumbnail);
          return URL.createObjectURL(new Blob([copy], { type: "image/png" }));
        })
      : [];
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
        event.preventDefault();
        setDragOver(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        const file = event.dataTransfer.files[0];
        if (file) void loadFile(file);
      }}
    >
      <header id="swap-mod-header" className="bg-[#0070F8] text-white">
        <div id="swap-mod-header-inner" className="mx-auto w-full max-w-[1280px] px-4 py-3">
          <h1 id="swap-mod-title" className="text-lg font-semibold tracking-wide">
            CE | 3D Printer Plate Swap Generator
          </h1>
          <div id="swap-mod-toolbar" className="mt-3 flex flex-wrap items-start gap-x-8 gap-y-4">
            <div id="header-actions" className="flex w-36 flex-col gap-1.5">
              <input
                id="upload-file-input"
                ref={fileInputRef}
                className="hidden"
                type="file"
                accept=".gcode.3mf,.aswap.3mf"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void loadFile(file);
                }}
              />
              <Button
                id="upload-file"
                className={`${actionButton} w-full!`}
                type="button"
                onClick={() => fileInputRef.current?.click()}
              >
                Upload file
              </Button>
              <Button id="rest-all" className={`${actionButton} w-full!`} type="button" disabled={!loaded} onClick={resetAll}>
                Clear
              </Button>
              <div id="repetitions-column" className="mt-1">
                <Label id="repetitions-label" className="text-white" htmlFor="repetitions-input">
                  Repetitions
                </Label>
                <div id="repetitions-stepper" className="mt-1 flex items-center gap-1">
                  <Button
                    id="repetitions-minus"
                    className={`${actionButton} w-7! px-0!`}
                    type="button"
                    aria-label="Decrease repetitions"
                    disabled={viewingAswap}
                    onClick={() => setRepetitions((current) => Math.max(1, current - 1))}
                  >
                    −
                  </Button>
                  <Input
                    id="repetitions-input"
                    className={`h-7 min-w-0 flex-1 px-1 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${fieldInput}`}
                    type="number"
                    min={1}
                    value={repetitions}
                    disabled={viewingAswap}
                    onChange={(event) => setRepetitions(Math.max(1, Number(event.target.value) || 1))}
                  />
                  <Button
                    id="repetitions-plus"
                    className={`${actionButton} w-7! px-0!`}
                    type="button"
                    aria-label="Increase repetitions"
                    disabled={viewingAswap}
                    onClick={() => setRepetitions((current) => current + 1)}
                  >
                    +
                  </Button>
                </div>
              </div>
            </div>
  
            <div id="print-details">
              <p id="print-details-label" className="text-sm font-semibold">
                Print Details:
              </p>
              <p id="print-time" className="mt-1 text-sm">
                Time: <span id="print-time-value">{loaded ? formatDuration(totals.seconds) : "—"}</span>
              </p>
              <p id="print-discs" className="text-sm">
                Plates: <span id="print-discs-value">{loaded ? totals.discs : "—"}</span>
              </p>
            </div>
  
            <div id="consumables-info">
              <p id="consumables-label" className="text-sm font-semibold">
                Consumables Used:
              </p>
              <div id="consumables-list" className="flex flex-row gap-5 text-sm leading-5">
                {totals.filaments.length === 0 ? (
                  <p id="consumables-empty" className="mt-1 text-sm">
                    —
                  </p>
                ) : (
                  totals.filaments.map((filament) => (
                    <div id={`consumable-${filament.id}`} key={filament.id} className="mt-1 text-sm leading-5">
                      <p id={`consumable-${filament.id}-name`}>Filament {filament.id}:</p>
                      <p id={`consumable-${filament.id}-length`}>{formatAmount(filament.meters)}m</p>
                      <p id={`consumable-${filament.id}-weight`}>{formatAmount(filament.grams)}g</p>
                    </div>
                  ))
                )}
              </div>
            </div>
  
            <div id="file-name-fields" className="text-sm">
              <Label id="file-name-label" className="text-white" htmlFor="file-name-input">
                File Name:
              </Label>
              <div id="file-name-row" className="mt-1 flex items-center gap-2">
                <Input
                  id="file-name-input"
                  className={`h-8 w-36 ${fieldInput}`}
                  value={stem}
                  disabled={viewingAswap}
                  onChange={(event) => setStem(event.target.value)}
                />
                <span id="file-name-suffix">.aswap.3mf</span>
              </div>
              <Button
                id="generate-file"
                className={`${actionButton} mt-2 w-full!`}
                type="button"
                disabled={!canGenerate}
                onClick={() => void generateFile()}
              >
                {working ? "Working…" : "Generate file"}
              </Button>
            </div>
          </div>
          {error ? (
            <p id="swap-mod-error" className="mt-3 text-sm text-[#FFE4E4]">
              {error}
            </p>
          ) : null}
        </div>
      </header>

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
              <div id={`plate-filament-${plate.index}`} className="mt-3 flex gap-2 text-xs leading-4">
                <span
                  id={`plate-filament-swatch-${plate.index}`}
                  className={`mt-1 size-3 shrink-0 rounded-full ${plate.filaments[0]?.color ? "" : "bg-black"}`}
                  style={plate.filaments[0]?.color ? { backgroundColor: plate.filaments[0].color } : undefined}
                />
                <div id={`plate-filament-text-${plate.index}`}>
                  {(plate.filaments.length > 0 ? plate.filaments : [{ id: "1", type: "", meters: 0, grams: 0 }]).map(
                    (filament) => (
                      <p id={`plate-filament-${plate.index}-${filament.id}`} key={filament.id}>
                        <span id={`plate-filament-label-${plate.index}-${filament.id}`} className="block">
                          filament {filament.id}
                        </span>
                        <span id={`plate-filament-type-${plate.index}-${filament.id}`} className="block">
                          {filament.type || "—"}
                        </span>
                        <span id={`plate-filament-grams-${plate.index}-${filament.id}`} className="block">
                          {formatAmount(filament.grams)} g
                        </span>
                        <span id={`plate-filament-meters-${plate.index}-${filament.id}`} className="block">
                          {formatAmount(filament.meters)} m
                        </span>
                      </p>
                    ),
                  )}
                </div>
              </div>
            </article>
          ))
        ) : (
          <p id="plate-list-empty" className="text-sm text-[#687888]">
            Drop a .gcode.3mf or .aswap.3mf file here, or use Upload file.
          </p>
        )}
      </main>
      <footer id="swap-mod-footer" className="flex h-10 shrink-0 items-center justify-center bg-[#283840]">
        <div id="zoom-controls" className="flex items-center gap-2">
          <Button
            id="zoom-out"
            className={`${actionButton} w-7! px-0!`}
            type="button"
            aria-label="Zoom out"
            disabled={!loaded || zoom === 0}
            onClick={() => setZoom((current) => Math.max(0, current - 1))}
          >
            −
          </Button>
          <span id="zoom-percent" className="w-12 text-center text-xs font-semibold text-white tabular-nums">
            {previewSize.percent}%
          </span>
          <Button
            id="zoom-in"
            className={`${actionButton} w-7! px-0!`}
            type="button"
            aria-label="Zoom in"
            disabled={!loaded || zoom === previewZoom.length - 1}
            onClick={() => setZoom((current) => Math.min(previewZoom.length - 1, current + 1))}
          >
            +
          </Button>
        </div>
      </footer>
    </div>
  );
}

function summarize(loaded: LoadedPlateFile | null, counts: number[], repetitions: number) {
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
