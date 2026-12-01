# Arayüz tasarımı

React frontend'inden önce hazırlanan ekran taslakları. Görsel referanstır; React kodu bu
dosyalardan üretilmez, aynı renk, düzen ve durum kurallarıyla elle yazılır.

## Nasıl görüntülenir

Dosyalar Claude tasarım tuvali formatındadır (`.dc.html`). En doğru görünüm tuvalin kendisidir:
https://claude.ai/artifact/R5JzxrGiDU1aN4cyq8X4w6 (yalnızca sahibine açık; paylaşmak için tuvalin
Share menüsü kullanılır).

Bir `.dc.html` dosyası tarayıcıda doğrudan açılırsa stiller görünür ama örnek veriyle dolan
`{{...}}` alanları boş kalır.

## Ekranlar

| Dosya | Ekran |
|---|---|
| `Main.dc.html` | Ana sayfa: tanıtım, üç istatistik, yaklaşan altı proje |
| `Projects.dc.html` | Proje listesi: arama, kategori ve şehir filtresi, boş sonuç durumu |
| `ProjectDetail.dc.html` | Proje detayı: başvuru formu ve düğmenin dört durumu |
| `Auth.dc.html` | Giriş ve kayıt (rol seçimi, hata gösterimi) |
| `VolunteerDashboard.dc.html` | Gönüllü özeti ve başvurularım |
| `VolunteerHours.dc.html` | Saat ekleme formu ve kayıt listesi |
| `OrgApplications.dc.html` | Kuruluş başvuruları: durum sekmeleri, onay/red, ret nedeni penceresi |
| `OrgParticipants.dc.html` | Katılımcılar, saat toplamları ve belge oluşturma |
| `AdminUsers.dc.html` | Kullanıcı listesi, rol filtresi, aktif/pasif yapma |
| `canvas.json` | Tuvaldeki yerleşim ve notlar |

## Ortak görsel dil

- Ana renk `#2f7d4f` (belge sayfası ve e-postalarla aynı), koyu ton `#245f3c`, açık ton `#e3f0e7`.
- Zemin `#f4f7f4`, yazı `#17241c`, ikincil yazı `#56645b`, çizgi `#dbe5de`.
- Panel menüsü koyu yeşil (`#17241c`), seçili öğe ana renk.
- Durum rozetleri: Beklemede `#fff4d6`/`#7a5300`, Onaylandı `#e3f3e8`/`#1f6b3d`,
  Reddedildi `#fde7e4`/`#a3321f`, Geri çekildi `#eceeed`/`#3f4a44`.
- Yazı tipi: sistem yazı tipi (`system-ui`).

Çizilmeyen ekranlar (kuruluş özeti, proje formu, saat onayları, belgelerim, admin özeti,
kuruluş onayları, kategoriler) aynı kart, tablo ve rozet kalıplarını kullanır.
