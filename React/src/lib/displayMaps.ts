export const filterDisplayMaps = {
  os: {
    windows: 'osWindows',
    macos: 'osMacos',
    linux: 'osLinux',
  },
  ram: {
    '4': '4',
    '8': 'ram8',
    '16': 'ram16',
    '32': 'ram32',
  },
  storage: {
    '256': 'storage256',
    '512': 'storage512',
    '1024': 'storage1tb',
  },
  processor: {
    intel: 'cpuIntel',
    amd: 'cpuAmd',
    apple: 'cpuApple',
  },
  graphics: {
    integrated: 'gpuIntegrated',
    dedicated: 'gpuDedicated',
  },
} as const;

export function getDisplayValue(filterKey: string, value: string, t: (key: string) => string): string {
  const map = filterDisplayMaps[filterKey as keyof typeof filterDisplayMaps];
  if (map && Object.prototype.hasOwnProperty.call(map, value.toLowerCase())) {
    return t(map[value.toLowerCase() as keyof typeof map]);
  }
  return value;
}
