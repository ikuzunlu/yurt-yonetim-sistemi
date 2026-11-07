import { router, type Href } from 'expo-router';

/** Geri gidilebiliyorsa geri döner; sayfa doğrudan açıldıysa (geçmiş yoksa) verilen ekrana geçer. */
export function goBackOr(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
