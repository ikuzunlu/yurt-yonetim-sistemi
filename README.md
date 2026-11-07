# Yurt Yönetim ve Öğrenci Yaşam Sistemi

Yazılım Mühendisliği dersi projesi. React Native (Expo) ile yazılmış, Expo Go üzerinden çalışan Android uygulaması.

## Çalıştırma

```bash
npm install
npx expo start
```

Telefondaki **Expo Go** uygulamasıyla terminalde çıkan QR kodu okut. Telefon ve bilgisayar aynı Wi-Fi ağında olmalı.
Tarayıcıda denemek için: `npx expo start --web`

## Test hesapları

Uygulama ilk açılışta bu hesapları cihazın yerel deposuna oluşturur (`src/modules/auth/seed.ts`).

| Rol | E-posta | Şifre |
|---|---|---|
| Öğrenci | ogrenci@yurt.edu.tr | ogrenci123 |
| Öğrenci | ogrenci2@yurt.edu.tr | ogrenci123 |
| Yurt görevlisi | gorevli@yurt.edu.tr | gorevli123 |
| Teknik personel | teknik@yurt.edu.tr | teknik123 |

## Mimari

Sunucu yok: tüm veriler cihazda AsyncStorage ile saklanır. Her modül kendi `repository` dosyası üzerinden veriye erişir, böylece ileride bir sunucuya geçmek yalnızca bu katmanı değiştirir (NFR-13).

```
src/
  app/            Ekranlar (Expo Router; her dosya bir ekran)
  components/     Ortak arayüz bileşenleri
  core/           Depolama, şifreleme, tema
  modules/
    auth/         Giriş, oturum, roller (FR-01, FR-02)
    home/         Role göre ana ekran
```

## Durum

- [x] Adım 1: Proje iskeleti, giriş, rol tabanlı ana ekran, karanlık mod (FR-01, FR-02, NFR-04, NFR-09)
- [ ] Adım 2: Must gereksinimleri (oda, izin, arıza, duyuru, menü)
- [ ] Adım 3: Bildirimler
- [ ] Adım 4: Should gereksinimleri (çamaşırhane, QR, fotoğraf, acil duyuru)
- [ ] Adım 5: Could gereksinimleri
