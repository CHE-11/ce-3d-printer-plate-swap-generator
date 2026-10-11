export type FilamentUse = {
  id: string;
  type: string;
  meters: number;
  grams: number;
};

export type PlateView = {
  index: number;
  seconds: number;
  filaments: FilamentUse[];
  thumbnail: Uint8Array | null;
};

export type LoadedPlateFile = {
  fileName: string;
  entries: Record<string, Uint8Array>;
  plates: PlateView[];
};
