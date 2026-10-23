export type FilamentUse = {
  id: string;
  type: string;
  meters: number;
  grams: number;
  color?: string;
};

export type PlateView = {
  id: string;
  index: number;
  seconds: number;
  filaments: FilamentUse[];
  thumbnail: Uint8Array | null;
  swapOnly?: boolean;
};

export type LoadedPlateFile = {
  fileName: string;
  source: "gcode" | "aswap";
  entries: Record<string, Uint8Array>;
  plates: PlateView[];
};
