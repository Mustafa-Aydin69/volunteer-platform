# İmece React arayüzü: tasarım

Tarih: 3 Aralık 2026. Teslim: 8 Aralık 2026 23:00.

## Amaç

Hazır olan REST API'nin üzerine ziyaretçi, gönüllü, kuruluş ve admin akışlarını kapsayan React
arayüzünü kurmak. Ders ölçütlerinde ön uç (React + Thymeleaf) 20 puan; sözlü sınavda her satırın
açıklanabilmesi gerekiyor.

## Hedefler

- `DESIGN.md` bölüm 5'teki bütün ekranlar çalışır.
- Görsel dil V3 prototipinden gelir: https://claude.ai/artifact/UoQJ276qfcm9WPGerNSoPH
- Her hata ve boş durum kullanıcıya Türkçe bir mesajla gösterilir.
- Telefon genişliğinde kullanılabilir.

## Hedef olmayanlar

- Yeni backend özelliği, profil düzenleme, şifre sıfırlama, PDF.
- Fotoğraf, harita, mesajlaşma (`DESIGN.md` kapsam dışı).
- Otomatik arayüz testi altyapısı (kararım: süre yok; doğrulama tarayıcıda elle yapılır).

## Kısıtlar

- React, JavaScript (ES6+). Sunucu tarafı sayfa (belge) zaten Thymeleaf ile hazır.
- Backend adresi derleme zamanında `VITE_API_URL` ile verilir; varsayılan `http://localhost:8080`.
  Geliştirme sunucusu `http://localhost:5173` (backend CORS ayarı bu adrese açık).
- Depoya gizli bilgi girmez. Küçük commit'ler, her commit'te tek dosya.

## Yaklaşımlar

| | Ne | Artı | Eksi |
|---|---|---|---|
| A | Vite, React, React Router, Motion, düz CSS | V3 stilleri neredeyse aynen taşınır; öğrenilecek kavram az | Bileşenler elle yazılır |
| B | A + Tailwind | Düzen kurmak hızlı | V3 stillerini yeniden çevirmek gerekir |
| C | MUI | Tablo ve form hazır | V3 görünümünü ezmek zor; elendi |

**Seçilen: A** (3 Aralık 2026). V3 zaten düz CSS ile yazılı. Bu karar `DESIGN.md` bölüm 8'deki
"arayüz kütüphanesi" maddesini kapatır.

## Görsel dil

V3'teki CSS değişkenleri tek dosyada (`styles/tokens.css`) tutulur: zemin `#F1F4EC`, yazı `#17241C`,
ana renk `#2F7D4F`, lime `#D7E879`, şeftali `#E9B991`. Başlıklar Bricolage Grotesque, gövde Geist,
kodlar Geist Mono, ikonlar Material Symbols Rounded (Google Fonts). Paneller kenar çubuğu yerine
üst menü kullanır. `docs/design/` altındaki eski taslaklar yalnızca ekran içeriği için bakılır.

## Mimari

```
frontend/src/
  api/         client.js (fetch, token, hata gövdesi) ve alan başına bir dosya
  auth/        AuthContext, ProtectedRoute
  components/  ortak parçalar (Button, StatusBadge, Dialog, EmptyState, Field)
  hooks/       useAsync (yükleniyor / hata / veri)
  layouts/     PublicLayout, PanelLayout
  pages/       public/, volunteer/, org/, admin/
  data/        cities.js (backend TurkishCities listesiyle aynı yazım)
  styles/      tokens.css, base.css ve bileşen stilleri
```

- Sayfalar `fetch` çağırmaz; `api/` modüllerini kullanır (arayüz ile veri erişimi ayrı).
- Oturum: token `localStorage`'da; açılışta `GET /api/auth/me` ile doğrulanır. Herhangi bir istek
  401 dönerse oturum silinir ve giriş sayfasına gidilir. `httpOnly` çerez daha güvenli olurdu, ancak
  backend `Authorization: Bearer` bekliyor.
- Rol koruması arayüzde yalnızca yönlendirme içindir; asıl kontrol backend'dedir.
- Sunucu verisi için ek kütüphane yok; `useAsync` yeterli.

## Ekranlar

| Alan | Yol | İçerik |
|---|---|---|
| Herkese açık | `/` | Tanıtım, üç istatistik, yaklaşan 6 proje |
| | `/projects` | Arama, kategori ve şehir filtresi |
| | `/projects/:id` | Detay; başvuru düğmesi duruma göre değişir |
| | `/login`, `/register` | Rol seçimi; girişten sonra role göre panel |
| Gönüllü | `/volunteer` | Özet |
| | `/volunteer/projects`, `/volunteer/projects/:id` | Aynı proje bileşenleri, panel düzeninde |
| | `/volunteer/applications` | Başvurularım, geri çekme |
| | `/volunteer/hours` | Saat ekleme, bekleyeni düzenleme ve silme |
| | `/volunteer/certificates` | Belgelerim, belge sayfasına bağlantı |
| Kuruluş | `/org` | Özet; onay bekleyen ya da reddedilen hesapta üst bant |
| | `/org/projects`, `/org/projects/new`, `/org/projects/:id/edit` | Liste, form, yayınla, iptal, sil |
| | `/org/applications` | Durum sekmeleri, onay ve nedenli red |
| | `/org/hours` | Saat onayı ve reddi |
| | `/org/certificates` | Projeye göre katılımcılar, belge oluşturma |
| Admin | `/admin` | Özet |
| | `/admin/organizations` | Onay ve nedenli red |
| | `/admin/categories` | Ekle, düzenle, sil |
| | `/admin/users` | Rol filtresi, aktif / pasif |

## Davranış kuralları

- Hata mesajı backend'in `{ "message": "..." }` gövdesinden gösterilir; sunucuya ulaşılamazsa genel
  bir bağlantı mesajı çıkar.
- İstek sürerken ilgili düğme kilitlenir (çift gönderim olmaz).
- İptal, silme, red ve pasife alma işlemleri onay penceresi ister.
- Kurala uymayan işlemler (ör. başlamış projede geri çekme) düğme olarak sunulmaz; backend yine de
  reddederse mesajı gösterilir.

## Sıra ve süre

1. İskelet, stil değişkenleri, API istemcisi, oturum (3 Aralık)
2. Herkese açık sayfalar (3–4 Aralık)
3. Gönüllü, kuruluş, admin panelleri (4 Aralık)
4. Vakit kalırsa: Motion geçişleri, ana sayfadaki canlı nokta alanı, karanlık tema

4. madde AWS yayınını (4–6 Aralık) geciktirecekse yapılmaz.

## Uygulayana bırakılanlar

Bileşen sınır ayrıntıları, tablo ve kartların mobil davranışı, V3'te çizilmemiş ekranların
yerleşimi (aynı kalıplar kullanılır).
