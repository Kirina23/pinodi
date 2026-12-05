// JS side of the photo reading module (1.2, №9). On the web stand (and in a build without the
// module) this is null and src/scan/scan.ts quietly returns nothing.
import { requireOptionalNativeModule } from 'expo-modules-core';

export interface NativeScan {
  lines: string[];
  dates: { at: number; text: string; line: number }[];
}

export interface SnapdoVisionNative {
  read(path: string, languages: string[]): Promise<NativeScan>;
}

export const SnapdoVision = requireOptionalNativeModule<SnapdoVisionNative>('SnapdoVision');
