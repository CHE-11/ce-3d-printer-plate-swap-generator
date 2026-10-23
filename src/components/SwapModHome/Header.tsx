import type { Dispatch, RefObject, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatAmount, formatDuration } from "@/lib/format-print";
import type { FilamentUse, LoadedPlateFile } from "@/types/plate-file";

const actionButton = "h-7 rounded-full! bg-[#F8F8F8]! px-3 text-xs font-semibold text-[#0070F8]! hover:bg-[#E8F2FF]!";

const fieldInput = "bg-white! text-[#283840]! focus-visible:border-[#0070F8]! focus-visible:ring-[#0070F8]/50!";

export type PrintTotals = {
  seconds: number;
  discs: number;
  filaments: FilamentUse[];
};

interface HeaderProps {
  fileInputRef: RefObject<HTMLInputElement | null>;
  loaded: LoadedPlateFile | null;
  viewingAswap: boolean;
  repetitions: number;
  setRepetitions: Dispatch<SetStateAction<number>>;
  totals: PrintTotals;
  stem: string;
  setStem: Dispatch<SetStateAction<string>>;
  canGenerate: boolean;
  working: boolean;
  error: string;
  onLoadFile: (file: File) => void;
  onReset: () => void;
  onGenerate: () => void;
  canAddEmptyPlate: boolean;
  onAddEmptyPlate: () => void;
}

export default function Header({
  fileInputRef,
  loaded,
  viewingAswap,
  repetitions,
  setRepetitions,
  totals,
  stem,
  setStem,
  canGenerate,
  working,
  error,
  onLoadFile,
  onReset,
  onGenerate,
  canAddEmptyPlate,
  onAddEmptyPlate,
}: HeaderProps) {
  return (
    <header id="swap-mod-header" className="bg-[#0070F8] text-white">
      <div id="swap-mod-header-inner" className="mx-auto w-full max-w-[1280px] px-4 py-3">
        <h1 id="swap-mod-title" className="text-lg font-semibold tracking-wide">
          CE | 3D Printer Plate Swap Generator
        </h1>
        <div id="swap-mod-toolbar" className="mt-3 flex flex-wrap items-start gap-x-8 gap-y-4">
          <div id="header-actions" className="flex w-40 flex-col gap-1.5">
            <input
              id="upload-file-input"
              ref={fileInputRef}
              className="hidden"
              type="file"
              accept=".gcode.3mf,.aswap.3mf"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onLoadFile(file);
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
            <Button id="rest-all" className={`${actionButton} w-full!`} type="button" disabled={!loaded} onClick={onReset}>
              Clear
            </Button>
            <Button
              id="add-empty-plate"
              className={`${actionButton} w-full!`}
              type="button"
              disabled={!canAddEmptyPlate}
              onClick={onAddEmptyPlate}
            >
              Add empty plate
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
              onClick={onGenerate}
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
  );
}
