import { describe, it, expect } from 'vitest';
import { formatCPUName, formatGPUName, formatOSName, formatStorageName } from '../utils/formatters';

describe('formatters', () => {
  describe('formatCPUName', () => {
    it('formats normal Intel CPU names correctly', () => {
      expect(formatCPUName('i7-12700h')).toBe('Intel Core i7-12700H');
      expect(formatCPUName('iu9-285h')).toBe('Intel Core Ultra 9 285H');
      expect(formatCPUName('iu7-255hx')).toBe('Intel Core Ultra 7 255HX');
    });

    it('does not duplicate Intel Core when already present', () => {
      expect(formatCPUName('intel core i7-13620h')).toBe('Intel Core i7 13620H');
    });

    it('formats complex multi-CPU configurations correctly', () => {
      expect(formatCPUName('intel-core-ultra-7-255hx-iu9-290hx-plus')).toBe(
        'Intel Core Ultra 7 255HX Intel Core Ultra 9 290HX Plus'
      );
      expect(formatCPUName('iu7-255hx iu9-290hx plus')).toBe(
        'Intel Core Ultra 7 255HX Intel Core Ultra 9 290HX Plus'
      );
    });

    it('capitalizes AMD Ryzen models correctly', () => {
      expect(formatCPUName('r7-5800h')).toBe('AMD Ryzen 7 5800H');
    });

    it('capitalizes Apple M models correctly', () => {
      expect(formatCPUName('apple-m2-pro')).toBe('Apple M2 Pro');
    });
  });

  describe('formatGPUName', () => {
    it('formats NVIDIA GPUs correctly', () => {
      expect(formatGPUName('rtx-4060')).toBe('NVIDIA Geforce RTX 4060');
      expect(formatGPUName('gtx-1650')).toBe('NVIDIA Geforce GTX 1650');
    });
  });

  describe('formatOSName', () => {
    it('formats OS names correctly', () => {
      expect(formatOSName('windows-11-pro')).toBe('Windows 11 Pro');
      expect(formatOSName('macos')).toBe('macOS');
    });
  });

  describe('formatStorageName', () => {
    it('formats storage strings correctly', () => {
      expect(formatStorageName('512gb-ssd')).toBe('512 GB SSD');
    });
  });
});
