export function formatDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remain = seconds % 60;
  return `${hours}h ${minutes}m ${remain}s`;
}

export function formatAmount(value: number) {
  return String(Number(value.toFixed(2)));
}

export function fileStem(fileName: string) {
  return fileName.replace(/\.gcode\.3mf$/i, "").replace(/\.3mf$/i, "");
}
