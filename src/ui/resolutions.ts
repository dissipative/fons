interface Resolution {
  name: string;
  width: number;
  height: number;
}

export const resolutions: Resolution[] = [
  { name: "Studio Display", width: 5120, height: 2880 },
  { name: "MacBook Pro 16″", width: 3456, height: 2234 },
  { name: "MacBook Pro 14″", width: 3024, height: 1964 },
  { name: "4K UHD", width: 3840, height: 2160 },
  { name: "QHD", width: 2560, height: 1440 },
  { name: "Full HD", width: 1920, height: 1080 },
  { name: "Ultrawide", width: 3440, height: 1440 },
  { name: "Smartphone", width: 1320, height: 2868 },
];

export function findResolution(
  width: number,
  height: number,
): Resolution | undefined {
  return resolutions.find(
    (known) => known.width === width && known.height === height,
  );
}
