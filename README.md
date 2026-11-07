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

Kendi kendine kayıt yoktur; öğrenci hesaplarını yurt görevlisi açar (FR-05). Uygulama ilk açılışta bu hesapları cihazın yerel deposuna oluşturur (`src/modules/auth/seed.ts`).

| Rol | E-posta | Şifre |
|---|---|---|
| Öğrenci | ogrenci@yurt.edu.tr | ogrenci123 |
| Öğrenci | ogrenci2@yurt.edu.tr | ogrenci123 |
| Yurt görevlisi | gorevli@yurt.edu.tr | gorevli123 |
| Teknik personel | teknik@yurt.edu.tr | teknik123 |

### Demo öğrencileri (20 kişi)

Uygulama açılışında ayrıca 20 öğrenci hesabı oluşturulur ve oda sırasıyla (101, 102, … 301) ilk boş
yataklara yerleştirilir; bunun için 3. kat (301–304) eklenir. Hepsinin şifresi `ogrenci123`
(`src/modules/demoStudents.ts`).

| Ad soyad | E-posta |
|---|---|
| Ali Demir | ali.demir@yurt.edu.tr |
| Emre Kaya | emre.kaya@yurt.edu.tr |
| Burak Şahin | burak.sahin@yurt.edu.tr |
| Can Yıldız | can.yildiz@yurt.edu.tr |
| Mert Çelik | mert.celik@yurt.edu.tr |
| Kerem Aydın | kerem.aydin@yurt.edu.tr |
| Oğuz Arslan | oguz.arslan@yurt.edu.tr |
| Yusuf Doğan | yusuf.dogan@yurt.edu.tr |
| Furkan Kılıç | furkan.kilic@yurt.edu.tr |
| Enes Aslan | enes.aslan@yurt.edu.tr |
| Hakan Çetin | hakan.cetin@yurt.edu.tr |
| Berk Koç | berk.koc@yurt.edu.tr |
| Serkan Kurt | serkan.kurt@yurt.edu.tr |
| Onur Özdemir | onur.ozdemir@yurt.edu.tr |
| Tolga Şimşek | tolga.simsek@yurt.edu.tr |
| Eren Polat | eren.polat@yurt.edu.tr |
| Barış Erdoğan | baris.erdogan@yurt.edu.tr |
| Umut Güneş | umut.gunes@yurt.edu.tr |
| Arda Yalçın | arda.yalcin@yurt.edu.tr |
| Kaan Aksoy | kaan.aksoy@yurt.edu.tr |

## Mimari

Sunucu yok: tüm veriler cihazda AsyncStorage ile saklanır. Her modül kendi `repository` dosyası üzerinden veriye erişir, böylece ileride bir sunucuya geçmek yalnızca bu katmanı değiştirir (NFR-13).

```
src/
  app/            Ekranlar (Expo Router; her dosya bir ekran)
  components/     Ortak arayüz bileşenleri
  core/           Depolama, şifreleme, tema
  modules/
    auth/          Giriş, oturum, roller, öğrenci hesapları (FR-01, FR-02, FR-05)
    rooms/         Oda ve yatak ataması (FR-06..FR-09)
    leave/         İzin talepleri ve onay (FR-11, FR-12, FR-14)
    faults/        Arıza bildirimi ve durum takibi (FR-16, FR-18, FR-19)
    announcements/ Duyurular, kata özel ve acil (FR-22, FR-24, FR-25)
    menu/          Yemek menüsü (FR-26, FR-27)
    home/          Role göre ana ekran
```

## Durum

- [x] Adım 1: Proje iskeleti, giriş, rol tabanlı ana ekran, karanlık mod (FR-01, FR-02, NFR-04, NFR-09)
- [x] Adım 2: Must gereksinimleri (oda, izin, arıza, duyuru, menü) + öğrenci hesabı açma (FR-05), acil duyuru (FR-25), menü girişi (FR-26)
- [ ] Adım 3: Bildirimler
- [ ] Adım 4: Should gereksinimleri (çamaşırhane, QR, fotoğraf, acil duyuru)
- [ ] Adım 5: Could gereksinimleri
