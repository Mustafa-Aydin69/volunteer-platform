# Manuel Test Listesi

Bu dosya, MySQL ve IntelliJ olmayan bir bilgisayarda yazılıp yalnızca derlemesi
doğrulanan değişikliklerin, ana bilgisayarda sırayla yapılacak testlerini tutar.

Kurallar:
- Fazları **yukarıdan aşağı** sırayla test et. Bir test başarısız olursa orada dur,
  sonraki fazlara geçme; hatanın hangi commit'ten geldiği böylece belli olur.
- Geçen testin kutusunu `[x]` yap. Bir fazın tüm testleri geçince durumunu ✅ yap.
- Tüm fazlar geçince `feat/auth` branch'i `main`'e alınır.

---

## 0. İlk kurulum (ana bilgisayarda bir kez)

1. IntelliJ'de `D:\imece` (veya projenin olduğu klasör) açıkken sağ alttaki branch adına
   (`main` yazan yer) tıkla → **Fetch** simgesine (aşağı ok) bas → listede
   **Remote Branches > origin/feat/auth** üzerine gel → **Checkout**.
   - Doğrulama: sağ altta artık `feat/auth` yazmalı.
2. Sol Project panelinde `backend/pom.xml` dosyasına çift tıkla → editörün sağ üstünde
   beliren Maven simgesine (**Load Maven Changes**) tıkla. Simge yoksa sağ kenardaki
   **Maven** sekmesi → iki dairesel ok (**Reload All Maven Projects**).
   - Doğrulama: editörde kırmızı altı çizili `import` satırı kalmamalı.
3. Sağ üstteki listeden **Edit Configurations...** → `ImeceApplication-local` →
   **Environment variables** alanında şu dördünün olduğunu kontrol et:
   `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
   - Doğrulama: alanda dört `AD=değer` çifti, aralarında `;` var.
4. MySQL80 servisinin çalıştığını kontrol et (MySQL Workbench bağlanabiliyorsa çalışıyor).

---

## 4b – Faz 1: Türkçe hata mesajları

- Commit: `5cfd6f0 chore(api): translate error messages to Turkish`
- Durum: ✅ Geçti

### Testler
1. Yeşil ▶ ile `ImeceApplication-local`'ı çalıştır.
   - Beklenen: Run panelinde `Started ImeceApplication` satırı, kırmızı hata yok.
2. Tarayıcıda `http://localhost:8080/api/admin/dashboard` adresini aç.
   - Beklenen: `{"message":"Giriş yapmanız gerekiyor"}`
   - Türkçe karakterler düzgün olmalı (`GiriÅŸ` gibi bozuk görünmemeli).

### Sonuç
- [x] Test 1
- [x] Test 2

---

## 4b – Faz 2: Kayıt (register)

- Commit'ler (eskiden yeniye):
  - `d370119 feat(auth): add organization repository`
  - `dfee1c8 feat(auth): add user response DTO`
  - `81e3bd0 feat(auth): add auth response DTO`
  - `d50f43f feat(auth): add register request DTO with validation`
  - `3d5743a feat(auth): add registration logic to auth service`
  - `b905781 feat(auth): add register endpoint`
- Durum: ✅ Geçti

### Hazırlık
1. Uygulama çalışıyor olsun (Faz 1, Test 1).
2. Başlat menüsünden **Windows PowerShell** aç ve aşağıdaki yardımcı fonksiyonu
   olduğu gibi yapıştırıp Enter'a bas. Hata yanıtlarında durum kodunu ve mesajı
   gösterir; Türkçe karakterleri UTF-8 olarak gönderir.
   ```powershell
   function Send-Register($body) {
       $json = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json))
       try {
           $r = Invoke-RestMethod -Uri http://localhost:8080/api/auth/register -Method Post `
               -ContentType 'application/json; charset=utf-8' -Body $json
           "STATUS 201"; $r | ConvertTo-Json -Depth 5
       } catch {
           "STATUS " + [int]$_.Exception.Response.StatusCode; $_.ErrorDetails.Message
       }
   }
   ```
   - Beklenen: hiçbir çıktı yok (fonksiyon tanımlandı).

Not: Testler veritabanına kayıt ekler. Testleri ikinci kez çalıştırırsan 1. ve 2. test
409 döner; o zaman e-postaları değiştir (örn. `elif2@test.com`).

### Testler
1. **Gönüllü kaydı**
   ```powershell
   Send-Register @{ fullName='Elif Yılmaz'; email='elif@test.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 201`, `token` dolu, `user.role` = `VOLUNTEER`,
     `user.organizationStatus` = `null`, `İstanbul` düzgün.
2. **STK kaydı**
   ```powershell
   Send-Register @{ fullName='Ahmet Kaya'; email='yesiladim@test.com'; password='sifre1234'; city='İstanbul'; role='ORGANIZATION'; organizationName='Yeşil Adım Derneği'; organizationDescription='Çevre gönüllüleri' }
   ```
   - Beklenen: `STATUS 201`, `user.organizationStatus` = `PENDING`.
3. **Aynı e-posta (büyük harfle)**
   ```powershell
   Send-Register @{ fullName='Elif Y'; email='ELIF@Test.com'; password='sifre1234'; city='İzmir'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu e-posta zaten kayıtlı"}`
     (e-posta küçük harfe çevrildiği için aynı hesap sayılır).
   - Not: Baş ya da sonda boşluk olan e-posta (`' elif@test.com '`) servise ulaşmadan
     `400 email: E-posta geçerli değil` ile reddedilir; format doğrulaması boşluk
     temizlemeden önce çalışır.
   - Not: Windows PowerShell 5.1 hata gövdesini bazen boş gösterir. Durum kodu doğruysa
     test geçmiş sayılır.
4. **Admin olarak kayıt denemesi**
   ```powershell
   Send-Register @{ fullName='Kötü Niyet'; email='hacker@test.com'; password='sifre1234'; city='Ankara'; role='ADMIN' }
   ```
   - Beklenen: `STATUS 400`, `{"message":"Yönetici hesabı kayıtla oluşturulamaz"}`
5. **Kısa şifre (7 karakter)**
   ```powershell
   Send-Register @{ fullName='Ali Veli'; email='ali@test.com'; password='1234567'; city='Ankara'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 400`, `{"message":"password: Şifre 8 ile 72 karakter arasında olmalı"}`
6. **Kuruluş adı olmadan STK kaydı**
   ```powershell
   Send-Register @{ fullName='Ayşe Demir'; email='ayse@test.com'; password='sifre1234'; city='Bursa'; role='ORGANIZATION' }
   ```
   - Beklenen: `STATUS 400`, `{"message":"Kuruluş adı zorunludur"}`
7. **Veritabanı kontrolü** (MySQL Workbench'te çalıştır)
   ```sql
   SELECT id, email, role, LEFT(password_hash, 7) AS hash_start FROM imece.users;
   SELECT o.id, o.name, o.status, u.email FROM imece.organizations o JOIN imece.users u ON u.id = o.user_id;
   ```
   - Beklenen: `elif@test.com` ve `yesiladim@test.com` satırları var, `hash_start` = `$2a$10$`;
     `ali@test.com`, `ayse@test.com`, `hacker@test.com` **yok**.
     İkinci sorguda `Yeşil Adım Derneği` satırı, `status` = `PENDING`.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 4b – Faz 3: Giriş (login)

- Commit'ler (eskiden yeniye):
  - `319d897 feat(auth): add login request DTO`
  - `b77ea21 feat(auth): add login logic to auth service`
  - `e71ae28 feat(auth): add login endpoint`
- Durum: ✅ Geçti
- Ön koşul: Faz 2 testleri yapılmış olmalı (`elif@test.com` ve `yesiladim@test.com` hesapları var).

### Hazırlık
Aynı PowerShell penceresinde şu iki fonksiyonu yapıştırıp Enter'a bas.
`Send-Login` başarılı girişte token'ı `$global:token` değişkenine saklar;
`Send-Get` o token ile korumalı bir adrese istek atar.
```powershell
function Send-Login($body) {
    $json = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json))
    try {
        $r = Invoke-RestMethod -Uri http://localhost:8080/api/auth/login -Method Post `
            -ContentType 'application/json; charset=utf-8' -Body $json
        $global:token = $r.token
        "STATUS 200"; $r | ConvertTo-Json -Depth 5
    } catch {
        "STATUS " + [int]$_.Exception.Response.StatusCode; $_.ErrorDetails.Message
    }
}
function Send-Get($url) {
    try {
        $r = Invoke-RestMethod -Uri $url -Headers @{ Authorization = "Bearer $global:token" }
        "STATUS 200"; $r | ConvertTo-Json -Depth 5
    } catch {
        "STATUS " + [int]$_.Exception.Response.StatusCode; $_.ErrorDetails.Message
    }
}
```
- Beklenen: hiçbir çıktı yok.

### Testler
1. **Admin girişi** (`ADMIN_EMAIL` ve `ADMIN_PASSWORD` olarak IntelliJ'e ne yazdıysan onları kullan)
   ```powershell
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   ```
   - Beklenen: `STATUS 200`, `token` dolu, `user.role` = `ADMIN`.
2. **Admin token'ı admin adresinde**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/dashboard'
   ```
   - Beklenen: `STATUS 200` ve sayaçları içeren bir JSON (`volunteerCount`, `organizationCount`,
     `pendingOrganizations` ...). 401 veya 403 görürsen test başarısız.
     (Bu adres Faz 13'te eklendi; ondan önce 404 dönerdi.)
3. **Gönüllü girişi, e-posta büyük harfle**
   ```powershell
   Send-Login @{ email='ELIF@TEST.COM'; password='sifre1234' }
   ```
   - Beklenen: `STATUS 200`, `user.email` = `elif@test.com`, `user.role` = `VOLUNTEER`.
4. **Gönüllü token'ı admin adresinde**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/dashboard'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
5. **Yanlış şifre**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='yanlis1234' }
   ```
   - Beklenen: `STATUS 401`, `{"message":"E-posta veya şifre hatalı"}`
6. **Kayıtlı olmayan e-posta**
   ```powershell
   Send-Login @{ email='yok@test.com'; password='sifre1234' }
   ```
   - Beklenen: 5. testle **birebir aynı** yanıt: `STATUS 401`, `{"message":"E-posta veya şifre hatalı"}`
7. **Onay bekleyen STK girişi**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   ```
   - Beklenen: `STATUS 200`, `user.role` = `ORGANIZATION`, `user.organizationStatus` = `PENDING`.
8. **Boş şifre**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='' }
   ```
   - Beklenen: `STATUS 400`, `{"message":"password: Şifre boş olamaz"}`
9. **Pasif hesap**
   - MySQL Workbench'te: `UPDATE imece.users SET enabled = 0 WHERE email = 'elif@test.com';`
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   ```
   - Beklenen: `STATUS 403`, `{"message":"Hesabınız pasif durumda"}`
     (PowerShell 5.1 mesajı boş gösterebilir; durum kodu 403 ise geçmiş sayılır.)
   - Bitince geri al: `UPDATE imece.users SET enabled = 1 WHERE email = 'elif@test.com';`
     (Workbench "safe update" uyarısı verirse: Edit > Preferences > SQL Editor >
     en alttaki **Safe Updates** kutusunu kaldır → OK → Query > Reconnect to Server.)

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9

---

## 4b – Faz 4: Giriş yapan kullanıcı (/me)

- Commit'ler (eskiden yeniye):
  - `27f07de refactor(auth): extract user response builder`
  - `add2c3a feat(auth): add current user lookup to auth service`
  - `862b1d6 feat(auth): add current user endpoint`
- Durum: ✅ Geçti
- Ön koşul: Faz 3'teki `Send-Login` ve `Send-Get` fonksiyonları aynı PowerShell
  penceresinde tanımlı olmalı. Pencereyi kapattıysan Faz 3 "Hazırlık"ı tekrar yapıştır.

Not: `27f07de` yalnızca kodu yeniden düzenler, davranışı değiştirmez. Faz 3 testleri
bu commit'ten sonra da aynı sonucu vermeli.

### Testler
1. **Gönüllü token'ıyla /me**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen (ikinci komut): `STATUS 200`, `email` = `elif@test.com`,
     `role` = `VOLUNTEER`, `organizationStatus` = `null`. Yanıtta `token` **yok**.
2. **STK token'ıyla /me**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen: `STATUS 200`, `role` = `ORGANIZATION`, `organizationStatus` = `PENDING`.
3. **Token olmadan**
   ```powershell
   $global:token = ''
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen: `STATUS 401`, `{"message":"Giriş yapmanız gerekiyor"}`
4. **Bozuk token**
   ```powershell
   $global:token = 'abc'
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen: `STATUS 401`, `{"message":"Giriş yapmanız gerekiyor"}`
5. **Pasife alınan kullanıcı anında kesilir**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen: önce `STATUS 200`.
   - Şimdi MySQL Workbench'te: `UPDATE imece.users SET enabled = 0 WHERE email = 'elif@test.com';`
   - **Yeniden giriş yapmadan**, aynı token'la tekrar:
     ```powershell
     Send-Get 'http://localhost:8080/api/auth/me'
     ```
   - Beklenen: `STATUS 401`. Token'ın süresi dolmamış olsa bile erişim kesildi;
     çünkü filtre her istekte kullanıcıyı veritabanından yeniden okuyor.
   - Geri al: `UPDATE imece.users SET enabled = 1 WHERE email = 'elif@test.com';`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5

---

## 4b – Faz 5: Swagger UI

- Commit'ler (eskiden yeniye):
  - `8a1051c build(api): add springdoc-openapi dependency`
  - `bfad16e feat(api): configure OpenAPI info and JWT authorization`
  - `7424bfd feat(security): allow anonymous access to Swagger UI`
  - `783b519 feat(api): make Swagger UI switchable by environment variable`
- Durum: ✅ Geçti
- Ön koşul: `pom.xml` değişti. "0. İlk kurulum" 2. adımdaki **Load Maven Changes**'i
  bu commit'ten sonra tekrar yap (springdoc indirilecek).

Swagger çalışınca Faz 2–4 testlerini PowerShell yerine buradan da yapabilirsin:
endpoint'i aç → **Try it out** → gövdeyi doldur → **Execute**.

### Testler
1. **Sayfa açılıyor mu?** Uygulamayı çalıştır, tarayıcıda
   `http://localhost:8080/swagger-ui.html` adresini aç.
   - Beklenen: başlıkta **İmece API**, altında `auth-controller` grubu ve içinde
     `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
     Sağ üstte yeşil **Authorize** butonu.
2. **Token olmadan /me**: `GET /api/auth/me` → **Try it out** → **Execute**.
   - Beklenen: Responses bölümünde `Code 401`, gövde `{"message":"Giriş yapmanız gerekiyor"}`.
3. **Login ile token al**: `POST /api/auth/login` → **Try it out** → gövdeyi şöyle yap:
   `{ "email": "elif@test.com", "password": "sifre1234" }` → **Execute**.
   - Beklenen: `Code 200`, yanıtta `token`. `token` değerini tırnaklar olmadan kopyala.
4. **Authorize**: sağ üstteki **Authorize** → **Value** kutusuna token'ı yapıştır
   (başına `Bearer` yazma, Swagger kendisi ekler) → **Authorize** → **Close**.
   - Beklenen: endpoint'lerin yanındaki kilit simgeleri kapalı hale gelir.
5. **Token ile /me**: `GET /api/auth/me` → **Execute**.
   - Beklenen: `Code 200`, `email` = `elif@test.com`.
6. **Kapatma ayarı**: IntelliJ'de **Edit Configurations...** → `ImeceApplication-local` →
   Environment variables sonuna `;SWAGGER_ENABLED=false` ekle → **Apply** → **OK** →
   uygulamayı yeniden başlat → `http://localhost:8080/swagger-ui.html` adresini yenile.
   - Beklenen: sayfa açılmaz (404). Sonra `;SWAGGER_ENABLED=false` kısmını sil,
     **Apply** → **OK**, uygulamayı yeniden başlat; sayfa tekrar açılmalı.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 6.1: Kategori listesi (herkese açık)

- Commit'ler (eskiden yeniye):
  - `0c4eff9 feat(category): add sorted category query`
  - `9a88cb1 feat(category): add category response dto`
  - `7188dfc feat(category): add category listing service`
  - `d5d0434 feat(category): add public category list endpoint`
- Durum: ✅ Geçti
- Ön koşul: Faz 3'teki `Send-Get` fonksiyonu aynı PowerShell penceresinde tanımlı olmalı.

### Testler
1. **Token olmadan liste**
   ```powershell
   $global:token = ''
   Send-Get 'http://localhost:8080/api/categories'
   ```
   - Beklenen: `STATUS 200` ve 8 kategori, her birinde `id` ve `name`.
     Sıra: Afet, Çevre, Eğitim, Hayvanlar, Kültür-Sanat, Sağlık, Sosyal Yardım,
     Yaşlı ve Engelli Desteği. ("Çevre" "Eğitim"den önce gelmeli; sonda çıkarsa
     MySQL sütun sıralaması farklı demektir, bana haber ver.)
2. **Bozuk token ile liste**
   ```powershell
   $global:token = 'abc'
   Send-Get 'http://localhost:8080/api/categories'
   ```
   - Beklenen: yine `STATUS 200` ve aynı liste. Herkese açık adreste geçersiz token
     isteği engellemez; kullanıcı sadece "giriş yapmamış" sayılır.
3. **Swagger'da görünüyor mu?** `http://localhost:8080/swagger-ui.html` sayfasını yenile.
   - Beklenen: `category-controller` grubu ve içinde `GET /api/categories`.
     **Try it out** → **Execute** → `Code 200` ve aynı 8 kategori.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3

---

## 6.2: Yönetici kategori ekler

- Commit'ler (eskiden yeniye):
  - `de2bf15 feat(category): add category request dto`
  - `535a2a2 feat(category): add duplicate name check`
  - `d2e8bc6 feat(category): add category creation to service`
  - `99be00f feat(category): add admin category creation endpoint`
- Durum: ✅ Geçti
- Ön koşul: Faz 3'teki `Send-Login` aynı PowerShell penceresinde tanımlı olmalı.

### Hazırlık
Aynı pencereye şu fonksiyonu yapıştırıp Enter'a bas. `$global:token` ile POST, PUT ve
DELETE isteği atar; 6.3 ve 6.4'te de kullanılacak.
```powershell
function Send-Json($method, $url, $body) {
    $params = @{ Uri = $url; Method = $method; UseBasicParsing = $true
                 Headers = @{ Authorization = "Bearer $global:token" } }
    if ($body) {
        $params.ContentType = 'application/json; charset=utf-8'
        $params.Body = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json))
    }
    try {
        $r = Invoke-WebRequest @params
        "STATUS " + $r.StatusCode; $r.Content
    } catch {
        "STATUS " + [int]$_.Exception.Response.StatusCode; $_.ErrorDetails.Message
    }
}
```
- Beklenen: hiçbir çıktı yok.

Admin olarak giriş yap. E-posta ve şifre, IntelliJ'de `ADMIN_EMAIL` ve `ADMIN_PASSWORD`
ortam değişkenlerine yazdığın değerler:
```powershell
Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
```
- Beklenen: `STATUS 200`, `user.role` = `ADMIN`.

### Testler
1. **Başarılı ekleme**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/admin/categories' @{ name='  Spor  ' }
   ```
   - Beklenen: `STATUS 201`, `{"id":9,"name":"Spor"}` (baştaki ve sondaki boşluklar silinmiş).
2. **Aynı ad (farklı harf büyüklüğü)**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/admin/categories' @{ name='çevre' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kategori zaten mevcut"}`
3. **Boş ad**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/admin/categories' @{ name='   ' }
   ```
   - Beklenen: `STATUS 400`, `{"message":"name: Kategori adı boş olamaz"}`
4. **Çok uzun ad**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/admin/categories' @{ name=('a' * 81) }
   ```
   - Beklenen: `STATUS 400`, `{"message":"name: Kategori adı en fazla 80 karakter olabilir"}`
5. **Gönüllü token'ı ile**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/admin/categories' @{ name='Deneme' }
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
6. **Token olmadan**
   ```powershell
   $global:token = ''
   Send-Json Post 'http://localhost:8080/api/admin/categories' @{ name='Deneme' }
   ```
   - Beklenen: `STATUS 401`, `{"message":"Giriş yapmanız gerekiyor"}`
7. **Liste güncellendi mi?**
   ```powershell
   Send-Get 'http://localhost:8080/api/categories'
   ```
   - Beklenen: 9 kategori, "Spor" "Sosyal Yardım"dan sonra. "Deneme" listede **yok**.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 6.3: Yönetici kategori adını değiştirir

- Commit'ler (eskiden yeniye):
  - `e4c88bc feat(category): add rename conflict check`
  - `d5e88ec feat(category): add category rename to service`
  - `c19dfd8 feat(category): add admin category rename endpoint`
  - `049dc27 fix(api): return 400 for path values of the wrong type`
- Durum: ✅ Geçti
  - Not: Test 3 ilk koşuda 500 verdi (adında `i` olan kategoriler, ön kontrol veritabanı
    benzersizlik kuralını kaçırıyordu). `62a6056 fix(category): return 409 when the database
    rejects a duplicate name` ile düzeltildi, uygulama yeniden başlatılıp 7/7 geçti.
- Ön koşul: 6.2 testleri yapılmış olmalı ("Spor" kategorisi var). `Send-Login`, `Send-Get`
  ve `Send-Json` aynı PowerShell penceresinde tanımlı olmalı.

### Hazırlık
Admin olarak giriş yap ve id'leri öğren:
```powershell
Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
Send-Get 'http://localhost:8080/api/categories'
```
- Beklenen: listede "Spor" ve "Afet". Aşağıdaki komutlarda `9` yerine Spor'un, `7` yerine
  Afet'in `id` değerini yaz (seed sırasına göre büyük ihtimalle bunlar).

### Testler
1. **Başarılı ad değişikliği**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/admin/categories/9' @{ name='Spor ve Sağlık' }
   ```
   - Beklenen: `STATUS 200`, `{"id":9,"name":"Spor ve Sağlık"}` (id aynı kaldı).
2. **Kendi adının harf büyüklüğünü düzeltme**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/admin/categories/7' @{ name='afet' }
   Send-Json Put 'http://localhost:8080/api/admin/categories/7' @{ name='Afet' }
   ```
   - Beklenen: ikisi de `STATUS 200`; kategori kendi adıyla çakışmış sayılmaz.
3. **Başka kategorinin adı**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/admin/categories/9' @{ name='eğitim' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kategori zaten mevcut"}`
4. **Olmayan kategori**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/admin/categories/9999' @{ name='Yok' }
   ```
   - Beklenen: `STATUS 404`, `{"message":"Kategori bulunamadı"}`
5. **Boş ad**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/admin/categories/9' @{ name='' }
   ```
   - Beklenen: `STATUS 400`, `{"message":"name: Kategori adı boş olamaz"}`
6. **Gönüllü token'ı ile**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Put 'http://localhost:8080/api/admin/categories/9' @{ name='Deneme' }
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
7. **Sayı olmayan id**
   ```powershell
   Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
   Send-Json Put 'http://localhost:8080/api/admin/categories/abc' @{ name='Deneme' }
   ```
   - Beklenen (ikinci komut): `STATUS 400`, `{"message":"Geçersiz istek"}`.
     IntelliJ konsolunda `Unexpected error` logu **çıkmamalı**.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 6.4: Yönetici kategori siler

- Commit'ler (eskiden yeniye):
  - `a65b5f5 feat(project): add project repository with category usage check`
  - `4442d5d feat(category): add category deletion to service`
  - `ca22015 feat(category): add admin category deletion endpoint`
- Durum: ✅ Geçti
- Ön koşul: 6.3 testleri yapılmış olmalı ("Spor ve Sağlık" kategorisi var). Faz 2'deki
  `yesiladim@test.com` kuruluşu kayıtlı olmalı. `Send-Login`, `Send-Get`, `Send-Json` tanımlı.

### Hazırlık
```powershell
Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
```
- Beklenen: `STATUS 200`, `user.role` = `ADMIN`. Aşağıda `9` yerine "Spor ve Sağlık"ın,
  `7` yerine "Afet"in `id` değerini yaz (6.3'teki gibi).

### Testler
1. **Kullanılmayan kategoriyi silme**
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/admin/categories/9'
   ```
   - Beklenen: `STATUS 204` ve boş gövde.
2. **Silinen kategori tekrar silinemez**
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/admin/categories/9'
   ```
   - Beklenen: `STATUS 404`, `{"message":"Kategori bulunamadı"}`
3. **Projede kullanılan kategori silinemez.** Proje ekleme endpoint'i henüz yok, o yüzden
   deneme projesini MySQL Workbench'te elle ekle (Query sekmesine yapıştır →
   şimşek simgesi **Execute**):
   ```sql
   INSERT INTO imece.projects
     (organization_id, category_id, title, description, city, address,
      start_date, end_date, quota, status, created_at)
   VALUES
     ((SELECT o.id FROM imece.organizations o JOIN imece.users u ON u.id = o.user_id
       WHERE u.email = 'yesiladim@test.com'),
      7, 'Deneme Projesi', 'Silme testi', 'İstanbul', 'Test adresi',
      '2026-12-20', '2026-12-20', 10, 'DRAFT', NOW());
   ```
   - Beklenen (Workbench altındaki Output): `1 row(s) affected`.
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/admin/categories/7'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kategori projelerde kullanıldığı için silinemez"}`
   - Temizlik (Workbench): `DELETE FROM imece.projects WHERE title = 'Deneme Projesi';`
     → `1 row(s) affected`.
4. **Sayı olmayan id**
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/admin/categories/abc'
   ```
   - Beklenen: `STATUS 400`, `{"message":"Geçersiz istek"}`
5. **Gönüllü token'ı ile**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Delete 'http://localhost:8080/api/admin/categories/7'
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
6. **Son liste**
   ```powershell
   Send-Get 'http://localhost:8080/api/categories'
   ```
   - Beklenen: başlangıçtaki 8 kategori; "Afet" duruyor, "Spor ve Sağlık" yok.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 7.1: Yönetici kuruluşları listeler

- Commit'ler (eskiden yeniye):
  - `de6b637 feat(organization): add organization listing queries`
  - `41de332 feat(organization): add organization response dto`
  - `1cc62c6 feat(organization): add organization listing service`
  - `4dde6e8 feat(organization): add admin organization list endpoint`
- Durum: ✅ Geçti
- Ön koşul: Faz 2'deki `Send-Register`, Faz 3'teki `Send-Login`/`Send-Get` aynı PowerShell
  penceresinde tanımlı olmalı.

### Hazırlık
7.3'te reddetmek için ikinci bir kuruluş kaydet:
```powershell
Send-Register @{ fullName='Can Arslan'; email='mavipati@test.com'; password='sifre1234'; city='Ankara'; role='ORGANIZATION'; organizationName='Mavi Pati'; organizationDescription='Sokak hayvanları' }
Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
```
- Beklenen: önce `STATUS 201`, sonra `STATUS 200` ve `user.role` = `ADMIN`.

### Testler
1. **Filtresiz liste**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/organizations'
   ```
   - Beklenen: `STATUS 200`, iki kuruluş, eskisi üstte: önce "Yeşil Adım Derneği"
     (`contactName` = Ahmet Kaya, `contactEmail` = yesiladim@test.com, `city` = İstanbul),
     sonra "Mavi Pati". İkisinde de `status` = `PENDING`, `rejectionReason` = `null`.
2. **Sadece bekleyenler**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/organizations?status=PENDING'
   ```
   - Beklenen: aynı iki kuruluş.
3. **Sonuç olmayan filtre**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/organizations?status=APPROVED'
   ```
   - Beklenen: `STATUS 200` ve boş liste `[]` (henüz onaylı kuruluş yok).
4. **Geçersiz durum**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/organizations?status=XYZ'
   ```
   - Beklenen: `STATUS 400`, `{"message":"Geçersiz istek"}`. Küçük harfle `pending` de 400
     döner; değerler büyük harfle yazılır.
5. **Tek sorgu (N+1 yok)**: SQL logu varsayılan olarak kapalı; geçici olarak aç.
   IntelliJ'de **Run > Edit Configurations...** → `ImeceApplication-local` →
   **Environment variables** sonuna `;SPRING_JPA_SHOW_SQL=true` ekle → **Apply** → **OK** →
   uygulamayı yeniden başlat → admin olarak tekrar `Send-Login` yap → 1. testi tekrar çalıştır.
   - Beklenen: **Run** panelinde `Hibernate:` ile başlayan, içinde `organizations` ve
     `join users` geçen **tek** bir `select`. Her kuruluş için ayrı bir `from users`
     sorgusu **olmamalı**.
   - Sonra `;SPRING_JPA_SHOW_SQL=true` kısmını sil → **Apply** → **OK** → yeniden başlat.
6. **STK token'ı ile**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/admin/organizations'
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 7.2: Yönetici kuruluşu onaylar

- Commit'ler (eskiden yeniye):
  - `392000e feat(organization): add organization approval to service`
  - `9b41f32 feat(organization): add admin organization approval endpoint`
- Durum: ✅ Geçti
- Ön koşul: 7.1 testleri yapılmış olmalı. `Send-Login`, `Send-Get`, `Send-Json` tanımlı.

### Hazırlık
```powershell
Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
Send-Get 'http://localhost:8080/api/admin/organizations'
```
- Beklenen: listede "Yeşil Adım Derneği" ve "Mavi Pati". Aşağıda `1` yerine
  Yeşil Adım'ın `id` değerini yaz (büyük ihtimalle 1).

### Testler
1. **Onay**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/1/approve'
   ```
   - Beklenen: `STATUS 200`, `name` = `Yeşil Adım Derneği`, `status` = `APPROVED`,
     `rejectionReason` = `null`.
2. **Tekrar onay**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/1/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kuruluş için karar zaten verildi"}`
3. **Olmayan kuruluş**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/9999/approve'
   ```
   - Beklenen: `STATUS 404`, `{"message":"Kuruluş bulunamadı"}`
4. **Filtre güncellendi mi?**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/organizations?status=APPROVED'
   Send-Get 'http://localhost:8080/api/admin/organizations?status=PENDING'
   ```
   - Beklenen: ilki sadece "Yeşil Adım Derneği", ikincisi sadece "Mavi Pati".
5. **Kuruluş kendi durumunu görüyor**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen (ikinci komut): `STATUS 200`, `organizationStatus` = `APPROVED`.
6. **Kuruluş kendini onaylayamaz**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/2/approve'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}` (hâlâ STK token'ı).

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 7.3: Yönetici kuruluşu reddeder

- Commit'ler (eskiden yeniye):
  - `97f7b3b feat(api): add shared reject request dto`
  - `3526374 feat(organization): add organization rejection to service`
  - `5173958 feat(organization): add admin organization rejection endpoint`
  - `f009db7 feat(auth): include organization rejection reason in user response`
- Durum: ✅ Geçti
- Ön koşul: 7.2 testleri yapılmış olmalı. `Send-Register`, `Send-Login`, `Send-Get`, `Send-Json` tanımlı.

### Hazırlık
Nedensiz ret testi için üçüncü bir kuruluş kaydet, sonra admin olarak giriş yap:
```powershell
Send-Register @{ fullName='Deniz Ak'; email='turuncu@test.com'; password='sifre1234'; city='İzmir'; role='ORGANIZATION'; organizationName='Turuncu Eller' }
Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
Send-Get 'http://localhost:8080/api/admin/organizations?status=PENDING'
```
- Beklenen: `STATUS 201`, `STATUS 200`, sonra "Mavi Pati" ve "Turuncu Eller".
  Aşağıda `2` yerine Mavi Pati'nin, `3` yerine Turuncu Eller'in, `1` yerine Yeşil Adım'ın
  `id` değerini yaz.

### Testler
1. **Nedenli ret**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/2/reject' @{ reason='  Belgeler eksik  ' }
   ```
   - Beklenen: `STATUS 200`, `status` = `REJECTED`, `rejectionReason` = `Belgeler eksik`
     (boşluklar silinmiş).
2. **Nedensiz ret (gövde yok)**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/3/reject'
   ```
   - Beklenen: `STATUS 200`, `status` = `REJECTED`, `rejectionReason` = `null`.
3. **Reddedilen kuruluş onaylanamaz**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/2/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kuruluş için karar zaten verildi"}`
4. **Onaylı kuruluş reddedilemez**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/1/reject' @{ reason='Deneme' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kuruluş için karar zaten verildi"}`
5. **Çok uzun neden**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/1/reject' @{ reason=('a' * 256) }
   ```
   - Beklenen: `STATUS 400`, `{"message":"reason: Neden en fazla 255 karakter olabilir"}`
6. **Reddedilen kuruluş nedeni görüyor**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen (ikinci komut): `organizationStatus` = `REJECTED`, `rejectionReason` = `Belgeler eksik`.
7. **Gönüllüde alan boş**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/auth/me'
   ```
   - Beklenen (ikinci komut): `organizationStatus` = `null`, `rejectionReason` = `null`.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 8.1: Kuruluş proje oluşturur

- Commit'ler (eskiden yeniye):
  - `c5d738f feat(project): add list of Turkish provinces`
  - `af76a84 feat(project): add project request dto`
  - `a0e954b feat(project): add project response dto`
  - `d487cec feat(project): add project creation service`
  - `f060778 feat(project): add organization project creation endpoint`
- Durum: ✅ Geçti
- Ön koşul: 7.2 ve 7.3 testleri yapılmış olmalı (Yeşil Adım onaylı, Mavi Pati reddedilmiş).
  `Send-Login`, `Send-Get`, `Send-Json` tanımlı.

### Hazırlık
Onaylı kuruluş olarak giriş yap. Her testte aynı gövdeyi küçük değişikliklerle kullanacağız:
```powershell
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
function New-Project($changes) {
    $p = @{ title='Caddebostan Sahil Temizliği'; description='Sahildeki çöpleri topluyoruz.'
            categoryId=1; city='İstanbul'; address='Caddebostan Sahili, Kadıköy'
            startDate='2026-12-20'; endDate='2026-12-20'; quota=20 }
    if ($changes) { foreach ($k in $changes.Keys) { $p[$k] = $changes[$k] } }
    $p
}
```
- Beklenen: `STATUS 200`, `user.organizationStatus` = `APPROVED`.
- `categoryId=1` "Çevre" olmalı; `Send-Get 'http://localhost:8080/api/categories'` ile kontrol et,
  farklıysa `New-Project` içindeki `1`'i Çevre'nin id'siyle değiştir.
- Testi 20 Aralık 2026'dan sonra yapıyorsan tarihleri ileri bir güne çek.

### Testler
1. **Başarılı oluşturma**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='  Caddebostan Sahil Temizliği  ' })
   ```
   - Beklenen: `STATUS 201`, `title` boşluksuz, `status` = `DRAFT`, `categoryName` = `Çevre`,
     `organizationName` = `Yeşil Adım Derneği`, `approvedCount` = 0, `remainingQuota` = 20,
     `completed` = `false`.
2. **Geçersiz şehir**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ city='istanbul' })
   ```
   - Beklenen: `STATUS 400`, `{"message":"Geçersiz şehir"}` (küçük harfli "istanbul" listede yok).
3. **Olmayan kategori**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ categoryId=9999 })
   ```
   - Beklenen: `STATUS 400`, `{"message":"Kategori bulunamadı"}`
4. **Geçmiş başlangıç tarihi**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ startDate='2026-01-01' })
   ```
   - Beklenen: `STATUS 400`, `{"message":"Başlangıç tarihi geçmişte olamaz"}`
5. **Bitiş başlangıçtan önce**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ endDate='2026-12-19' })
   ```
   - Beklenen: `STATUS 400`, `{"message":"Bitiş tarihi başlangıç tarihinden önce olamaz"}`
6. **Kontenjan sınırı**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ quota=0 })
   ```
   - Beklenen: `STATUS 400`, `{"message":"quota: Kontenjan en az 1 olmalı"}`
7. **Eksik alan**
   ```powershell
   $p = New-Project; $p.Remove('quota')
   Send-Json Post 'http://localhost:8080/api/org/projects' $p
   ```
   - Beklenen: `STATUS 400`, `{"message":"quota: Kontenjan boş olamaz"}`
8. **Onaysız kuruluş**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project)
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Kuruluşunuz henüz onaylanmadı"}`
9. **Gönüllü proje açamaz**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project)
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9

---

## 8.2: Kuruluş projelerini listeler ve tek projeyi görür

- Commit'ler (eskiden yeniye):
  - `c0a8fb7 feat(application): add approved application count queries`
  - `35b793d feat(project): add owner-scoped project queries`
  - `c3ed2b8 feat(project): add organization project listing to service`
  - `8b9882a feat(project): add organization project list and detail endpoints`
- Durum: ✅ Geçti
- Ön koşul: 8.1 testleri yapılmış olmalı (Yeşil Adım'ın 1 projesi var). `New-Project`,
  `Send-Login`, `Send-Get`, `Send-Json` tanımlı.
- Not: Bu fazda ilk elle yazılmış sorgu (`@Query`) var. Spring uygulama açılırken bu sorguyu
  kontrol eder; sorgu hatalıysa uygulama hiç başlamaz. Uygulama açılıyorsa sorgu geçerli.

### Hazırlık
İkinci bir proje ekle ve iki projenin id'sini not al:
```powershell
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='Fidan Dikimi'; city='Ankara'; quota=5 })
```
- Beklenen: `STATUS 201`. Aşağıda `P1` yerine "Caddebostan Sahil Temizliği"nin, `P2` yerine
  "Fidan Dikimi"nin `id` değerini yaz.

### Testler
1. **Projelerim**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects'
   ```
   - Beklenen: `STATUS 200`, iki proje, en yeni üstte: önce "Fidan Dikimi", sonra
     "Caddebostan Sahil Temizliği". İkisinde de `approvedCount` = 0.
2. **Tek proje**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/P1'
   ```
   - Beklenen: `STATUS 200`, `title` = `Caddebostan Sahil Temizliği`.
3. **Olmayan proje**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/9999'
   ```
   - Beklenen: `STATUS 404`, `{"message":"Proje bulunamadı"}`
4. **Onaylı başvuru sayısı (toplu sorgu).** Başvuru endpoint'i henüz yok; MySQL Workbench'te
   Elif adına onaylı bir başvuru ekle (`P1` yerine gerçek id'yi yaz):
   ```sql
   INSERT INTO imece.applications (project_id, volunteer_id, motivation, status, applied_at)
   VALUES (P1, (SELECT id FROM imece.users WHERE email = 'elif@test.com'),
           'Test', 'APPROVED', NOW());
   ```
   - Beklenen (Output): `1 row(s) affected`.
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects'
   Send-Get 'http://localhost:8080/api/org/projects/P1'
   ```
   - Beklenen: listede Caddebostan için `approvedCount` = 1, `remainingQuota` = 19;
     Fidan Dikimi için `approvedCount` = 0, `remainingQuota` = 5. Tek proje yanıtı da 1 ve 19.
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`
5. **Başka kuruluşun projesi görünmez**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/projects/P1'
   Send-Get 'http://localhost:8080/api/org/projects'
   ```
   - Beklenen: ikinci komut `STATUS 404`, `{"message":"Proje bulunamadı"}` (403 değil);
     üçüncü komut `STATUS 200` ve boş liste `[]`.
6. **Gönüllü erişemez**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/projects'
   ```
   - Beklenen (ikinci komut): `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 8.3: Kuruluş projeyi günceller ve yayınlar

- Commit'ler (eskiden yeniye):
  - `6e432cb feat(project): add project update and publish to service`
  - `6ea004f feat(project): add project update and publish endpoints`
- Durum: ✅ Geçti
- Ön koşul: 8.2 testleri yapılmış olmalı. `P1` = Caddebostan, `P2` = Fidan Dikimi id'leri.
  `New-Project`, `Send-Login`, `Send-Get`, `Send-Json` tanımlı.

### Hazırlık
```powershell
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
```

### Testler
1. **Başarılı güncelleme**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/org/projects/P1' (New-Project @{ title='Caddebostan Sahil Temizliği 2'; quota=25 })
   ```
   - Beklenen: `STATUS 200`, `title` yeni, `quota` = 25, `status` = `DRAFT` (güncelleme durumu değiştirmez).
2. **Başlangıç tarihi geçmişe alınamaz**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/org/projects/P1' (New-Project @{ startDate='2026-01-01' })
   ```
   - Beklenen: `STATUS 400`, `{"message":"Başlangıç tarihi geçmişte olamaz"}`
3. **Kontenjan onaylı gönüllü sayısının altına düşmez.** Workbench'te iki onaylı başvuru ekle:
   ```sql
   INSERT INTO imece.applications (project_id, volunteer_id, motivation, status, applied_at)
   SELECT P1, id, 'Test', 'APPROVED', NOW() FROM imece.users
   WHERE email IN ('elif@test.com', 'mavipati@test.com');
   ```
   - Beklenen (Output): `2 row(s) affected`.
   ```powershell
   Send-Json Put 'http://localhost:8080/api/org/projects/P1' (New-Project @{ quota=1 })
   Send-Json Put 'http://localhost:8080/api/org/projects/P1' (New-Project @{ quota=2 })
   ```
   - Beklenen: ilki `STATUS 409`,
     `{"message":"Kontenjan onaylı gönüllü sayısının (2) altına düşürülemez"}`;
     ikincisi `STATUS 200`, `approvedCount` = 2, `remainingQuota` = 0.
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`
4. **Yayınlama**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/projects/P1/publish'
   ```
   - Beklenen: `STATUS 200`, `status` = `PUBLISHED`.
5. **Tekrar yayınlama**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/projects/P1/publish'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Proje zaten yayında"}`
6. **Yayındaki proje düzenlenebilir**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/org/projects/P1' (New-Project @{ quota=20 })
   ```
   - Beklenen: `STATUS 200`, `status` hâlâ `PUBLISHED`, `quota` = 20.
7. **Bitmiş proje kilitli.** Workbench'te Fidan Dikimi'ni geçmişe çek:
   ```sql
   UPDATE imece.projects SET start_date = '2026-01-01', end_date = '2026-01-02' WHERE id = P2;
   ```
   ```powershell
   Send-Json Put 'http://localhost:8080/api/org/projects/P2' (New-Project @{ title='Fidan Dikimi' })
   Send-Json Patch 'http://localhost:8080/api/org/projects/P2/publish'
   Send-Get 'http://localhost:8080/api/org/projects/P2'
   ```
   - Beklenen: ilki `STATUS 409`, `{"message":"Bitmiş proje düzenlenemez"}`; ikincisi `STATUS 409`,
     `{"message":"Bitmiş proje yayınlanamaz"}`; üçüncüsü `STATUS 200` ve `completed` = `true`.
   - Geri al (Workbench): `UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P2;`
8. **Başka kuruluş güncelleyemez**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Json Put 'http://localhost:8080/api/org/projects/P1' (New-Project)
   Send-Json Patch 'http://localhost:8080/api/org/projects/P1/publish'
   ```
   - Beklenen: ikisi de `STATUS 404`, `{"message":"Proje bulunamadı"}`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8

---

## 8.4: Kuruluş projeyi iptal eder ve siler

- Commit'ler (eskiden yeniye):
  - `5dd97b1 feat(application): add project application existence check`
  - `76145b2 feat(project): add project cancel and delete to service`
  - `13025fe feat(project): add project cancel and delete endpoints`
- Durum: ✅ Geçti
- Ön koşul: 8.3 testleri yapılmış olmalı. P1 (Caddebostan) yayında kalmalı; 8.5'te herkese açık
  listede kullanılacak, bu yüzden aşağıdaki testler yeni iki projeyle yapılır.
  `New-Project`, `Send-Login`, `Send-Get`, `Send-Json` tanımlı.

### Hazırlık
```powershell
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='İptal Testi' })
Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='Silme Testi' })
```
- Beklenen: iki kez `STATUS 201`. Aşağıda `P3` yerine "İptal Testi"nin, `P4` yerine
  "Silme Testi"nin `id` değerini yaz.

### Testler
1. **Başvurusu olmayan proje silinir**
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/org/projects/P4'
   Send-Get 'http://localhost:8080/api/org/projects/P4'
   ```
   - Beklenen: ilki `STATUS 204` (boş gövde), ikincisi `STATUS 404`.
2. **Başvurusu olan proje silinemez.** Workbench'te bekleyen bir başvuru ekle:
   ```sql
   INSERT INTO imece.applications (project_id, volunteer_id, motivation, status, applied_at)
   VALUES (P3, (SELECT id FROM imece.users WHERE email = 'elif@test.com'), 'Test', 'PENDING', NOW());
   ```
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/org/projects/P3'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Başvurusu olan proje silinemez, iptal edebilirsiniz"}`
3. **İptal**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/projects/P3/cancel'
   ```
   - Beklenen: `STATUS 200`, `status` = `CANCELLED`.
4. **Tekrar iptal**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/projects/P3/cancel'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Proje zaten iptal edilmiş"}`
5. **İptal edilen proje kilitli**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/org/projects/P3' (New-Project @{ title='İptal Testi' })
   Send-Json Patch 'http://localhost:8080/api/org/projects/P3/publish'
   ```
   - Beklenen: `STATUS 409` `{"message":"İptal edilmiş proje düzenlenemez"}` ve
     `STATUS 409` `{"message":"İptal edilmiş proje yayınlanamaz"}`.
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`
6. **Projede kullanılan kategori silinemez** (6.4'te ertelenen test). P1'in kategorisi Çevre:
   ```powershell
   Send-Login @{ email='ADMIN_EPOSTAN'; password='ADMIN_SIFREN' }
   Send-Json Delete 'http://localhost:8080/api/admin/categories/1'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kategori projelerde kullanıldığı için silinemez"}`
     (`1` yerine Çevre'nin id'si).
7. **Başka kuruluş iptal edemez, silemez**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/projects/P1/cancel'
   Send-Json Delete 'http://localhost:8080/api/org/projects/P1'
   ```
   - Beklenen: ikisi de `STATUS 404`, `{"message":"Proje bulunamadı"}`. P1 hâlâ yayında.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 8.5: Herkese açık proje listesi ve detayı

- Commit'ler (eskiden yeniye):
  - `4449a34 feat(project): add public project search queries`
  - `147630c feat(project): add public project list and detail to service`
  - `6b5505e feat(project): add public project list and detail endpoints`
- Durum: ✅ Geçti
- Ön koşul: 8.4 testleri yapılmış olmalı. P1 (Caddebostan, İstanbul, yayında), P2 (Fidan Dikimi,
  Ankara, taslak), P3 (İptal Testi, iptal). İkisi de "Çevre" kategorisinde.

### Hazırlık
Fidan Dikimi'ni de yayınla, sonra token'ı sil (herkese açık adresler token istemez):
```powershell
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/projects/P2/publish'
$global:token = ''
```
- Beklenen: `STATUS 200`, `status` = `PUBLISHED`.

### Testler
1. **Filtresiz liste (token yok)**
   ```powershell
   Send-Get 'http://localhost:8080/api/projects'
   ```
   - Beklenen: `STATUS 200`, sadece P1 ve P2 (iptal edilen P3 **yok**), başlangıç tarihine göre
     sıralı; tarihler aynı olduğu için önce P1. `organizationName` ve `categoryName` dolu.
2. **Şehir filtresi**
   ```powershell
   Send-Get 'http://localhost:8080/api/projects?city=Ankara'
   ```
   - Beklenen: sadece "Fidan Dikimi".
3. **Kategori filtresi** (`1` = Çevre, `2` = başka bir kategori)
   ```powershell
   Send-Get 'http://localhost:8080/api/projects?category=1'
   Send-Get 'http://localhost:8080/api/projects?category=2'
   ```
   - Beklenen: ilki iki proje, ikincisi boş liste `[]`.
4. **Başlıkta arama (büyük/küçük harf duyarsız)**
   ```powershell
   Send-Get 'http://localhost:8080/api/projects?q=caddebostan'
   Send-Get 'http://localhost:8080/api/projects?q=FİDAN'
   ```
   - Beklenen: ilki sadece P1, ikincisi sadece P2.
     Not: Tablolar `utf8mb4_turkish_ci` olduğu için büyük `I` harfi `ı` ile eşleşir, `i` ile değil; Türkçe klavyedeki büyük harf `İ` yazılır. `q=FIDAN` (noktasız `I`) Fidan'ı bulmaz, bu beklenen davranıştır.
5. **Boş filtre yok sayılır**
   ```powershell
   Send-Get 'http://localhost:8080/api/projects?q=&city='
   ```
   - Beklenen: 1. testteki gibi iki proje.
6. **Hatalı filtre**
   ```powershell
   Send-Get 'http://localhost:8080/api/projects?category=abc'
   ```
   - Beklenen: `STATUS 400`, `{"message":"Geçersiz istek"}`
7. **Detay**
   ```powershell
   Send-Get 'http://localhost:8080/api/projects/P1'
   Send-Get 'http://localhost:8080/api/projects/P3'
   ```
   - Beklenen: ilki `STATUS 200` ve P1; ikincisi (iptal) `STATUS 404`, `{"message":"Proje bulunamadı"}`.
8. **Bitmiş proje listede yok, detayda var.** Workbench'te:
   ```sql
   UPDATE imece.projects SET start_date = '2026-01-01', end_date = '2026-01-02' WHERE id = P2;
   ```
   ```powershell
   Send-Get 'http://localhost:8080/api/projects'
   Send-Get 'http://localhost:8080/api/projects/P2'
   ```
   - Beklenen: liste sadece P1; detay `STATUS 200` ve `completed` = `true`.
   - Geri al: `UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P2;`
9. **Swagger**: `http://localhost:8080/swagger-ui.html` sayfasını yenile.
   - Beklenen: `project-controller` (2 GET) ve `org-project-controller` (7 endpoint) grupları.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9

---

## 9.1: Gönüllü projeye başvurur

- Commit'ler (eskiden yeniye):
  - `ba43198 feat(application): add lookup by project and volunteer`
  - `57a9b37 feat(application): add application request dto`
  - `2946b4e feat(application): add application response dto`
  - `a1509f5 feat(application): let volunteers apply to published projects`
  - `e89e213 feat(application): add volunteer apply endpoint`
- Durum: ✅ Geçti
- Ön koşul: 8.5 testleri yapılmış olmalı. P1 (Caddebostan, yayında, kontenjan 2), P2 (Fidan Dikimi,
  yayında), P3 (İptal Testi, iptal). `Send-Login`, `Send-Get`, `Send-Json` tanımlı.
- Testlerdeki bütün motivasyonlar `Test`; böylece temizlik tek SQL satırıyla yapılır.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
```
- Beklenen: `STATUS 200`, `user.role` = `VOLUNTEER`.

### Testler
1. **Başvuru**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: `STATUS 201`, `status` = `PENDING`, `projectTitle` = P1'in başlığı,
     `organizationName` = `Yeşil Adım Derneği`, `volunteerEmail` = `elif@test.com`, `decidedAt` = `null`.
     Yanıttaki `id` değerini `A1` olarak not et.
2. **Aynı projeye ikinci başvuru**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu projeye zaten başvurdunuz"}`
3. **Geri çekilen başvuru aynı satırla yenilenir.** Geri çekme 9.2'de geleceği için Workbench'te
   elle geri çekip eski karar bilgisi ekle:
   ```sql
   UPDATE imece.applications SET status = 'WITHDRAWN', rejection_reason = 'eski', decided_at = NOW()
   WHERE motivation = 'Test';
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: `STATUS 201`, `id` = **A1** (yeni satır açılmadı), `status` = `PENDING`,
     `rejectionReason` = `null`, `decidedAt` = `null`, `appliedAt` 1. testtekinden yeni.
   - Kontrol (Workbench): `SELECT COUNT(*) FROM imece.applications WHERE motivation = 'Test';` → `1`.
4. **Reddedilen gönüllü tekrar başvuramaz**
   ```sql
   UPDATE imece.applications SET status = 'REJECTED' WHERE motivation = 'Test';
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu projeye başvurunuz reddedildi"}`
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`
5. **Doğrulama hataları**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='   ' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ motivation='Test' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation=('a' * 1001) }
   ```
   - Beklenen: üçü de `STATUS 400`; sırasıyla `{"message":"motivation: Motivasyon boş olamaz"}`,
     `{"message":"projectId: Proje seçilmelidir"}`,
     `{"message":"motivation: Motivasyon en fazla 1000 karakter olabilir"}`.
6. **Yayında olmayan ya da var olmayan proje**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P3; motivation='Test' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=99999; motivation='Test' }
   ```
   - Beklenen: ikisi de `STATUS 404`, `{"message":"Proje bulunamadı"}`.
7. **Bitmiş projeye başvurulamaz**
   ```sql
   UPDATE imece.projects SET start_date = '2026-01-01', end_date = '2026-01-02' WHERE id = P2;
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bitmiş projeye başvurulamaz"}`
   - Geri al: `UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P2;`
8. **Kontenjan doluysa başvurulamaz.** P1'in kontenjanı 2; iki onaylı başvuru ekle:
   ```sql
   INSERT INTO imece.applications (project_id, volunteer_id, motivation, status, applied_at)
   SELECT P1, id, 'Test', 'APPROVED', NOW() FROM imece.users
   WHERE email IN ('yesiladim@test.com', 'mavipati@test.com');
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Kontenjan dolu"}`
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`
9. **Sadece gönüllü başvurabilir**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   $global:token = ''
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: ilki `STATUS 403` `{"message":"Bu işlem için yetkiniz yok"}`, ikincisi
     `STATUS 401` `{"message":"Giriş yapmanız gerekiyor"}`.
10. **Swagger**: `http://localhost:8080/swagger-ui.html` sayfasını yenile.
    - Beklenen: `volunteer-application-controller` grubunda `POST /api/volunteer/applications`.

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10

---

## 9.2: Gönüllü başvurularını listeler ve geri çeker

- Commit'ler (eskiden yeniye):
  - `aab12b4 feat(application): add volunteer application queries`
  - `2a1888d feat(application): add volunteer list and withdraw to service`
  - `71a0b9c feat(application): add volunteer list and withdraw endpoints`
- Durum: ✅ Geçti
- Ön koşul: 9.1 testleri yapılmış ve temizliği yapılmış olmalı (`motivation = 'Test'` satırı yok).
  P1 ve P2 yayında, başlangıç tarihleri ileride (2026-12-20).

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
```
- Beklenen: iki kez `STATUS 201`. İlk yanıttaki `id`'yi `A1`, ikincisini `A2` olarak not et.

### Testler
1. **Başvurularım listesi**
   ```powershell
   Send-Get 'http://localhost:8080/api/volunteer/applications'
   ```
   - Beklenen: `STATUS 200`, iki kayıt; en son yapılan başvuru (P2, `A2`) önce. Her kayıtta
     `projectTitle` ve `organizationName` dolu.
   - İsteğe bağlı: SQL logu açıksa (bkz. 7.1'deki `SPRING_JPA_SHOW_SQL` adımları) bu istek için
     başvurulara ait **tek** `select` görünmeli.
2. **Bekleyen başvuruyu geri çekme**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/A1/withdraw'
   ```
   - Beklenen: `STATUS 200`, `status` = `WITHDRAWN`.
3. **Tekrar geri çekme**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/A1/withdraw'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu başvuru geri çekilemez"}`
4. **Geri çektikten sonra yeniden başvuru** (9.1 ile birlikte uçtan uca)
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: `STATUS 201`, `id` = **A1**, `status` = `PENDING`.
5. **Onaylı başvuru geri çekilir, kontenjan boşalır.** Onay 9.4'te geleceği için Workbench'te:
   ```sql
   UPDATE imece.applications SET status = 'APPROVED', decided_at = NOW() WHERE id = A2;
   ```
   ```powershell
   Send-Get 'http://localhost:8080/api/projects/P2'
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/A2/withdraw'
   Send-Get 'http://localhost:8080/api/projects/P2'
   ```
   - Beklenen: ilk detayda `approvedCount` = 1; geri çekme `STATUS 200` ve `WITHDRAWN`;
     son detayda `approvedCount` = 0.
6. **Başlamış projeden geri çekilemez**
   ```sql
   UPDATE imece.projects SET start_date = '2026-01-01', end_date = '2026-12-31' WHERE id = P1;
   ```
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/A1/withdraw'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Başlamış projeden başvuru geri çekilemez"}`
   - Geri al: `UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;`
7. **Reddedilen başvuru geri çekilemez**
   ```sql
   UPDATE imece.applications SET status = 'REJECTED' WHERE id = A1;
   ```
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/A1/withdraw'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu başvuru geri çekilemez"}`
8. **Başka gönüllünün başvurusu görünmez.** İkinci bir gönüllü hesabı aç:
   ```powershell
   Send-Register @{ fullName='Can Demir'; email='can@test.com'; password='sifre1234'; city='Ankara'; role='VOLUNTEER' }
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/applications'
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/A2/withdraw'
   ```
   - Beklenen: kayıt ve giriş `STATUS 201` / `STATUS 200`; liste `[]`; geri çekme `STATUS 404`,
     `{"message":"Başvuru bulunamadı"}`.
9. **Hatalı id ve yetkisiz rol**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/abc/withdraw'
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/applications'
   ```
   - Beklenen: ilki `STATUS 400` `{"message":"Geçersiz istek"}`, ikincisi `STATUS 403`
     `{"message":"Bu işlem için yetkiniz yok"}`.
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`
10. **Swagger**: sayfayı yenile.
    - Beklenen: `volunteer-application-controller` grubunda 3 endpoint (POST, GET, PATCH withdraw).

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10

---

## 9.3: Kuruluş projelerine gelen başvuruları listeler

- Commit'ler (eskiden yeniye):
  - `c7095be feat(application): add organization application query`
  - `a856612 feat(application): add organization application list to service`
  - `8f2c2ae feat(application): add organization application list endpoint`
- Durum: ✅ Geçti (test 8 isteğe bağlı, atlandı)
- Ön koşul: 9.2 testleri ve temizliği yapılmış olmalı. P1 ve P2 Yeşil Adım Derneği'nin, yayında.
  `elif@test.com` ve `can@test.com` gönüllü hesapları var.

### Hazırlık
Sırayla üç başvuru yap (sıra önemli, liste başvuru zamanına göre sıralanıyor):
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
```
- Beklenen: üç kez `STATUS 201`. Yanıtlardaki `id`'leri sırayla `B1`, `B2`, `B3` olarak not et.

Workbench'te `B2`'yi onaylı yap (onay 9.4'te gelecek):
```sql
UPDATE imece.applications SET status = 'APPROVED', decided_at = NOW() WHERE id = B2;
```

Kuruluş olarak giriş yap:
```powershell
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
```

### Testler
1. **Filtresiz liste**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/applications'
   ```
   - Beklenen: `STATUS 200`, sırasıyla `B1`, `B2`, `B3` (en eski üstte). Her kayıtta `volunteerName`,
     `volunteerEmail`, `volunteerCity` ve `motivation` dolu; `B1` için `volunteerEmail` = `elif@test.com`.
2. **Projeye göre**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/applications?projectId=P1'
   ```
   - Beklenen: sadece `B1` ve `B2`.
3. **Duruma göre**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/applications?status=PENDING'
   Send-Get 'http://localhost:8080/api/org/applications?status=APPROVED'
   ```
   - Beklenen: ilki `B1` ve `B3`, ikincisi sadece `B2`.
4. **İki filtre birlikte**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/applications?projectId=P1&status=PENDING'
   ```
   - Beklenen: sadece `B1`.
5. **Hatalı filtre**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/applications?status=abc'
   Send-Get 'http://localhost:8080/api/org/applications?status=pending'
   ```
   - Beklenen: ikisi de `STATUS 400`, `{"message":"Geçersiz istek"}` (durum adları büyük harfle yazılır).
6. **Başka kuruluş göremez**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/applications'
   Send-Get 'http://localhost:8080/api/org/applications?projectId=P1'
   ```
   - Beklenen: ikisi de `STATUS 200` ve boş liste `[]`.
7. **Gönüllü bu adrese giremez**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/applications'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
8. **N+1 kontrolü (isteğe bağlı).** SQL logu açıkken (bkz. 7.1) 1. testi tekrarla.
   - Beklenen: başvurular için **tek** `select`; içinde `projects`, `organizations` ve `users`
     tablolarına `join` var.
9. **Swagger**: sayfayı yenile.
   - Beklenen: `org-application-controller` grubunda `GET /api/org/applications`.
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [ ] Test 8
- [x] Test 9

---

## 9.4: Kuruluş başvuruyu onaylar ve reddeder

- Commit'ler (eskiden yeniye):
  - `d7b4236 feat(application): add organization-owned application lookup`
  - `9860345 feat(project): add locked project lookup for quota checks`
  - `1ff7bd5 feat(application): add approve and reject to service`
  - `6bbc713 feat(application): add approve and reject endpoints`
- Durum: ✅ Geçti
- Ön koşul: 9.3 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) ve P2 yayında, tarihleri
  2026-12-20. `elif@test.com` ve `can@test.com` var.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
```
- Beklenen: dört kez `STATUS 201`. Yanıtlardaki `id`'leri sırayla not et:
  `C1` (Elif, P1), `C2` (Elif, P2), `C3` (Can, P1), `C4` (Can, P2).

### Testler
1. **Onay**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C1/approve'
   Send-Get 'http://localhost:8080/api/projects/P1'
   ```
   - Beklenen: `STATUS 200`, `status` = `APPROVED`, `decidedAt` dolu; proje detayında
     `approvedCount` = 1, `remainingQuota` = 1.
2. **Karar verilmiş başvuruya ikinci karar**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C1/approve'
   Send-Json Patch 'http://localhost:8080/api/org/applications/C1/reject'
   ```
   - Beklenen: ikisi de `STATUS 409`, `{"message":"Bu başvuru için karar zaten verildi"}`
3. **Kontenjan dolu.** Workbench'te P1'in kontenjanını 1'e indir:
   ```sql
   UPDATE imece.projects SET quota = 1 WHERE id = P1;
   ```
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C3/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Kontenjan dolu"}`
   - Geri al: `UPDATE imece.projects SET quota = 2 WHERE id = P1;`
4. **Nedenli red**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C3/reject' @{ reason='  Uygun değil  ' }
   ```
   - Beklenen: `STATUS 200`, `status` = `REJECTED`, `rejectionReason` = `Uygun değil` (boşluklar
     kırpılmış), `decidedAt` dolu.
5. **Neden çok uzun**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C4/reject' @{ reason=('a' * 256) }
   ```
   - Beklenen: `STATUS 400`, `{"message":"reason: Neden en fazla 255 karakter olabilir"}`
6. **Kilit çalışıyor mu? (iki pencere)** Workbench'te P2 satırını kilitle; ikinci satırı henüz
   **çalıştırma**:
   ```sql
   START TRANSACTION;
   SELECT id, quota FROM imece.projects WHERE id = P2 FOR UPDATE;
   ```
   PowerShell'de onay gönder:
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C2/approve'
   ```
   - Beklenen: PowerShell **cevap vermeden bekler** (kilit Workbench'te).
   - Şimdi Workbench'te `COMMIT;` çalıştır.
   - Beklenen: PowerShell hemen `STATUS 200`, `status` = `APPROVED` döner.
   - 50 saniyeden uzun beklersen MySQL isteği keser ve `STATUS 500` görürsün; bu durumda testi
     daha hızlı tekrarla.
7. **Bitmiş ve iptal edilmiş projede onay yok**
   ```sql
   UPDATE imece.projects SET start_date = '2026-01-01', end_date = '2026-01-02' WHERE id = P2;
   ```
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C4/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bitmiş projede başvuru onaylanamaz"}`
   ```sql
   UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20', status = 'CANCELLED' WHERE id = P2;
   ```
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C4/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"İptal edilmiş projede başvuru onaylanamaz"}`
   - Geri al: `UPDATE imece.projects SET status = 'PUBLISHED' WHERE id = P2;`
8. **Nedensiz red (gövde yok)**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/C4/reject'
   ```
   - Beklenen: `STATUS 200`, `status` = `REJECTED`, `rejectionReason` = `null`.
9. **Başka kuruluş ve gönüllü karar veremez**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/C1/reject'
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/C1/approve'
   ```
   - Beklenen: ilki `STATUS 404` `{"message":"Başvuru bulunamadı"}`, ikincisi `STATUS 403`
     `{"message":"Bu işlem için yetkiniz yok"}`.
10. **Gönüllü kararı görür**
    ```powershell
    Send-Get 'http://localhost:8080/api/volunteer/applications'
    Send-Login @{ email='can@test.com'; password='sifre1234' }
    Send-Get 'http://localhost:8080/api/volunteer/applications'
    ```
    - Beklenen: Elif'te `C1` ve `C2` `APPROVED`; Can'de `C3` `REJECTED` ve `rejectionReason` =
      `Uygun değil`, `C4` `REJECTED` ve `rejectionReason` = `null`.
11. **Reddedilen gönüllü yeniden başvuramaz** (9.1 kuralı, gerçek akışla)
    ```powershell
    Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
    ```
    - Beklenen: `STATUS 409`, `{"message":"Bu projeye başvurunuz reddedildi"}`
12. **Swagger**: sayfayı yenile.
    - Beklenen: `org-application-controller` grubunda 3 endpoint (GET, PATCH approve, PATCH reject).
    - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10
- [x] Test 11
- [x] Test 12

---

## 10.1: Gönüllü saat girer

- Commit'ler (eskiden yeniye):
  - `2eeb38a feat(certificate): add certificate repository with application lookup`
  - `68737f4 feat(hours): add hour log repository with daily total query`
  - `ae3501e feat(hours): add hour log request`
  - `254889a feat(hours): add hour log response`
  - `e46365f feat(hours): add hour log creation to service`
  - `f37ad6b feat(hours): add volunteer endpoint to log hours`
- Durum: ✅ Geçti
- Ön koşul: 9.4 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) ve P2 yayında, tarihleri
  2026-12-20. `elif@test.com`, `can@test.com` ve `yesiladim@test.com` var.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
```
- Beklenen: iki kez `STATUS 201`, sonra `STATUS 200`. `id`'leri not et: `A1` (Elif, P1, onaylı),
  `A2` (Can, P2, bekliyor). Onay komutunda `A1` yerine gerçek sayıyı yaz.
- Saat girebilmek için P1 geçmişte başlamış olmalı. Workbench'te:
  ```sql
  UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;
  ```
- Sonra Elif olarak gir: `Send-Login @{ email='elif@test.com'; password='sifre1234' }`

### Testler
1. **Geçerli kayıt**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3; note='  Fidan dikimi  ' }
   ```
   - Beklenen: `STATUS 201`, `status` = `PENDING`, `hours` = `3`, `note` = `Fidan dikimi` (boşluklar
     kırpılmış), `projectTitle` P1'in başlığı, `organizationName` = `Yeşil Adım Derneği`,
     `volunteerName` Elif'in adı, `createdAt` dolu, `decidedAt` = `null`. `id`'yi `H1` olarak not et.
2. **Bugünün tarihi girilebilir**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate=(Get-Date -Format 'yyyy-MM-dd'); hours=1 }
   ```
   - Beklenen: `STATUS 201`, `note` = `null`.
3. **İleri tarih**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate=(Get-Date).AddDays(1).ToString('yyyy-MM-dd'); hours=1 }
   ```
   - Beklenen: `STATUS 400`, `{"message":"İleri bir tarihe saat girilemez"}`
   - Not: Testi 20 Aralık'tan sonra yaparsan yarın proje dışında kalır ve test 4'teki mesajı
     görürsün; o durumda `end_date`'i ileri al.
4. **Proje aralığı dışında**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-10'; hours=1 }
   ```
   - Beklenen: `STATUS 400`, `{"message":"Tarih proje tarihleri arasında olmalıdır"}`
5. **Hatalı saat değerleri** (dördünü sırayla gönder)
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=0 }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=13 }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=1.25 }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=1.3 }
   ```
   - Beklenen: dördü de `STATUS 400`, sırayla:
     - `{"message":"hours: Saat en az 0,5 olmalıdır"}`
     - `{"message":"hours: Saat en fazla 12 olabilir"}`
     - `{"message":"hours: Saat en fazla bir ondalık basamak içerebilir"}`
     - `{"message":"Saat 0,5'in katı olmalıdır"}`
6. **Eksik alan**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; hours=2 }
   ```
   - Beklenen: `STATUS 400`, `{"message":"workDate: Tarih boş olamaz"}`
7. **Günlük 12 saat sınırı.** 2026-11-25'te zaten 3 saat var (test 1).
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=9 }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=0.5 }
   ```
   - Beklenen: ilki `STATUS 201` (toplam tam 12, sınır dahil), `id`'yi `H2` olarak not et. İkincisi
     `STATUS 409`, `{"message":"Bir gün için toplam saat 12'yi geçemez"}`.
8. **Reddedilen kayıt sınıra sayılmaz.** Kuruluş reddi 10.3'te geliyor; şimdilik Workbench'te:
   ```sql
   UPDATE imece.hour_logs SET status = 'REJECTED' WHERE id = H2;
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=9 }
   ```
   - Beklenen: `STATUS 201` (sayılan toplam 3 + 9 = 12).
9. **Onaysız ve başkasının başvurusu**
   ```powershell
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A2; workDate='2026-11-25'; hours=1 }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=1 }
   ```
   - Beklenen: ilki `STATUS 409` `{"message":"Sadece onaylı başvurulara saat girilebilir"}`, ikincisi
     `STATUS 404` `{"message":"Başvuru bulunamadı"}` (Elif'in başvurusu Can'e görünmez).
10. **İptal edilmiş proje**
    ```sql
    UPDATE imece.projects SET status = 'CANCELLED' WHERE id = P1;
    ```
    ```powershell
    Send-Login @{ email='elif@test.com'; password='sifre1234' }
    Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=1 }
    ```
    - Beklenen: `STATUS 409`, `{"message":"İptal edilmiş projeye saat girilemez"}`
    - Geri al: `UPDATE imece.projects SET status = 'PUBLISHED' WHERE id = P1;`
11. **Belge varsa giriş kapalı.** Belge fazı henüz yok; Workbench'te elle belge ekle:
    ```sql
    INSERT INTO imece.certificates (application_id, code, total_hours, issued_at)
    VALUES (A1, 'TEST-0001', 0, NOW());
    ```
    ```powershell
    Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=1 }
    ```
    - Beklenen: `STATUS 409`, `{"message":"Belge oluşturulduğu için saat girişi kapandı"}`
    - Geri al: `DELETE FROM imece.certificates WHERE code = 'TEST-0001';`
12. **Kuruluş saat giremez**
    ```powershell
    Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
    Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=1 }
    ```
    - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
13. **Swagger**: sayfayı yenile.
    - Beklenen: yeni `volunteer-hour-controller` grubunda 1 endpoint (POST `/api/volunteer/hours`).
    - Temizlik (Workbench, bu sırayla; saat kayıtları başvuruya bağlı olduğu için önce onlar silinir):
      ```sql
      DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
      DELETE FROM imece.applications WHERE motivation = 'Test';
      UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
      ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10
- [x] Test 11
- [x] Test 12
- [x] Test 13

---

## 10.2: Gönüllü saatlerini listeler, düzenler, siler

- Commit'ler (eskiden yeniye):
  - `80c37f1 feat(hours): add volunteer-owned hour log lookups`
  - `05093fe feat(hours): add list, update and delete to service`
  - `0c1ac10 feat(hours): add volunteer list, update and delete endpoints`
- Durum: ✅ Geçti
- Ön koşul: 10.1 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) yayında.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
Send-Json Patch 'http://localhost:8080/api/org/applications/A2/approve'
```
- Beklenen: iki kez `STATUS 201`, iki kez `STATUS 200`. `A1` (Elif, P1), `A2` (Can, P1).
- Workbench'te:
  ```sql
  UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;
  ```
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3; note='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=2 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-27'; hours=1 }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A2; workDate='2026-11-25'; hours=5 }
Send-Login @{ email='elif@test.com'; password='sifre1234' }
```
- Beklenen: dört kez `STATUS 201`. `id`'leri not et: `H1` (25 Kasım), `H2` (26 Kasım), `H3`
  (27 Kasım), `H4` (Can).

### Testler
1. **Liste**
   ```powershell
   Send-Get 'http://localhost:8080/api/volunteer/hours'
   ```
   - Beklenen: `STATUS 200`, sadece Elif'in 3 kaydı, sıra `H3`, `H2`, `H1` (en yeni gün üstte).
     Can'in `H4` kaydı yok.
2. **Düzenleme**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H1' @{ applicationId=A1; workDate='2026-11-25'; hours=4; note='  Güncel  ' }
   ```
   - Beklenen: `STATUS 200`, `hours` = `4`, `note` = `Güncel`, `status` = `PENDING`, `id` hâlâ `H1`.
3. **Kendi eski saati sınıra iki kez sayılmaz**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H1' @{ applicationId=A1; workDate='2026-11-25'; hours=12 }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=0.5 }
   ```
   - Beklenen: ilki `STATUS 200`, `hours` = `12` (4 + 12 = 16 sayılsaydı 409 olurdu). İkincisi
     `STATUS 409`, `{"message":"Bir gün için toplam saat 12'yi geçemez"}`.
4. **Düzenlemede de kurallar geçerli**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H1' @{ applicationId=A1; workDate='2026-11-10'; hours=2 }
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H1' @{ applicationId=A1; workDate='2026-11-25'; hours=1.3 }
   ```
   - Beklenen: ikisi de `STATUS 400`; sırayla `{"message":"Tarih proje tarihleri arasında olmalıdır"}`
     ve `{"message":"Saat 0,5'in katı olmalıdır"}`.
5. **Başvuru değiştirilemez**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H1' @{ applicationId=A2; workDate='2026-11-25'; hours=2 }
   ```
   - Beklenen: `STATUS 400`, `{"message":"Kaydın başvurusu değiştirilemez"}`
6. **Karara bağlanmış kayıt düzenlenmez, silinmez.** Kuruluş kararı 10.3'te geliyor; şimdilik
   Workbench'te:
   ```sql
   UPDATE imece.hour_logs SET status = 'APPROVED' WHERE id = H2;
   UPDATE imece.hour_logs SET status = 'REJECTED' WHERE id = H3;
   ```
   ```powershell
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H2' @{ applicationId=A1; workDate='2026-11-26'; hours=3 }
   Send-Json Delete 'http://localhost:8080/api/volunteer/hours/H2'
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H3' @{ applicationId=A1; workDate='2026-11-27'; hours=2 }
   Send-Json Delete 'http://localhost:8080/api/volunteer/hours/H3'
   ```
   - Beklenen: dördü de `STATUS 409`; PUT'larda `{"message":"Sadece bekleyen kayıtlar düzenlenebilir"}`,
     DELETE'lerde `{"message":"Sadece bekleyen kayıtlar silinebilir"}`.
7. **Bekleyen kaydı silme**
   ```powershell
   Send-Json Delete 'http://localhost:8080/api/volunteer/hours/H1'
   Send-Get 'http://localhost:8080/api/volunteer/hours'
   ```
   - Beklenen: ilki `STATUS 204` ve boş gövde. Liste `STATUS 200`, sadece `H3` ve `H2`.
8. **Başkasının kaydı ve olmayan kayıt**
   ```powershell
   Send-Json Put 'http://localhost:8080/api/volunteer/hours/H4' @{ applicationId=A2; workDate='2026-11-25'; hours=1 }
   Send-Json Delete 'http://localhost:8080/api/volunteer/hours/H4'
   Send-Json Delete 'http://localhost:8080/api/volunteer/hours/999999'
   ```
   - Beklenen: üçü de `STATUS 404`, `{"message":"Saat kaydı bulunamadı"}` (Elif, Can'in kaydını
     göremez). Can'in kaydı silinmemiş olmalı: Workbench'te `SELECT * FROM imece.hour_logs WHERE id = H4;`
     bir satır döner.
9. **Kuruluş gönüllü listesini göremez**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/hours'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
10. **Swagger**: sayfayı yenile.
    - Beklenen: `volunteer-hour-controller` grubunda 4 endpoint (POST, GET, PUT `/{id}`, DELETE `/{id}`).
    - Temizlik (Workbench, bu sırayla):
      ```sql
      DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
      DELETE FROM imece.applications WHERE motivation = 'Test';
      UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
      ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10

---

## 10.3: Kuruluş saat kayıtlarını listeler, onaylar, reddeder

- Commit'ler (eskiden yeniye):
  - `03ba5d3 feat(hours): add organization-owned hour log lookups`
  - `5cf48ca feat(hours): add organization list, approve and reject to service`
  - `c9b13ed feat(hours): add organization hour log endpoints`
- Durum: ✅ Geçti
- Ön koşul: 10.2 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) ve P2 yayında.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
Send-Json Patch 'http://localhost:8080/api/org/applications/A2/approve'
Send-Json Patch 'http://localhost:8080/api/org/applications/A3/approve'
```
- Beklenen: üç kez `STATUS 201`, üç kez `STATUS 200`. `A1` (Elif, P1), `A2` (Elif, P2), `A3` (Can, P1).
- Workbench'te:
  ```sql
  UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id IN (P1, P2);
  ```
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=2 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A2; workDate='2026-11-25'; hours=1 }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A3; workDate='2026-11-24'; hours=4 }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
```
- Beklenen: dört kez `STATUS 201`. `id`'leri not et: `H1` (Elif, P1, 25 Kasım), `H2` (Elif, P1,
  26 Kasım), `H3` (Elif, P2, 25 Kasım), `H4` (Can, P1, 24 Kasım).

### Testler
1. **Tüm liste**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/hours'
   ```
   - Beklenen: `STATUS 200`, 4 kayıt, sıra `H4`, `H1`, `H3`, `H2` (en eski gün üstte; aynı gün
     olan `H1` ile `H3` id sırasıyla). Kayıtlarda `volunteerName` ve `volunteerEmail` dolu.
2. **Proje filtresi**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/hours?projectId=P1'
   Send-Get 'http://localhost:8080/api/org/hours?projectId=P2'
   Send-Get 'http://localhost:8080/api/org/hours?projectId=999999'
   ```
   - Beklenen: üçü de `STATUS 200`; sırayla `H4`, `H1`, `H2` / sadece `H3` / boş liste `[]`.
3. **Durum filtresi**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/hours?status=PENDING'
   Send-Get 'http://localhost:8080/api/org/hours?status=YANLIS'
   ```
   - Beklenen: ilki `STATUS 200` ve 4 kayıt. İkincisi `STATUS 400`, `{"message":"Geçersiz istek"}`.
4. **Başka kuruluş ve gönüllü** (karar vermeden önce)
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/hours'
   Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   ```
   - Beklenen: liste `STATUS 200` ve `[]`; ilk onay `STATUS 404` `{"message":"Saat kaydı bulunamadı"}`;
     ikinci onay `STATUS 403` `{"message":"Bu işlem için yetkiniz yok"}`.
5. **Onay**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
   ```
   - Beklenen: `STATUS 200`, `status` = `APPROVED`, `decidedAt` dolu, `rejectionReason` = `null`.
6. **Karar verilmiş kayda ikinci karar**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
   Send-Json Patch 'http://localhost:8080/api/org/hours/H1/reject'
   ```
   - Beklenen: ikisi de `STATUS 409`, `{"message":"Bu kayıt için karar zaten verildi"}`
7. **Red (nedenli ve nedensiz)**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/hours/H2/reject' @{ reason='  Fotoğraf yok  ' }
   Send-Json Patch 'http://localhost:8080/api/org/hours/H4/reject'
   ```
   - Beklenen: ikisi de `STATUS 200`, `status` = `REJECTED`; `H2`'de `rejectionReason` = `Fotoğraf yok`
     (boşluklar kırpılmış), `H4`'te `null`.
8. **Neden çok uzun**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/hours/H3/reject' @{ reason=('a' * 256) }
   ```
   - Beklenen: `STATUS 400`, `{"message":"reason: Neden en fazla 255 karakter olabilir"}`
9. **İptal edilmiş projede karar verilebilir**
   ```sql
   UPDATE imece.projects SET status = 'CANCELLED' WHERE id = P2;
   ```
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/hours/H3/approve'
   ```
   - Beklenen: `STATUS 200`, `status` = `APPROVED`.
   - Geri al: `UPDATE imece.projects SET status = 'PUBLISHED' WHERE id = P2;`
10. **Birleşik filtre**
    ```powershell
    Send-Get 'http://localhost:8080/api/org/hours?projectId=P1&status=REJECTED'
    Send-Get 'http://localhost:8080/api/org/hours?status=APPROVED'
    ```
    - Beklenen: ilki `H4`, `H2`; ikincisi `H1`, `H3`.
11. **Gönüllü kararı görür; reddedilen saat günlük sınıra sayılmaz**
    ```powershell
    Send-Login @{ email='elif@test.com'; password='sifre1234' }
    Send-Get 'http://localhost:8080/api/volunteer/hours'
    Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=12 }
    ```
    - Beklenen: listede `H1` `APPROVED`, `H2` `REJECTED` ve `rejectionReason` = `Fotoğraf yok`,
      `H3` `APPROVED`. Yeni kayıt `STATUS 201` (26 Kasım'daki 2 saat reddedildiği için sayılmadı).
12. **Swagger**: sayfayı yenile.
    - Beklenen: yeni `org-hour-controller` grubunda 3 endpoint (GET, PATCH approve, PATCH reject).
    - Temizlik (Workbench, bu sırayla):
      ```sql
      DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
      DELETE FROM imece.applications WHERE motivation = 'Test';
      UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id IN (P1, P2);
      ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10
- [x] Test 11
- [x] Test 12

---

## 10.4: Kuruluş proje katılımcılarını ve toplam saatlerini görür

- Commit'ler (eskiden yeniye):
  - `3bac896 feat(application): add project applications lookup by status`
  - `caf85e9 feat(hours): add per-application hour totals query`
  - `506c3e2 feat(hours): add participant response`
  - `cc7c7f4 feat(hours): add project participants with hour totals to service`
  - `2b1654b feat(hours): add project participants endpoint`
- Durum: ✅ Geçti
- Ön koşul: 10.3 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) ve P2 yayında.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
Send-Json Patch 'http://localhost:8080/api/org/applications/A2/approve'
```
- Beklenen: iki kez `STATUS 201`, iki kez `STATUS 200`. `A1` (Elif, P1), `A2` (Can, P1).
- Workbench'te:
  ```sql
  UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;
  ```
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=2 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-27'; hours=1.5 }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
Send-Json Patch 'http://localhost:8080/api/org/hours/H3/reject'
```
- Beklenen: üç kez `STATUS 201`, iki kez `STATUS 200`. `H1` (3 saat, onaylı), `H2` (2 saat,
  bekliyor), `H3` (1,5 saat, reddedildi). Can henüz saat girmedi.

### Testler
1. **Katılımcı listesi**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   ```
   - Beklenen: `STATUS 200`, 2 kayıt, ada göre alfabetik (Can, sonra Elif).
     - Can: `approvedHours` = `0`, `pendingHours` = `0` (hiç kaydı yok ama listede).
     - Elif: `approvedHours` = `3.0`, `pendingHours` = `2.0`. Reddedilen 1,5 saat hiçbir toplama
       girmez.
     - Her kayıtta `volunteerName`, `volunteerEmail`, `volunteerCity` dolu.
2. **Toplamlar güncellenir**
   ```powershell
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A2; workDate='2026-11-25'; hours=4 }
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/hours/H2/approve'
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   ```
   - Beklenen: Can `approvedHours` = `0`, `pendingHours` = `4.0`; Elif `approvedHours` = `5.0`,
     `pendingHours` = `0`.
3. **Katılımcısı olmayan proje**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/P2/participants'
   ```
   - Beklenen: `STATUS 200`, `[]`.
4. **Onaylı olmayan başvuru listede yok**
   ```sql
   UPDATE imece.applications SET status = 'WITHDRAWN' WHERE id = A2;
   ```
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   ```
   - Beklenen: sadece Elif.
   - Geri al: `UPDATE imece.applications SET status = 'APPROVED' WHERE id = A2;`
5. **Başka kuruluşun projesi ve olmayan proje**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/999999/participants'
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   ```
   - Beklenen: ikisi de `STATUS 404`, `{"message":"Proje bulunamadı"}`.
6. **Gönüllü göremez**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
7. **Swagger**: sayfayı yenile.
   - Beklenen: yeni `org-participant-controller` grubunda 1 endpoint
     (GET `/api/org/projects/{id}/participants`).
   - Temizlik (Workbench, bu sırayla):
     ```sql
     DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
     DELETE FROM imece.applications WHERE motivation = 'Test';
     UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 11.1: Kuruluş belge oluşturur

- Commit'ler (eskiden yeniye):
  - `4eb577b feat(certificate): add code lookup to certificate repository`
  - `ad660a6 feat(hours): add pending check and status total per application`
  - `b1817ea feat(certificate): add certificate code generator`
  - `c88aa8d chore(config): add public base url for certificate links`
  - `9940c6b feat(certificate): add certificate response`
  - `8d22b3e feat(certificate): add certificate creation to service`
  - `fe8efcf feat(certificate): add organization endpoint to issue certificates`
- Durum: ✅ Geçti
- Ön koşul: 10.4 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) ve P2 yayında, tarihleri
  2026-12-20.
- Not: Başvuru ve onay için proje bitmemiş olmalı, belge için bitmiş olmalı. Bu yüzden tarihler
  Workbench'te iki kez değiştiriliyor.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
Send-Json Patch 'http://localhost:8080/api/org/applications/A2/approve'
```
- Beklenen: üç kez `STATUS 201`, iki kez `STATUS 200`. `A1` (Elif, P1, onaylı), `A3` (Elif, P2,
  bekliyor), `A2` (Can, P1, onaylı). Dikkat: ikinci başvuru `A3`, üçüncüsü `A2`.
- Workbench'te:
  ```sql
  UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;
  ```
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=2 }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A2; workDate='2026-11-25'; hours=1 }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
Send-Json Patch 'http://localhost:8080/api/org/hours/H3/reject'
```
- Beklenen: üç kez `STATUS 201`, iki kez `STATUS 200`. `H1` (Elif, 3 saat, onaylı), `H2` (Elif,
  2 saat, bekliyor), `H3` (Can, 1 saat, reddedildi).

### Testler
1. **Proje bitmeden belge yok**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Proje bitmeden belge oluşturulamaz"}`
   - Şimdi projeyi bitir (Workbench):
     ```sql
     UPDATE imece.projects SET end_date = '2026-11-28' WHERE id = P1;
     ```
2. **Bekleyen saat varken belge yok**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bekleyen saat kaydı varken belge oluşturulamaz"}`
   - Sonra `H2`'yi onayla: `Send-Json Patch 'http://localhost:8080/api/org/hours/H2/approve'`
     (`STATUS 200`; saat onayı proje bitince de yapılabilir).
3. **Belge oluşur**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
   ```
   - Beklenen: `STATUS 201`.
     - `code` `IMC-` ile başlıyor ve ardından 6 karakter var. Bu karakterlerde `0`, `O`, `1`, `I` yok.
     - `totalHours` = `5.0` (3 + 2 onaylı saat).
     - `url` = `http://localhost:8080/certificates/` + kod.
     - `projectTitle`, `organizationName`, `volunteerName` ve `issuedAt` dolu.
   - Kodu `K1` olarak not et. Workbench kontrolü:
     `SELECT code, total_hours, issued_at FROM imece.certificates;` bir satır döner.
4. **Aynı başvuruya ikinci belge**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu başvuru için belge zaten oluşturuldu"}`
5. **Belgeden sonra saat girişi kapalı** (10.1 kuralı, gerçek belgeyle)
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-27'; hours=1 }
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Belge oluşturulduğu için saat girişi kapandı"}`
6. **Onaylı saati olmayan gönüllü** (Can'in tek kaydı reddedildi)
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A2/certificate'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Onaylı saati olmayan gönüllüye belge oluşturulamaz"}`
7. **Onaylı olmayan başvuru**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A3/certificate'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Sadece onaylı başvurulara belge oluşturulabilir"}`
8. **İptal edilmiş proje**
   ```sql
   UPDATE imece.projects SET status = 'CANCELLED' WHERE id = P1;
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A2/certificate'
   ```
   - Beklenen: `STATUS 409`, `{"message":"İptal edilmiş projeye belge oluşturulamaz"}`
   - Geri al: `UPDATE imece.projects SET status = 'PUBLISHED' WHERE id = P1;`
9. **Başka kuruluş ve gönüllü**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/applications/A2/certificate'
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
   ```
   - Beklenen: ilki `STATUS 404` `{"message":"Başvuru bulunamadı"}`, ikincisi `STATUS 403`
     `{"message":"Bu işlem için yetkiniz yok"}`.
10. **Swagger**: sayfayı yenile.
    - Beklenen: yeni `org-certificate-controller` grubunda 1 endpoint
      (POST `/api/org/applications/{id}/certificate`).
    - Temizlik (Workbench, bu sırayla; belge ve saatler başvuruya bağlı olduğu için önce onlar):
      ```sql
      DELETE c FROM imece.certificates c JOIN imece.applications a ON a.id = c.application_id WHERE a.motivation = 'Test';
      DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
      DELETE FROM imece.applications WHERE motivation = 'Test';
      UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
      ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9
- [x] Test 10

---

## 11.2: Gönüllü belgelerini görür, katılımcı listesinde belge kodu

- Commit'ler (eskiden yeniye):
  - `6af891e feat(certificate): add volunteer and project certificate lookups`
  - `7fd62c3 feat(certificate): add volunteer certificate list to service`
  - `fade770 feat(certificate): add volunteer certificate list endpoint`
  - `e9473fc feat(hours): show certificate code in participant list`
- Durum: ✅ Geçti (veri 11.1'den devralındı: Elif 5.0, Can 2.0 saat)
- Ön koşul: 11.1 testleri ve temizliği yapılmış olmalı. P1 (kontenjan 2) yayında, tarihleri 2026-12-20.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
Send-Json Patch 'http://localhost:8080/api/org/applications/A2/approve'
```
- Beklenen: iki kez `STATUS 201`, iki kez `STATUS 200`. `A1` (Elif, P1), `A2` (Can, P1).
- Workbench'te:
  ```sql
  UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;
  ```
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3 }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A2; workDate='2026-11-25'; hours=2 }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
Send-Json Patch 'http://localhost:8080/api/org/hours/H2/approve'
```
- Beklenen: iki kez `STATUS 201`, iki kez `STATUS 200`. `H1` (Elif, 3 saat), `H2` (Can, 2 saat).
- Projeyi bitir (Workbench):
  ```sql
  UPDATE imece.projects SET end_date = '2026-11-28' WHERE id = P1;
  ```
```powershell
Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
```
- Beklenen: `STATUS 201`. Kodu `K1` olarak not et. Can için henüz belge yok.

### Testler
1. **Katılımcı listesinde belge kodu**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   ```
   - Beklenen: `STATUS 200`, Elif'te `certificateCode` = `K1`, Can'de `certificateCode` = `null`.
     Saat toplamları 10.4'teki gibi (Elif `approvedHours` = `3.0`, Can `2.0`).
2. **Gönüllü belgelerini görür**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/certificates'
   ```
   - Beklenen: `STATUS 200`, 1 kayıt: `code` = `K1`, `totalHours` = `3.0`,
     `url` = `http://localhost:8080/certificates/K1`, `projectTitle`, `organizationName`,
     `projectStartDate`, `projectEndDate` (`2026-11-28`), `issuedAt` dolu.
3. **Belgesi olmayan gönüllü**
   ```powershell
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/certificates'
   ```
   - Beklenen: `STATUS 200`, `[]`.
4. **İkinci belge, herkes sadece kendisininkini görür**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/applications/A2/certificate'
   Send-Get 'http://localhost:8080/api/org/projects/P1/participants'
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/certificates'
   ```
   - Beklenen: belge `STATUS 201`, kodu `K2` olarak not et. Katılımcı listesinde Elif `K1`, Can
     `K2`. Can'in listesinde sadece `K2` var (`totalHours` = `2.0`); Elif'in `K1`'i yok.
5. **Kuruluş gönüllü belgelerini çekemez**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/certificates'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
6. **Swagger**: sayfayı yenile.
   - Beklenen: yeni `volunteer-certificate-controller` grubunda 1 endpoint
     (GET `/api/volunteer/certificates`). `org-participant-controller` yanıt şemasında
     `certificateCode` alanı var.
   - Temizlik (Workbench, bu sırayla):
     ```sql
     DELETE c FROM imece.certificates c JOIN imece.applications a ON a.id = c.application_id WHERE a.motivation = 'Test';
     DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
     DELETE FROM imece.applications WHERE motivation = 'Test';
     UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 11.3: Herkese açık belge sayfası ve QR

- Commit'ler (eskiden yeniye):
  - `dafda88 build: add zxing for certificate qr codes`
  - `251acca feat(certificate): add certificate lookup by code`
  - `aab02aa feat(certificate): add qr code service`
  - `145ac76 feat(certificate): add public certificate lookup to service`
  - `40b39ba feat(certificate): add public certificate page controller`
  - `f8ab461 feat(certificate): add certificate page template`
  - `87f13e8 feat(certificate): add certificate not found page`
- Durum: ✅ Geçti (test 3 telefonla QR okutma elle yapılmadı; test 6 için 5f1195f düzeltmesi gerekti)
- Ön koşul: 11.2 testleri ve temizliği yapılmış olmalı. ZXing yeni bir bağımlılık. IntelliJ'de sağdaki
  **Maven** panelini aç ve üstteki dönen oklar simgesine (**Reload All Maven Projects**) tıkla.
  Sonra uygulamayı yeniden başlat.

### Hazırlık
11.2'nin "Hazırlık" bölümünü aynen uygula: iki başvuru ve onaylar, tarihler, saatler ve onaylar,
projeyi bitirme, Elif için belge. Son komut `STATUS 201` döner; belge kodunu `K1` olarak not et.

### Testler
1. **Belge sayfası**: Tarayıcıda `http://localhost:8080/certificates/K1` adresini aç (`K1` yerine
   gerçek kod).
   - Beklenen:
     - "Katılım Belgesi" başlığı.
     - Elif'in adı soyadı.
     - Kuruluş adı `Yeşil Adım Derneği` ve P1'in başlığı.
     - Tarihler `20.11.2026 – 28.11.2026`.
     - `3,0 saat` (virgüllü).
     - Belge tarihi bugün, doğrulama kodu `K1`.
     - Sağ altta QR kod.
   - Sayfada e-posta adresi yok.
2. **Giriş gerekmez**: Tarayıcıda gizli pencere aç (Chrome: `Ctrl+Shift+N`) ve aynı adresi yapıştır.
   - Beklenen: sayfa aynen açılır; 401 hatası ya da giriş sayfası yok.
3. **QR doğru adresi taşır**: Telefonun kamerasını ekrandaki QR'a tut.
   - Beklenen: kamera `http://localhost:8080/certificates/K1` bağlantısını gösterir.
   - Bağlantıya dokunursan telefonda sayfa açılmaz. Bu normal: telefon kendi `localhost`'una gider.
     AWS'de `PUBLIC_BASE_URL` ortam değişkeni sunucunun adresi olunca telefonda da açılacak.
4. **Çok kez okutulabilir**: Sayfayı `F5` ile 3–4 kez yenile.
   - Beklenen: her seferinde aynı belge açılır. Workbench'te `SELECT COUNT(*) FROM imece.certificates;`
     sonucu hâlâ 1 (sayfa açmak yeni kayıt oluşturmaz).
5. **Yazdırma**: Sayfada **Yazdır** düğmesine bas (ya da `Ctrl+P`).
   - Beklenen: önizlemede gri arka plan ve **Yazdır** düğmesi yok; sadece belge çerçevesi ve QR var.
6. **Küçük harfli kod da bulunur**: Adresteki kodu küçük harfle yaz (ör. `imc-7f3k9q`).
   - Beklenen: aynı belge açılır. Sebep: MySQL'in varsayılan karşılaştırması büyük/küçük harfe
     duyarsız.
7. **Olmayan kod**: `http://localhost:8080/certificates/IMC-YOKYOK` adresini aç.
   - Beklenen: "Belge bulunamadı" sayfası ve içinde `IMC-YOKYOK`; JSON hata değil. Durum kodunu
     PowerShell'de kontrol et:
     ```powershell
     try { Invoke-WebRequest 'http://localhost:8080/certificates/IMC-YOKYOK' -UseBasicParsing } catch { [int]$_.Exception.Response.StatusCode }
     ```
     Beklenen çıktı: `404`.
8. **Adrese HTML yazılamaz**: `http://localhost:8080/certificates/%3Cb%3Ekalin` adresini aç.
   - Beklenen: "Belge bulunamadı" sayfasında kod alanında `<b>kalin` **düz yazı olarak** görünür;
     "kalin" kalın yazılmaz. Thymeleaf `th:text` içeriği kaçışlıyor (escape).
9. **Telefon genişliği**: Belge sayfasında `F12` tuşuna bas, açılan panelin sol üstündeki telefon-tablet
   simgesine (**Toggle device toolbar**) tıkla ve üstteki listeden **iPhone 12 Pro**'yu seç.
   - Beklenen: yatay kaydırma çubuğu yok; alt kısımda tarih/kod ve QR alt alta, ortalanmış.
   - Bitince aynı simgeye tekrar tıklayıp normal görünüme dön.
   - Temizlik: 11.2'nin temizlik satırlarını (dört satır) Workbench'te sırayla çalıştır.

### Sonuç
- [x] Test 1
- [x] Test 2
- [ ] Test 3 (telefon kamerası, elle)
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9

---

## 12.1: E-posta altyapısı ve hoş geldin e-postası

- Commit'ler (eskiden yeniye):
  - `3ab8139 chore(config): add brevo and reminder settings`
  - `6ba8ebb feat(mail): add brevo properties`
  - `96cd9bb feat(mail): enable async execution`
  - `7e940a3 feat(mail): add notification log repository`
  - `7bfecb0 feat(mail): add email message`
  - `96786e3 feat(mail): add email sender interface`
  - `d5fb9ca feat(mail): add brevo email sender`
  - `73c0022 feat(mail): add notification email template`
  - `fdc9637 feat(mail): add notification content`
  - `d9f5240 feat(mail): add notification service`
  - `9292a6e feat(mail): add user registered event`
  - `ad43b8e feat(auth): publish event after registration`
  - `e4cd322 feat(mail): send welcome email after registration`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; gelen kutusu ve Brevo paneli elle kontrol edildi.
- Ön koşul: Brevo hesabı açılmış, gönderen adresi doğrulanmış ve API anahtarı alınmış olmalı.
- **Uyarı:** Gerçek gönderim yaparken `@test.com` gibi sahte adreslere kayıt açma. Bu e-postalar
  geri döner ve çok sayıda geri dönen e-posta Brevo hesabının askıya alınmasına yol açabilir. Bu
  bölümde `ADRESIN` yerine kendi Gmail kullanıcı adını yaz (`@`'den önceki kısım). Gmail,
  `ADRESIN+gonullu@gmail.com` gibi adresleri senin gelen kutuna teslim eder.

### Testler
1. **Anahtar yokken e-posta gitmez.** IntelliJ'deki ortam değişkenlerinde `BREVO_API_KEY` henüz
   tanımlı değilken uygulamayı başlat.
   ```powershell
   Send-Register @{ fullName='Mail Siz'; email='mailsiz@test.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 201`. IntelliJ'in **Run** panelinde şu satır görünür:
     `E-mail not sent (Brevo disabled): type=WELCOME, to=mailsiz@test.com, subject=İmece'ye hoş geldiniz`
   - Workbench'te `SELECT * FROM imece.notification_logs;` boş döner.
2. **Gönüllüye hoş geldin e-postası.** Ortam değişkenlerine `BREVO_API_KEY` ve `BREVO_SENDER_EMAIL`
   değerlerini ekle (bkz. "Bana düşen adımlar") ve uygulamayı yeniden başlat.
   ```powershell
   Send-Register @{ fullName='Gönüllü Deneme'; email='ADRESIN+gonullu@gmail.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 201`. Yanıt hemen gelir, Brevo'yu beklemez.
   - Birkaç saniye içinde gelen kutunda "İmece'ye hoş geldiniz" konulu bir e-posta olur. İçinde
     "Merhaba Gönüllü Deneme," ve gönüllü metni ("Projeleri keşfedip başvurabilir...") yazar.
     Gelen kutusunda yoksa **Spam** klasörüne bak.
   - Workbench: `SELECT user_id, type, subject, status, sent_at FROM imece.notification_logs;`
     bir satır döner: `WELCOME`, `SENT`.
3. **Kuruluşa hoş geldin e-postası**
   ```powershell
   Send-Register @{ fullName='Kurulus Deneme'; email='ADRESIN+kurulus@gmail.com'; password='sifre1234'; city='İstanbul'; role='ORGANIZATION'; organizationName='Deneme Derneği'; organizationDescription='Test' }
   ```
   - Beklenen: `STATUS 201`. Gelen e-postada "\"Deneme Derneği\" adına kuruluş hesabınız oluşturuldu."
     ve "yönetici onayından sonra" cümlesi var. Log tablosunda ikinci `WELCOME` / `SENT` satırı.
4. **Başarısız kayıt e-posta göndermez**
   ```powershell
   Send-Register @{ fullName='Gönüllü Deneme'; email='ADRESIN+gonullu@gmail.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu e-posta zaten kayıtlı"}`. Yeni e-posta gelmez; log
     tablosunda hâlâ 2 satır var.
5. **Brevo hatası kaydedilir, kayıt yine başarılı.** Ortam değişkeninde `BREVO_API_KEY` değerini
   geçici olarak `yanlis-anahtar` yap ve uygulamayı yeniden başlat.
   ```powershell
   Send-Register @{ fullName='Hata Deneme'; email='ADRESIN+hata@gmail.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   ```
   - Beklenen: `STATUS 201` (hesap açıldı). **Run** panelinde `E-mail failed: type=WELCOME, ...`
     ile başlayan bir uyarı satırı var; sebep kısmında `401` geçer. API anahtarının kendisi bu satırda
     **görünmez**. Log tablosunda yeni satır: `WELCOME`, `FAILED`. E-posta gelmez.
   - Geri al: `BREVO_API_KEY`'e gerçek anahtarı geri yaz ve uygulamayı yeniden başlat.
6. **Brevo panelinde görünür**: Brevo'da sol menüden **Transactional** > **Logs** sayfasını aç
   (menü adı panel sürümüne göre **Transactional** > **Email** > **Logs** olabilir).
   - Beklenen: test 2 ve 3'teki iki gönderim listede **Delivered** (ya da **Sent**) durumunda görünür.
   - Temizlik (Workbench). `ADRESIN+gonullu` ve `ADRESIN+kurulus` hesaplarını **silme**; 12.2 ve 12.3'te
     kullanılacak.
     ```sql
     DELETE n FROM imece.notification_logs n JOIN imece.users u ON u.id = n.user_id WHERE u.email IN ('mailsiz@test.com', 'ADRESIN+hata@gmail.com');
     DELETE FROM imece.users WHERE email IN ('mailsiz@test.com', 'ADRESIN+hata@gmail.com');
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 12.2: Başvuru ve belge e-postaları

- Commit'ler (eskiden yeniye):
  - `d815592 feat(mail): add application submitted event`
  - `ea8385a feat(mail): add application decided event`
  - `4e48570 feat(mail): add certificate issued event`
  - `a043601 feat(application): publish events on apply and decisions`
  - `b676b6a feat(certificate): publish event when a certificate is issued`
  - `beeb486 feat(mail): send application and certificate emails`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; gelen kutusu ve Brevo paneli elle kontrol edildi.
- Ön koşul: 12.1 testleri yapılmış olmalı. `ADRESIN+gonullu@gmail.com` (gönüllü) ve
  `ADRESIN+kurulus@gmail.com` (Deneme Derneği, onay bekliyor) hesapları var. Brevo anahtarı ortam
  değişkeninde tanımlı.
- Bu bölümdeki bütün e-postalar gerçek adreslere gider; eski `@test.com` hesaplarını kullanma.

### Hazırlık
1. Admin olarak Deneme Derneği'ni onayla:
   ```powershell
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   Send-Get 'http://localhost:8080/api/admin/organizations?status=PENDING'
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/O1/approve'
   ```
   - `O1`: listedeki Deneme Derneği'nin `id`'si. Beklenen: `STATUS 200`, `status` = `APPROVED`.
2. Kuruluş olarak proje aç ve yayınla (`New-Project` fonksiyonu 8.2'deki gibi tanımlı olmalı):
   ```powershell
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='Mail Testi'; quota=5 })
   Send-Json Patch 'http://localhost:8080/api/org/projects/PM/publish'
   ```
   - Beklenen: `STATUS 201`, sonra `STATUS 200`. Projenin `id`'sini `PM` olarak not et.
3. İkinci gönüllüyü kaydet (bir hoş geldin e-postası daha gelir):
   ```powershell
   Send-Register @{ fullName='Gönüllü İki'; email='ADRESIN+gonullu2@gmail.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   ```

### Testler
1. **Başvuru: iki e-posta**
   ```powershell
   Send-Login @{ email='ADRESIN+gonullu@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PM; motivation='Test' }
   ```
   - Beklenen: `STATUS 201`. `B1` olarak not et. Gelen kutusunda iki e-posta:
     - "Başvurun alındı: Mail Testi" ("Deneme Derneği kuruluşunun "Mail Testi" projesine başvurun
       alındı."), `+gonullu` adresine.
     - "Yeni başvuru: Mail Testi" ("Gönüllü Deneme, "Mail Testi" projenize başvurdu."), `+kurulus`
       adresine. Gmail'de e-postayı aç ve "Kime" satırından adresi kontrol et.
   - Workbench: `SELECT u.email, n.type, n.status FROM imece.notification_logs n JOIN imece.users u ON u.id = n.user_id ORDER BY n.id DESC LIMIT 2;`
     iki satır, ikisi de `APPLICATION_RECEIVED` / `SENT`, farklı e-postalar.
2. **Geri çekip yeniden başvurma da bildirilir**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/B1/withdraw'
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PM; motivation='Test' }
   ```
   - Beklenen: `STATUS 200`, sonra `STATUS 201` (aynı `id`). Geri çekme e-posta göndermez; yeniden
     başvuru yine iki e-posta gönderir.
3. **Onay e-postası**
   ```powershell
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/B1/approve'
   ```
   - Beklenen: `STATUS 200`. "Başvurun onaylandı: Mail Testi" e-postası; içinde "Proje 20.12.2026
     tarihinde başlıyor" ve hatırlatma cümlesi.
4. **Nedenli red e-postası**
   ```powershell
   Send-Login @{ email='ADRESIN+gonullu2@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PM; motivation='Test' }
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/B2/reject' @{ reason='Kontenjan planı değişti' }
   ```
   - `B2`: ilk komutun yanıtındaki `id`. Beklenen: başvuruda iki e-posta (test 1 gibi, gönüllü adı
     "Gönüllü İki"). Redde "Başvurun sonuçlandı: Mail Testi" e-postası, içinde "bu sefer kabul edemedi"
     ve "Kuruluşun notu: Kontenjan planı değişti".
5. **Başarısız işlem e-posta göndermez**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/applications/B1/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu başvuru için karar zaten verildi"}`. Yeni e-posta gelmez;
     `SELECT COUNT(*) FROM imece.notification_logs;` sonucu değişmez.
6. **Belge e-postası.** Projeyi başlat, saat gir, onayla, projeyi bitir, belge oluştur:
   ```sql
   UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = PM;
   ```
   ```powershell
   Send-Login @{ email='ADRESIN+gonullu@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=B1; workDate='2026-11-25'; hours=2.5 }
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/hours/HM/approve'
   ```
   - `HM`: saat kaydının `id`'si. Saat girme ve onaylama e-posta göndermez.
   ```sql
   UPDATE imece.projects SET end_date = '2026-11-28' WHERE id = PM;
   ```
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/B1/certificate'
   ```
   - Beklenen: `STATUS 201`. "Katılım belgen hazır: Mail Testi" e-postası; içinde "2,5 saatlik
     katılımın", belge kodu ve yeşil **Belgeyi görüntüle** düğmesi.
   - Düğmeye bilgisayarda tıkla: 11.3'teki belge sayfası açılır.
7. **Log özeti**
   ```sql
   SELECT type, status, COUNT(*) FROM imece.notification_logs GROUP BY type, status;
   ```
   - Beklenen: `FAILED` satırı yok (12.1'in temizliğinden sonra). `APPLICATION_RECEIVED` 6,
     `APPLICATION_DECIDED` 2, `CERTIFICATE_READY` 1.
   - Temizlik (Workbench, bu sırayla). Hesaplar ve log kayıtları 12.3 ve 12.4 için kalıyor.
     ```sql
     DELETE c FROM imece.certificates c JOIN imece.applications a ON a.id = c.application_id WHERE a.project_id = PM;
     DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.project_id = PM;
     DELETE FROM imece.applications WHERE project_id = PM;
     DELETE FROM imece.projects WHERE id = PM;
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7

---

## 12.3: Kuruluş kararı ve proje iptali e-postaları

- Commit'ler (eskiden yeniye):
  - `7fccc33 feat(mail): add organization decided event`
  - `12c3475 feat(organization): publish event on admin decisions`
  - `4bc8b65 feat(application): add project applications lookup by statuses`
  - `a3e12e6 feat(mail): add project cancelled event`
  - `3694849 feat(project): publish event when a project is cancelled`
  - `510d6ad feat(mail): send organization decision and project cancellation emails`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; gelen kutusu ve Brevo paneli elle kontrol edildi.
- Ön koşul: 12.2 testleri ve temizliği yapılmış olmalı. `ADRESIN+gonullu`, `ADRESIN+gonullu2` ve
  `ADRESIN+kurulus` (Deneme Derneği, onaylı) hesapları var. `New-Project` fonksiyonu tanımlı.

### Testler
1. **Kuruluş onay e-postası**
   ```powershell
   Send-Register @{ fullName='Kurulus Iki'; email='ADRESIN+kurulus2@gmail.com'; password='sifre1234'; city='İstanbul'; role='ORGANIZATION'; organizationName='Onay Derneği'; organizationDescription='Test' }
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   Send-Get 'http://localhost:8080/api/admin/organizations?status=PENDING'
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/O2/approve'
   ```
   - `O2`: listedeki Onay Derneği'nin `id`'si. Beklenen: önce hoş geldin e-postası, onaydan sonra
     "Kuruluş hesabınız onaylandı" e-postası ("Onay Derneği" kuruluş hesabınız yönetici tarafından
     onaylandı... Artık proje oluşturup yayınlayabilir...).
2. **Kuruluş red e-postası (nedenli)**
   ```powershell
   Send-Register @{ fullName='Kurulus Uc'; email='ADRESIN+kurulus3@gmail.com'; password='sifre1234'; city='İstanbul'; role='ORGANIZATION'; organizationName='Red Derneği'; organizationDescription='Test' }
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   Send-Get 'http://localhost:8080/api/admin/organizations?status=PENDING'
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/O3/reject' @{ reason='Belgeler eksik' }
   ```
   - Beklenen: "Kuruluş başvurunuz sonuçlandı" e-postası; içinde "onaylanmadı" ve
     "Yöneticinin notu: Belgeler eksik".
3. **İkinci karar e-posta göndermez**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/organizations/O3/approve'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Bu kuruluş için karar zaten verildi"}`, yeni e-posta yok.
4. **Proje iptali: bekleyen ve onaylı gönüllüye e-posta**
   ```powershell
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='İptal Testi'; quota=5 })
   Send-Json Patch 'http://localhost:8080/api/org/projects/PI/publish'
   Send-Login @{ email='ADRESIN+gonullu@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PI; motivation='Test' }
   Send-Login @{ email='ADRESIN+gonullu2@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PI; motivation='Test' }
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/I2/approve'
   Send-Json Patch 'http://localhost:8080/api/org/projects/PI/cancel'
   ```
   - `PI`: projenin `id`'si. `I2`: ikinci başvurunun `id`'si. Başvuru ve onay e-postaları 12.2'deki
     gibi gelir.
   - Beklenen: iptal `STATUS 200`. İki "Proje iptal edildi: İptal Testi" e-postası, biri `+gonullu`
     (bekleyen), biri `+gonullu2` (onaylı) adresine. İçinde "Deneme Derneği, 20.12.2026 tarihinde
     başlayacak olan "İptal Testi" projesini iptal etti."
   - Workbench: `SELECT u.email, n.type, n.status FROM imece.notification_logs n JOIN imece.users u ON u.id = n.user_id WHERE n.type = 'PROJECT_CANCELLED';`
     iki satır, ikisi de `SENT`.
5. **Tekrar iptal e-posta göndermez**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/org/projects/PI/cancel'
   ```
   - Beklenen: `STATUS 409`, `{"message":"Proje zaten iptal edilmiş"}`, yeni e-posta yok.
6. **Geri çekmiş ve reddedilmiş gönüllüye iptal e-postası gitmez**
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='İptal Testi 2'; quota=5 })
   Send-Json Patch 'http://localhost:8080/api/org/projects/PJ/publish'
   Send-Login @{ email='ADRESIN+gonullu@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PJ; motivation='Test' }
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/J1/withdraw'
   Send-Login @{ email='ADRESIN+gonullu2@gmail.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PJ; motivation='Test' }
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/J2/reject'
   Send-Json Patch 'http://localhost:8080/api/org/projects/PJ/cancel'
   ```
   - `PJ`: ikinci projenin `id`'si; `J1`, `J2`: başvuruların `id`'leri.
   - Beklenen: iptal `STATUS 200`, ama "Proje iptal edildi: İptal Testi 2" e-postası **gelmez**.
     Test 4'teki sorgu hâlâ iki satır döner.
   - Temizlik (Workbench). Hesaplar 12.4 için kalıyor:
     ```sql
     DELETE a FROM imece.applications a JOIN imece.projects p ON p.id = a.project_id WHERE p.title IN ('İptal Testi', 'İptal Testi 2');
     DELETE FROM imece.projects WHERE title IN ('İptal Testi', 'İptal Testi 2');
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 12.4: Hatırlatma görevi

- Commit'ler (eskiden yeniye):
  - `33e065f feat(reminder): enable scheduling`
  - `31d7590 feat(reminder): add due reminder query`
  - `bc78194 feat(reminder): add reminder due event`
  - `bad75b6 feat(reminder): add reminder service`
  - `d476c77 feat(reminder): add daily reminder job`
  - `6fedcbc feat(mail): send project reminder emails`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; gelen kutusu ve Brevo paneli elle kontrol edildi.
- Ön koşul: 12.3 testleri ve temizliği yapılmış olmalı. `ADRESIN+gonullu`, `ADRESIN+gonullu2` ve
  `ADRESIN+kurulus` hesapları var, Brevo anahtarı tanımlı.
- Test için görev her dakika çalışacak. IntelliJ'de ortam değişkenlerine
  `REMINDER_CRON=0 * * * * *` ekle (altı alan: saniye, dakika, saat, gün, ay, haftanın günü; "her
  dakikanın 0. saniyesi") ve uygulamayı yeniden başlat.
  - Beklenen: **Run** panelinde her dakika başında
    `Reminder run for projects starting ...: 0 reminder(s)` satırı.

### Hazırlık
```powershell
$yarin = (Get-Date).AddDays(1).ToString('yyyy-MM-dd')
Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/org/projects' (New-Project @{ title='Hatırlatma Testi'; quota=5; startDate=$yarin; endDate=$yarin })
Send-Json Patch 'http://localhost:8080/api/org/projects/PR/publish'
Send-Login @{ email='ADRESIN+gonullu@gmail.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PR; motivation='Test' }
Send-Login @{ email='ADRESIN+gonullu2@gmail.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PR; motivation='Test' }
Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/R1/approve'
```
- `PR`: projenin `id`'si. `R1`: `+gonullu`'nun başvurusu (onaylanıyor). `R2`: `+gonullu2`'nin başvurusu
  (bekliyor). Başvuru ve onay e-postaları 12.2'deki gibi gelir.

### Testler
1. **Onaylı gönüllüye hatırlatma.** Bir sonraki dakika başını bekle.
   - Beklenen: **Run** panelinde `Reminder run for projects starting <yarının tarihi>: 1 reminder(s)`.
     `+gonullu` adresine "Yarın görüşüyoruz: Hatırlatma Testi" e-postası. İçinde yarının tarihi ve
     "Adres: Caddebostan Sahili, Kadıköy, İstanbul".
   - `+gonullu2` (bekleyen başvuru) hatırlatma almaz.
   - Workbench: `SELECT id, status, reminder_sent_at FROM imece.applications WHERE project_id = PR;`
     `R1` satırında `reminder_sent_at` dolu, `R2` satırında `NULL`.
2. **Aynı kişiye ikinci kez gitmez.** Bir dakika daha bekle.
   - Beklenen: `0 reminder(s)`, yeni e-posta yok.
3. **Geri çekip yeniden başvuran yeniden hatırlatılır**
   ```powershell
   Send-Login @{ email='ADRESIN+gonullu@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/volunteer/applications/R1/withdraw'
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=PR; motivation='Test' }
   Send-Login @{ email='ADRESIN+kurulus@gmail.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/R1/approve'
   ```
   - Beklenen: yeniden başvuruda `reminder_sent_at` `NULL` olur (9.1'deki `reopen`). Bir sonraki
     dakikada `1 reminder(s)` ve yeni bir hatırlatma e-postası.
4. **İptal edilmiş proje hatırlatılmaz**
   ```sql
   UPDATE imece.applications SET reminder_sent_at = NULL WHERE id = R1;
   UPDATE imece.projects SET status = 'CANCELLED' WHERE id = PR;
   ```
   - Beklenen: bir sonraki dakikada `0 reminder(s)`, e-posta yok.
   - Geri al: `UPDATE imece.projects SET status = 'PUBLISHED' WHERE id = PR;`
5. **Log kaydı**
   ```sql
   SELECT u.email, n.type, n.status FROM imece.notification_logs n JOIN imece.users u ON u.id = n.user_id WHERE n.type = 'REMINDER';
   ```
   - Beklenen: iki satır, ikisi de `+gonullu` / `REMINDER` / `SENT`. Not: test 4'ü geri aldıktan sonra
     `reminder_sent_at` hâlâ `NULL` olduğu için bir sonraki dakikada üçüncü hatırlatma gider; sorguyu
     geri almadan önce çalıştır ya da üç satırı normal kabul et.
6. **Normal zamanlamaya dönüş**: IntelliJ'de `REMINDER_CRON` ortam değişkenini sil ve uygulamayı
   yeniden başlat.
   - Beklenen: artık her dakika `Reminder run` satırı yazılmaz; görev her gün 09:00'da çalışır.
   - Temizlik (Workbench):
     ```sql
     DELETE FROM imece.applications WHERE project_id = PR;
     DELETE FROM imece.projects WHERE id = PR;
     ```
   - Faz 12 bittiyse test hesaplarını da silebilirsin (sıra önemli):
     ```sql
     DELETE n FROM imece.notification_logs n JOIN imece.users u ON u.id = n.user_id WHERE u.email LIKE 'ADRESIN+%';
     DELETE o FROM imece.organizations o JOIN imece.users u ON u.id = o.user_id WHERE u.email LIKE 'ADRESIN+%';
     DELETE FROM imece.users WHERE email LIKE 'ADRESIN+%';
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6

---

## 13.1: Ana sayfa istatistikleri

- Commit'ler (eskiden yeniye):
  - `dd034db feat(stats): add active user count by role`
  - `1735fb1 feat(stats): add active organization count by status`
  - `75a48e4 feat(stats): add platform-wide hour total`
  - `fc4387c feat(stats): add public stats response`
  - `338da73 feat(stats): add dashboard service with public stats`
  - `dce1cf4 feat(stats): add public stats endpoint`
- Durum: ✅ Geçti
- Ön koşul: Uygulama çalışıyor. Sayılar veritabanındaki duruma bağlı olduğu için beklenen değerler
  Workbench sorgularıyla hesaplanıyor.

### Testler
1. **Giriş yapmadan istatistik**
   ```powershell
   Invoke-RestMethod 'http://localhost:8080/api/stats' | ConvertTo-Json
   ```
   - Bu komut `Authorization` başlığı göndermez, yani ziyaretçi gibi sorar.
   - Beklenen: `volunteerCount`, `organizationCount`, `totalApprovedHours` alanları (hata yok).
   - Workbench'te karşılaştır; üç sonuç yanıttaki üç sayıyla aynı olmalı:
     ```sql
     SELECT COUNT(*) FROM imece.users WHERE role = 'VOLUNTEER' AND enabled = 1;
     SELECT COUNT(*) FROM imece.organizations o JOIN imece.users u ON u.id = o.user_id WHERE o.status = 'APPROVED' AND u.enabled = 1;
     SELECT COALESCE(SUM(hours), 0) FROM imece.hour_logs WHERE status = 'APPROVED';
     ```
   - Saat kaydı yoksa `totalApprovedHours` = `0` (`null` değil).
2. **Yeni gönüllü sayıya eklenir, pasif gönüllü çıkar**
   ```powershell
   Send-Register @{ fullName='Sayim Deneme'; email='sayim@test.com'; password='sifre1234'; city='İstanbul'; role='VOLUNTEER' }
   Invoke-RestMethod 'http://localhost:8080/api/stats' | ConvertTo-Json
   ```
   - Beklenen: `volunteerCount` test 1'dekinden 1 fazla. (Brevo anahtarı tanımlıysa bu sahte adrese
     e-posta gitmesin diye testi anahtarsız çalıştır ya da adresi `ADRESIN+sayim@gmail.com` yap.)
   ```sql
   UPDATE imece.users SET enabled = 0 WHERE email = 'sayim@test.com';
   ```
   ```powershell
   Invoke-RestMethod 'http://localhost:8080/api/stats' | ConvertTo-Json
   ```
   - Beklenen: `volunteerCount` yine test 1'deki değer.
3. **Onay bekleyen ve reddedilen kuruluş sayılmaz**: Yanıttaki `organizationCount` ile şu sorguyu
   karşılaştır:
   ```sql
   SELECT status, COUNT(*) FROM imece.organizations GROUP BY status;
   ```
   - Beklenen: `organizationCount` sadece `APPROVED` satırındaki sayıya eşit (pasif hesabı yoksa).
4. **Swagger**: sayfayı yenile.
   - Beklenen: yeni `stats-controller` grubunda 1 endpoint (GET `/api/stats`).
   - Temizlik: `DELETE FROM imece.users WHERE email = 'sayim@test.com';`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4

---

## 13.2: Gönüllü özeti

- Commit'ler (eskiden yeniye):
  - `6d4beb1 feat(stats): add volunteer application count`
  - `2e8306a feat(stats): add volunteer hour total`
  - `14bbfc0 feat(stats): add volunteer certificate count`
  - `4b1289e feat(stats): add volunteer dashboard response`
  - `e2c1a3f feat(stats): add volunteer dashboard to service`
  - `ba9dce7 feat(stats): add volunteer dashboard endpoint`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; Swagger maddesi arayüzden değil `/v3/api-docs` çıktısından doğrulandı.
- Ön koşul: 11.2 sonrası temizlik yapılmış olmalı (Elif ve Can'in başvurusu yok). P1 ve P2 yayında,
  tarihleri 2026-12-20. **Brevo anahtarını tanımlamadan çalıştır**: `@test.com` adreslerine e-posta
  gitmesin.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P2; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
```
- `A1`: Elif'in P1 başvurusu (onaylanıyor). P2 başvurusu bekliyor.
- Workbench: `UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;`
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=2 }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
Send-Login @{ email='elif@test.com'; password='sifre1234' }
```
- `H1`: 3 saatlik kayıt (onaylı). 2 saatlik kayıt bekliyor.

### Testler
1. **Özet**
   ```powershell
   Send-Get 'http://localhost:8080/api/volunteer/dashboard'
   ```
   - Beklenen: `STATUS 200`, `pendingApplications` = 1, `approvedApplications` = 1,
     `approvedHours` = `3.0`, `pendingHours` = `2.0`, `certificateCount` = 0.
2. **Saat onayı ve belgeden sonra**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/hours/H2/approve'
   ```
   - `H2`: 2 saatlik kaydın `id`'si.
   - Workbench: `UPDATE imece.projects SET end_date = '2026-11-28' WHERE id = P1;`
   ```powershell
   Send-Json Post 'http://localhost:8080/api/org/applications/A1/certificate'
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/dashboard'
   ```
   - Beklenen: belge `STATUS 201`. Özette `approvedHours` = `5.0`, `pendingHours` = `0`,
     `certificateCount` = 1. Başvuru sayıları aynı.
3. **Hiç kaydı olmayan gönüllü**
   ```powershell
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/dashboard'
   ```
   - Beklenen: bütün sayılar 0; saatler `null` değil `0`. Elif'in sayıları Can'e görünmez.
4. **Kuruluş göremez**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/volunteer/dashboard'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
5. **Swagger**: `volunteer-dashboard-controller` grubunda 1 endpoint (GET `/api/volunteer/dashboard`).
   - Temizlik (Workbench, bu sırayla):
     ```sql
     DELETE c FROM imece.certificates c JOIN imece.applications a ON a.id = c.application_id WHERE a.motivation = 'Test';
     DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
     DELETE FROM imece.applications WHERE motivation = 'Test';
     UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5

---

## 13.3: Kuruluş özeti

- Commit'ler (eskiden yeniye):
  - `269927c feat(stats): add organization project count`
  - `177d9a6 feat(stats): add organization application count`
  - `56f0845 feat(stats): add organization hour count and total`
  - `9fe8150 feat(stats): add organization certificate count`
  - `7be1616 feat(stats): add organization dashboard response`
  - `c698716 feat(stats): add organization dashboard to service`
  - `10a695b feat(stats): add organization dashboard endpoint`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; Swagger maddesi arayüzden değil `/v3/api-docs` çıktısından doğrulandı.
- Ön koşul: 13.2 temizliği yapılmış olmalı. Brevo anahtarı tanımsız.

### Hazırlık
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/applications/A1/approve'
```
- `A1`: Elif'in başvurusu (onaylanıyor). Can'in başvurusu bekliyor.
- Workbench: `UPDATE imece.projects SET start_date = '2026-11-20', end_date = '2026-12-20' WHERE id = P1;`
```powershell
Send-Login @{ email='elif@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-25'; hours=3 }
Send-Json Post 'http://localhost:8080/api/volunteer/hours' @{ applicationId=A1; workDate='2026-11-26'; hours=2 }
Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
Send-Json Patch 'http://localhost:8080/api/org/hours/H1/approve'
```
- `H1`: 3 saatlik kayıt. 2 saatlik kayıt bekliyor.

### Testler
1. **Özet**
   ```powershell
   Send-Get 'http://localhost:8080/api/org/dashboard'
   ```
   - Beklenen: `STATUS 200`, `pendingApplications` = 1, `approvedApplications` = 1,
     `pendingHourLogs` = 1, `approvedHours` = `3.0`, `certificatesIssued` = 0.
   - Proje sayılarını Workbench'le karşılaştır:
     ```sql
     SELECT p.status, COUNT(*) FROM imece.projects p
     JOIN imece.organizations o ON o.id = p.organization_id
     JOIN imece.users u ON u.id = o.user_id
     WHERE u.email = 'yesiladim@test.com' GROUP BY p.status;
     ```
     `draftProjects`, `publishedProjects`, `cancelledProjects` bu satırlarla aynı (olmayan durum 0).
2. **Başka kuruluşun sayıları karışmaz**
   ```powershell
   Send-Login @{ email='mavipati@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/dashboard'
   ```
   - Beklenen: `STATUS 200`; başvuru, saat ve belge sayıları 0, `approvedHours` = `0`. Yeşil Adım'ın
     sayıları burada görünmez.
3. **Gönüllü göremez**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/org/dashboard'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
4. **Swagger**: `org-dashboard-controller` grubunda 1 endpoint (GET `/api/org/dashboard`).
   - Temizlik (Workbench, bu sırayla):
     ```sql
     DELETE h FROM imece.hour_logs h JOIN imece.applications a ON a.id = h.application_id WHERE a.motivation = 'Test';
     DELETE FROM imece.applications WHERE motivation = 'Test';
     UPDATE imece.projects SET start_date = '2026-12-20', end_date = '2026-12-20' WHERE id = P1;
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4

---

## 13.4: Admin özeti

- Commit'ler (eskiden yeniye):
  - `d43d0b4 feat(stats): add disabled user count`
  - `c1a7f12 feat(stats): add project count by status`
  - `e1b9674 feat(stats): add admin dashboard response`
  - `9199430 feat(stats): add admin dashboard to service`
  - `a4f861b feat(stats): add admin dashboard endpoint`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; Swagger maddesi arayüzden değil `/v3/api-docs` çıktısından doğrulandı.
- Ön koşul: Uygulama çalışıyor. Sayılar veritabanının o anki durumuna bağlı; beklenenler
  Workbench'le hesaplanıyor.

### Testler
1. **Özet ve karşılaştırma**
   ```powershell
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   Send-Get 'http://localhost:8080/api/admin/dashboard'
   ```
   - Beklenen: `STATUS 200` ve yedi alan. Workbench'teki sonuçlarla aynı olmalı:
     ```sql
     SELECT role, enabled, COUNT(*) FROM imece.users GROUP BY role, enabled;
     SELECT COUNT(*) FROM imece.organizations o JOIN imece.users u ON u.id = o.user_id WHERE o.status = 'PENDING' AND u.enabled = 1;
     SELECT COUNT(*) FROM imece.projects WHERE status = 'PUBLISHED';
     SELECT COALESCE(SUM(hours), 0) FROM imece.hour_logs WHERE status = 'APPROVED';
     SELECT COUNT(*) FROM imece.certificates;
     ```
     - `volunteerCount`: `VOLUNTEER` / `enabled = 1` satırı.
     - `organizationCount`: `ORGANIZATION` / `enabled = 1` satırı.
     - `disabledUsers`: `enabled = 0` satırlarının toplamı (yoksa 0).
     - Diğerleri sırasıyla kalan dört sorgu.
2. **Değişiklik yansır**: Yeni bir kuruluş kaydet (Brevo anahtarı tanımsızken):
   ```powershell
   Send-Register @{ fullName='Ozet Deneme'; email='ozet@test.com'; password='sifre1234'; city='İstanbul'; role='ORGANIZATION'; organizationName='Özet Derneği'; organizationDescription='Test' }
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   Send-Get 'http://localhost:8080/api/admin/dashboard'
   ```
   - Beklenen: `organizationCount` ve `pendingOrganizations` birer artmış.
   ```sql
   UPDATE imece.users SET enabled = 0 WHERE email = 'ozet@test.com';
   ```
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/dashboard'
   ```
   - Beklenen: `organizationCount` ve `pendingOrganizations` eski değerinde, `disabledUsers` bir artmış.
3. **Kuruluş ve gönüllü göremez**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/admin/dashboard'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
4. **Swagger**: `admin-dashboard-controller` grubunda 1 endpoint (GET `/api/admin/dashboard`).
   - Temizlik (Workbench, bu sırayla):
     ```sql
     DELETE o FROM imece.organizations o JOIN imece.users u ON u.id = o.user_id WHERE u.email = 'ozet@test.com';
     DELETE FROM imece.users WHERE email = 'ozet@test.com';
     ```

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4

---

## 14.1: Admin kullanıcı listesi

- Commit'ler (eskiden yeniye):
  - `c6e19f2 feat(admin): add organization lookup by user ids`
  - `1edd0d6 feat(admin): add user list queries`
  - `024f822 feat(admin): add admin user response`
  - `41b65af feat(admin): add user list to service`
  - `3aa46a3 feat(admin): add user list endpoint`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; Swagger maddesi arayüzden değil `/v3/api-docs` çıktısından doğrulandı.
- Ön koşul: Uygulama çalışıyor; elif, can, yesiladim, mavipati ve admin hesapları var.

### Testler
1. **Tüm kullanıcılar**
   ```powershell
   Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
   Send-Get 'http://localhost:8080/api/admin/users'
   ```
   - Beklenen: `STATUS 200`, en yeni kayıt en üstte. Her satırda `enabled` ve `createdAt` var;
     `passwordHash` **yok**.
   - `yesiladim@test.com` satırında `organizationName` = `Yeşil Adım Derneği`,
     `organizationStatus` = `APPROVED`; `mavipati@test.com` satırında `REJECTED`.
   - Gönüllülerde ve admin'de `organizationName` ve `organizationStatus` = `null`.
   - Satır sayısı Workbench'teki `SELECT COUNT(*) FROM imece.users;` ile aynı.
2. **Rol filtresi**
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/users?role=ORGANIZATION'
   Send-Get 'http://localhost:8080/api/admin/users?role=VOLUNTEER'
   Send-Get 'http://localhost:8080/api/admin/users?role=YANLIS'
   ```
   - Beklenen: ilki sadece kuruluşlar, ikincisi sadece gönüllüler (`STATUS 200`). Üçüncüsü
     `STATUS 400`, `{"message":"Geçersiz istek"}`.
3. **Pasif kullanıcı listede görünür**
   ```sql
   UPDATE imece.users SET enabled = 0 WHERE email = 'can@test.com';
   ```
   ```powershell
   Send-Get 'http://localhost:8080/api/admin/users?role=VOLUNTEER'
   ```
   - Beklenen: Can'in satırında `enabled` = `false` (silinmez, listede kalır).
   - Geri al: `UPDATE imece.users SET enabled = 1 WHERE email = 'can@test.com';`
4. **Admin dışındakiler göremez**
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Get 'http://localhost:8080/api/admin/users'
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
5. **Swagger**: `admin-user-controller` grubunda 1 endpoint (GET `/api/admin/users`, `role` parametresi
   açılır listede `VOLUNTEER`, `ORGANIZATION`, `ADMIN`).

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5

---

## 14.2: Kullanıcıyı aktif/pasif yapma

- Commit'ler (eskiden yeniye):
  - `1fc87d6 feat(admin): add user enabled request`
  - `af0b176 feat(admin): add account activation toggle to service`
  - `584162f feat(admin): add account activation endpoint`
  - `77bda72 feat(project): hide projects of deactivated organizations`
  - `e8a2f5c feat(mail): skip emails to deactivated users`
- Durum: ✅ Geçti
- Not: 3 Aralık 2026'da API çağrıları ve yerel MySQL ile çalıştırıldı; Swagger maddesi arayüzden değil `/v3/api-docs` çıktısından doğrulandı.
- Ön koşul: 14.1 testleri yapılmış olmalı. P1 yayında, tarihi 2026-12-20. Brevo anahtarı tanımsız.

### Hazırlık
```powershell
Send-Login @{ email='can@test.com'; password='sifre1234' }
Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
$canToken = $global:token
Send-Login @{ email='admin@imece.local'; password='ADMIN_SIFREN' }
$adminToken = $global:token
Send-Get 'http://localhost:8080/api/admin/users'
```
- Beklenen: başvuru `STATUS 201`; `id`'sini `AC` olarak not et. Kullanıcı listesinden şu `id`'leri not
  et: `UC` (can@test.com), `UY` (yesiladim@test.com), `UA` (admin@imece.local).

### Testler
1. **Gönüllüyü pasife al**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/users/UC/enabled' @{ enabled=$false }
   ```
   - Beklenen: `STATUS 200`, `enabled` = `false`, `email` = `can@test.com`.
2. **Pasif kullanıcının eski token'ı hemen geçersiz**
   ```powershell
   $global:token = $canToken
   Send-Get 'http://localhost:8080/api/volunteer/applications'
   ```
   - Beklenen: `STATUS 401` (token'ın süresi dolmadı ama hesap pasif).
3. **Pasif kullanıcı giriş yapamaz**
   ```powershell
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   ```
   - Beklenen: `STATUS 403`, `{"message":"Hesabınız pasif durumda"}`
4. **Pasif kullanıcıya e-posta gitmez.** Kuruluş Can'in başvurusunu reddetsin:
   ```powershell
   Send-Login @{ email='yesiladim@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/org/applications/AC/reject'
   ```
   - Beklenen: `STATUS 200` (iş yine yapılır). IntelliJ **Run** panelinde
     `E-mail not sent (recipient deactivated): type=APPLICATION_DECIDED, userId=UC` satırı.
5. **Yeniden aktif etme**
   ```powershell
   $global:token = $adminToken
   Send-Json Patch 'http://localhost:8080/api/admin/users/UC/enabled' @{ enabled=$true }
   Send-Login @{ email='can@test.com'; password='sifre1234' }
   ```
   - Beklenen: `STATUS 200`, `enabled` = `true`; giriş `STATUS 200` ve yeni token.
6. **Admin hesabı değiştirilemez, hatalı istekler**
   ```powershell
   $global:token = $adminToken
   Send-Json Patch 'http://localhost:8080/api/admin/users/UA/enabled' @{ enabled=$false }
   Send-Json Patch 'http://localhost:8080/api/admin/users/999999/enabled' @{ enabled=$false }
   Send-Json Patch 'http://localhost:8080/api/admin/users/UC/enabled' @{ aktif=$false }
   ```
   - Beklenen: sırayla `STATUS 409` `{"message":"Yönetici hesabı pasife alınamaz"}`, `STATUS 404`
     `{"message":"Kullanıcı bulunamadı"}`, `STATUS 400`
     `{"message":"enabled: Aktiflik durumu belirtilmelidir"}`.
7. **Pasif kuruluşun projeleri gizlenir**
   ```powershell
   Send-Json Patch 'http://localhost:8080/api/admin/users/UY/enabled' @{ enabled=$false }
   Send-Get 'http://localhost:8080/api/projects'
   Send-Get 'http://localhost:8080/api/projects/P1'
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Post 'http://localhost:8080/api/volunteer/applications' @{ projectId=P1; motivation='Test' }
   ```
   - Beklenen: listede Yeşil Adım'ın projeleri yok; detay `STATUS 404` `{"message":"Proje bulunamadı"}`;
     başvuru `STATUS 404` `{"message":"Proje bulunamadı"}`.
   - Veriler silinmedi: Workbench'te `SELECT id, title, status FROM imece.projects WHERE id = P1;` satır
     hâlâ `PUBLISHED`.
   - Geri al:
     ```powershell
     $global:token = $adminToken
     Send-Json Patch 'http://localhost:8080/api/admin/users/UY/enabled' @{ enabled=$true }
     Send-Get 'http://localhost:8080/api/projects/P1'
     ```
     Beklenen: proje detayı yine `STATUS 200`.
8. **Admin dışındakiler kullanamaz**
   ```powershell
   Send-Login @{ email='elif@test.com'; password='sifre1234' }
   Send-Json Patch 'http://localhost:8080/api/admin/users/UC/enabled' @{ enabled=$false }
   ```
   - Beklenen: `STATUS 403`, `{"message":"Bu işlem için yetkiniz yok"}`
9. **Swagger**: `admin-user-controller` grubunda 2 endpoint (GET `/api/admin/users`, PATCH
   `/api/admin/users/{id}/enabled`).
   - Temizlik (Workbench): `DELETE FROM imece.applications WHERE motivation = 'Test';`

### Sonuç
- [x] Test 1
- [x] Test 2
- [x] Test 3
- [x] Test 4
- [x] Test 5
- [x] Test 6
- [x] Test 7
- [x] Test 8
- [x] Test 9

## 15: Profil, şifre değiştirme ve şifremi unuttum

Hazırlık: yerel veritabanında `notification_logs.type` bir MySQL ENUM sütunudur ve `ddl-auto: update`
yeni değeri eklemez. Bir kez Workbench'te çalıştır:

```sql
ALTER TABLE imece.notification_logs MODIFY type ENUM('APPLICATION_DECIDED','APPLICATION_RECEIVED',
  'CERTIFICATE_READY','ORG_DECIDED','PROJECT_CANCELLED','REMINDER','WELCOME','PASSWORD_RESET') NOT NULL;
```

1. **Profil güncelleme**: giriş yap, sağ üstte adına tıkla. Ad soyad ve şehri değiştirip **Kaydet**.
   - Beklenen: "Profilin güncellendi" bildirimi, üstteki ad değişir. E-posta alanı kapalıdır.
2. **Yanlış mevcut şifre**: Hesabım sayfasında yanlış mevcut şifreyle **Şifreyi değiştir**.
   - Beklenen: "Mevcut şifre hatalı", oturum açık kalır.
3. **Şifre değiştirme**: iki farklı tarayıcıda giriş yap, birinde şifreyi değiştir.
   - Beklenen: değiştiren tarayıcı açık kalır; diğeri ilk istekte giriş sayfasına döner.
4. **Şifremi unuttum**: giriş sayfasında **Şifremi unuttum**, kayıtlı bir e-posta yaz.
   - Beklenen: genel onay mesajı ve Brevo açıksa "Şifre sıfırlama bağlantın" e-postası.
5. **Kayıtsız adres**: aynı formu kayıtlı olmayan bir adresle gönder.
   - Beklenen: 4. adımla aynı mesaj, e-posta gitmez.
6. **Sıfırlama**: e-postadaki bağlantıyı aç, yeni şifre belirle.
   - Beklenen: giriş sayfasında "Şifren güncellendi"; yeni şifre çalışır, eskisi çalışmaz.
7. **Bağlantı tek kullanımlık**: aynı bağlantıyı tekrar kullan.
   - Beklenen: "Sıfırlama bağlantısı geçersiz ya da süresi dolmuş".
8. **Tekrar isteme sınırı**: 5 dakika içinde ikinci kez bağlantı iste.
   - Beklenen: aynı onay mesajı, yeni e-posta gitmez.

### Sonuç
- [ ] Test 1
- [ ] Test 2
- [ ] Test 3
- [ ] Test 4
- [ ] Test 5
- [ ] Test 6
- [ ] Test 7
- [ ] Test 8

## 16: Ana sayfada belge doğrulama

1. Ana sayfada **Belge doğrula** alanına geçerli bir belge kodu yaz, **Doğrula**.
   - Beklenen: yeni sekmede belge sayfası açılır.
2. Aynı kodu küçük harfle ve `IMC-` olmadan yaz.
   - Beklenen: aynı belge açılır.
3. `abc` yaz.
   - Beklenen: sayfadan ayrılmadan biçim uyarısı; yazmaya devam edince uyarı kaybolur.
4. Biçimi doğru ama kayıtlı olmayan bir kod yaz, örneğin `IMC-222222`.
   - Beklenen: yeni sekmede "belge bulunamadı" sayfası.
5. Pencereyi daralt.
   - Beklenen: açıklama ve form alt alta geçer, taşma olmaz.

### Sonuç
- [ ] Test 1
- [ ] Test 2
- [ ] Test 3
- [ ] Test 4
- [ ] Test 5
