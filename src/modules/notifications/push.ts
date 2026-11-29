import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Telefona gelen push bildirimleri (FR-13, FR-23). Bildirimleri veritabanı Expo'nun push servisi
 * üzerinden gönderir; burada yalnızca izin istenir ve cihazın token'ı alınır.
 */

// Uygulama açıkken gelen bildirim de üstte banner olarak görünsün.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

let currentToken: string | null = null;

/** Bu cihazın kayıtlı push token'ı (çıkışta silmek için). */
export function getCurrentPushToken(): string | null {
  return currentToken;
}

/**
 * Bildirim izni ister ve Expo push token'ını döndürür. Tarayıcıda, emülatörde, izin verilmezse
 * ya da Expo Go bu cihazda push desteklemiyorsa null döner; uygulama içi bildirimler yine çalışır.
 */
export async function registerForPush(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  // Expo Go'da Android'e uzaktan push gönderilemiyor (SDK 53'ten beri); denemek yalnızca
  // ekranda uyarı çıkarır. Orada uygulama içi zil yeterli.
  if (Platform.OS === 'android' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Yurt bildirimleri',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;

    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    currentToken = data;
    return data;
  } catch {
    // Push kaydı yapılamazsa uygulama içi bildirimler (zil) yine çalışır.
    return null;
  }
}
