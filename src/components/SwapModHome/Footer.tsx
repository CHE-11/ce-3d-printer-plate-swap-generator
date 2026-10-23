import { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { LoadedPlateFile } from "@/types/plate-file";
import { previewZoom } from "./preview-zoom";


const actionButton = "h-7 rounded-full! bg-[#F8F8F8]! px-3 text-xs font-semibold text-[#0070F8]! hover:bg-[#E8F2FF]!";  

interface FooterProps {
  loaded: LoadedPlateFile | null;
  zoom: number;
  setZoom: Dispatch<SetStateAction<number>>;
  previewSize: {
    percent: number;
  };
}

export default function Footer({ loaded, zoom, setZoom, previewSize }: FooterProps) {
  return (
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
  );
}