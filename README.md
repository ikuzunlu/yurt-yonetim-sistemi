# Yurt Yönetim ve Öğrenci Yaşam Sistemi

Yazılım Mühendisliği dersi projesi. React Native (Expo) ile yazılmış, Expo Go üzerinden çalışan mobil uygulama.
Veriler **Supabase** (PostgreSQL + Auth) bulut veritabanında tutulur; tüm telefonlar aynı veriyi görür.

## Çalıştırma

```bash
npm install
npx expo start
```

Windows'ta kayıtlı Expo token'ı ile başlatmak için `baslat.cmd` de kullanılabilir.
Supabase bağlantı bilgileri `.env` dosyasındadır (bkz. `.env.example`).

Telefondaki **Expo Go** uygulamasıyla terminalde çıkan QR kodu okut. Telefon ve bilgisayar aynı Wi-Fi ağında olmalı.
Tarayıcıda denemek için: `npx expo start --web`

## Test hesapları

Kendi kendine kayıt yoktur; öğrenci hesaplarını yurt görevlisi açar (FR-05). Bu hesaplar Supabase veritabanında
hazırdır (`supabase/seed.sql`); şifreler bcrypt ile saklanır.

| Rol | E-posta | Şifre |
|---|---|---|
| Öğrenci | ogrenci@yurt.edu.tr | ogrenci123 |
| Öğrenci | ogrenci2@yurt.edu.tr | ogrenci123 |
| Yurt görevlisi | gorevli@yurt.edu.tr | gorevli123 |
| Teknik personel | teknik@yurt.edu.tr | teknik123 |

### Demo öğrencileri (20 kişi)

Veritabanında ayrıca 20 demo öğrencisi vardır; oda sırasıyla (101, 102, … 301) yerleştirilmiştir.
Toplam 12 oda (3 kat, 32 yatak). Hepsinin şifresi `ogrenci123` (`supabase/seed.sql`).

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

Veriler **Supabase**'de (PostgreSQL) tutulur. Giriş Supabase Auth ile yapılır, şifreler bcrypt ile saklanır (NFR-04).
Her modül kendi `repository` dosyası üzerinden veriye erişir; ekranlar veritabanını doğrudan bilmez (NFR-13).

Güvenlik veritabanının içindeki **satır düzeyi güvenlik (RLS)** politikalarıyla sağlanır (NFR-06, NFR-07):
öğrenci yalnızca kendi izinlerini, kendi odasının arızalarını ve kendi katının duyurularını görür; başkalarının
yalnızca adını görür (telefon/e-posta gizli). Teknik personel yalnızca kendine atanan arızaları günceller.
Bir yatakta tek öğrenci kuralı (FR-07) veritabanı kısıtıyla korunur.

Veritabanını sıfırdan kurmak için Supabase panelinde **SQL Editor**'da sırayla çalıştırın:

1. `supabase/schema.sql`: tablolar, güvenlik politikaları, tetikleyiciler, hesap fonksiyonları
2. `supabase/notifications.sql`: bildirimler (tablo, tetikleyiciler, push gönderimi)
3. `supabase/laundry.sql`: QR ile çamaşırhane ve etüt salonları (tablolar, kurallar, zamanlayıcı, 4 makine + her katta 1 salon)
4. `supabase/seed.sql`: test hesapları, odalar, menü, hoş geldin duyurusu
5. `supabase/menu.sql`: 2 haftalık yemek menüsü (23 Kasım – 6 Aralık 2026)

### QR ile çamaşırhane ve etüt salonu (FR-28..FR-35)

Makinelerin ve her kattaki etüt salonunun üzerinde birer QR kod vardır: `YURT-CAMASIR-1` … `YURT-CAMASIR-4`,
`YURT-ETUT-1` … `YURT-ETUT-3`. Görevli **QR Kodları** ekranında listeden birine dokununca o kod büyük açılır
(okuturken kodlar karışmasın diye). Öğrenci uygulamada **QR Okut** ile kamerayı açar.

- Makinelerin anlık durumu: Boş / Rezerve / Kullanımda (FR-28)
- Bugün ve yarın için 1 saatlik rezervasyon; dolu saat seçilemez (FR-29)
- Makinedeki QR okutulunca kullanım başlar, tekrar okutulunca ya da "Kullanımı bitir" ile biter (FR-30, FR-31)
- Rezervasyona 10 dk kala hatırlatma bildirimi (FR-32)
- Saatinden 15 dk sonra QR ile başlatılmayan rezervasyon otomatik iptal (FR-33); bunu veritabanında her
  dakika çalışan `pg_cron` zamanlayıcısı yapar
- Etüt salonları (her katta bir tane): QR ile giriş-çıkış ve her salonun anlık doluluk yüzdesi (FR-34, FR-35).
  Başka bir salonun QR'ı okutulursa öğrenci öncekinden otomatik çıkar.

Kamera tarayıcıda çalışmadığı için QR ekranında kodu elle yazma seçeneği de vardır.

### Bildirimler (FR-13, FR-20, FR-23)

İzin sonuçlanınca, duyuru yayınlanınca (tüm yurda ya da yalnızca o kattaki öğrencilere) ve arıza durumu
değişince veritabanı tetikleyicisi `notifications` tablosuna kayıt yazar:

- Uygulama açıksa **Supabase Realtime** ile ana ekrandaki zil 🔔 anında güncellenir.
- Aynı anda veritabanı `pg_net` ile **Expo push servisine** istek atar; telefonun bildirim çubuğunda görünür.
  Push bildirimi Expo Go'da iPhone'da çalışır; Android'deki Expo Go'da uzaktan push yoktur (uygulama içi zil çalışır).

Supabase panelinde **Authentication → Sign In / Providers → Allow new users to sign up** kapalı olmalıdır.

```
src/
  app/            Ekranlar (Expo Router; her dosya bir ekran)
  components/     Ortak arayüz bileşenleri
  core/           Supabase bağlantısı, tema, tarih yardımcıları
  modules/
    auth/          Giriş, oturum, roller, öğrenci hesapları (FR-01, FR-02, FR-05)
    rooms/         Oda ve yatak ataması (FR-06..FR-09)
    leave/         İzin talepleri ve onay (FR-11, FR-12, FR-14)
    faults/        Arıza bildirimi ve durum takibi (FR-16, FR-18, FR-19)
    announcements/ Duyurular, kata özel ve acil (FR-22, FR-24, FR-25)
    menu/          Yemek menüsü (FR-26, FR-27)
    notifications/ Bildirimler, zil, push kaydı (FR-13, FR-20, FR-23)
    laundry/       Çamaşırhane: makine durumu, rezervasyon, QR (FR-28..FR-33)
    study/         Etüt salonu: QR giriş-çıkış, doluluk (FR-34, FR-35)
    home/          Role göre ana ekran
```

```
supabase/
  schema.sql         Tablolar, RLS politikaları, tetikleyiciler, SQL fonksiyonları
  notifications.sql  Bildirim tablosu, tetikleyiciler, Expo push gönderimi
  laundry.sql        Çamaşırhane ve etüt salonları: tablolar, QR fonksiyonları, zamanlayıcı
  menu.sql           2 haftalık yemek menüsü
  seed.sql           Demo verisi
```

## Durum

- [x] Adım 1: Proje iskeleti, giriş, rol tabanlı ana ekran, karanlık mod (FR-01, FR-02, NFR-04, NFR-09)
- [x] Adım 2: Must gereksinimleri (oda, izin, arıza, duyuru, menü) + öğrenci hesabı açma (FR-05), acil duyuru (FR-25), menü girişi (FR-26)
- [x] Bulut veritabanı: Supabase (PostgreSQL + Auth + RLS) (NFR-04, NFR-06, NFR-07, NFR-11)
- [x] Adım 3: Bildirimler: uygulama içi zil + realtime + push (FR-13, FR-20, FR-23) — Must listesi tamamlandı
- [x] QR ile çamaşırhane ve etüt salonu (FR-28..FR-35)
- [ ] Adım 4: Kalan Should gereksinimleri (arızaya fotoğraf, belirli günde izinliler listesi)
- [ ] Adım 5: Could gereksinimleri
