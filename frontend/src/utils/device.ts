import { Platform, Dimensions } from 'react-native';
import * as Application from 'expo-application';
import * as Localization from 'expo-localization';

export async function getDeviceId(): Promise<string> {
  try {
    if (Platform.OS === 'android') {
      return Application.getAndroidId() || '';
    }
    if (Platform.OS === 'ios') {
      return (await Application.getIosIdForVendorAsync()) || '';
    }
    // Web fallback
    return `web-${navigator.userAgent.slice(0, 50)}`;
  } catch {
    return '';
  }
}

export function getDeviceFingerprint(): string {
  try {
    const { width, height } = Dimensions.get('window');
    const parts = [
      Platform.OS,
      Platform.Version?.toString() || '',
      `${width}x${height}`,
      Localization.getLocales?.()?.[0]?.languageCode || '',
      Localization.getCalendars?.()?.[0]?.timeZone || '',
    ];
    return parts.filter(Boolean).join('|');
  } catch {
    return '';
  }
}
