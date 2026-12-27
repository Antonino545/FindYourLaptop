export const filterDisplayMaps = {
  os: {
    windows: 'Windows',
    'mac-os': 'macOS',
    'chrome-os': 'ChromeOS',
  },
  ram: {
    '4': '4 GB',
    '8': '8 GB',
    '16': '16 GB',
    '32': '32 GB',
    '64': '64 GB',
  },
  storage: {
    '256gb': '256 gb',
    '512gb': '512 gb',
    '1tb': '1 tb',
    '2tb': '2 tb',
  },
  processor: {
    intel: 'Intel',
    amd: 'AMD',
    apple: 'Apple Silicon',
    i3: 'Intel Core i3',
    i5: 'Intel Core i5',
    i7: 'Intel Core i7',
    i9: 'Intel Core i9',
    ryzen3: 'AMD Ryzen 3',
    ryzen5: 'AMD Ryzen 5',
    ryzen7: 'AMD Ryzen 7',
    ryzen9: 'AMD Ryzen 9',
  },
  graphics: {
    integrated: 'gpuTypeIntegrated',
    dedicated: 'gpuTypeDedicated',
    nvidia: 'NVIDIA',
    amd: 'AMD',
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
