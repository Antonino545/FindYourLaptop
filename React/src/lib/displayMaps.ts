export const filterDisplayMaps = {
  os: {
    windows: 'Windows',
    'mac-os': 'Macos',
    'chome-os': 'Chomeos',
  },
  ram: {
    '4': '4 GB',
    '8': '8 GB',
    '16': '16 GB',
    '32': '32 GB',
  },
  storage: {
    '256gb': '256 gb',
    '512gb': '512 gb',
    '1tb': '1 tb',
  },
  processor: {
    intel: 'Intel',
    amd: 'AMD', apple: 'Apple Silicon',
  },
  graphics: {
    integrated: 'gpuIntegrated',
    dedicated: 'gpuDedicated',
  },
  gpuType: {
    dedicated: 'gpuTypeDedicated',
    integrated: 'gpuTypeIntegrated',
  },
  screenSize: {
    compact: 'screenSizeCompact',
    medium: 'screenSizeMedium',
    large: 'screenSizeLarge',
    huge: 'screenSizeHuge',
  },
  feature: {
    touchscreen: 'featureTouchscreen',
    convertible: 'featureConvertible',
    lightweight: 'featureLightweight',
  },
} as const;

export function getDisplayValue(filterKey: string, value: string, t: (key: string) => string): string {
  const map = filterDisplayMaps[filterKey as keyof typeof filterDisplayMaps];
  if (map && Object.prototype.hasOwnProperty.call(map, value.toLowerCase())) {
    return t(map[value.toLowerCase() as keyof typeof map]);
  }
  return value;
}
