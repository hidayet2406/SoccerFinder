# SoccerFinder Admin Paneli — Sistem Gereksinimleri (SRS)

**Sürüm:** 1.1  
**Tarih:** 22 Aralık 2026  
**Proje:** SoccerFinder  
**Belge dili:** Türkçe  
**Durum:** Geliştirme için ürün gereksinimi taslağı

## 1. Amaç ve kapsam

Bu belge, SoccerFinder için yönetici panelinin işlevlerini, kullanıcı arayüzünü, yetki modelini ve kabul koşullarını tanımlar. Geliştirici bu dokümanı uygulama ve test işi için kullanabilir. Panel, mevcut Next.js ve Supabase tabanlı uygulamanın yönetim yüzü olacaktır.

İlk sürümde yönetici; kullanıcı profillerini, futbol oyunlarını, oyuna katılma isteklerini, saha kayıtlarını, kaleci ilanlarını, kullanıcı değerlendirmelerini ve sistem bildirimlerini tek yerden izleyip yönetebilmelidir. Rezervasyon yönetimi sonraki aşama için planlanmıştır ve MVP'de yapılmayacaktır. Normal kullanıcıların mevcut uygulama akışları çalışmaya devam etmelidir.

### 1.1 Mevcut ürün bağlamı

Uygulamada ana sayfada oyun keşfi/oluşturma ve katılım; profil ekranında kendi oyunları, başvurular ve rezervasyonlar; saha/rezervasyon sayfaları; kaleci ilanları; profil değerlendirme yıldızları bulunur. Profil beceri seviyesi amatör, orta veya profesyonel olarak tutulur. Uygulama dili Azerbaycanca, İngilizce ve Rusçadır. Yönetim paneli aynı ürün dili ve görsel sistemi ile uyumlu olmalıdır.

Mevcut veritabanında `profiles`, `matches`, `match_requests`, `pitches`, `reservations`, `goalkeeper_listings`, `goalkeeper_bookings`, `notifications` ve değerlendirme tabloları bulunur. Panelde gösterilecek her ölçümün kaynağı bu tablolardan doğrulanmalıdır. Uygulamada ödeme/cüzdan altyapısı yoktur; fiyat alanları bilgilendirme amaçlıdır.

### 1.2 Hedefler

- Operasyon verilerini tek panelde bulmak, aramak, filtrelemek ve yönetmek.
- Kullanıcı bildirimi veya kayıt silme gibi işlemleri kontrollü ve izlenebilir yapmak.
- Hatalı, spam veya kurallara aykırı içerikleri hızlıca gizlemek ya da incelemeye almak.
- Yetkisiz kişilerin panel verilerine ve yönetim işlemlerine erişmesini engellemek.
- Masaüstünde verimli tablo kullanımı, telefonda kullanılabilir dar ekran deneyimi sunmak.

### 1.3 Kapsam dışı

- Kullanıcılardan ödeme alma, cüzdan, para iadesi veya komisyon yönetimi.
- Saha sağlayıcıları için otomatik faturalama ve sözleşme akışı.
- Canlı sohbet, çağrı merkezi entegrasyonu veya gelişmiş CRM.
- Mobil uygulama geliştirme. Bu kapsam web uygulamasındaki admin panelidir.
- Admin panelinden doğrudan Google/Supabase kimlik sağlayıcı ayarlarını değiştirme.
- Saha ve kaleci rezervasyonlarını yönetme; bu modüller gelecek planı olarak bırakılmıştır.

## 2. Kullanıcılar ve yetki modeli

### 2.1 Önerilen roller

| Rol | Yetkiler |
| --- | --- |
| Admin | İlk sürümde tek admin hesabı; kullanıcı, oyun, başvuru, saha, kaleci ilanı, değerlendirme ve denetim modüllerine erişim |
| Ek roller (gelecek) | Moderatör, destek ve salt okunur analist rolleri ileride gerekirse eklenebilir |

MVP tek ve sabit admin hesabıyla başlar. Çoklu admin ve farklı yetki seviyeleri sonraki aşamaya bırakılır. Kullanıcı arayüzünde bir düğmeyi gizlemek yetkilendirme sayılmaz; her veri okuma/yazma isteği sunucu tarafında doğrulanmalıdır.

### 2.2 Güvenli yönetici tanımı

Admin hesabı veritabanında tutulmamalıdır. Giriş e-postası ve parola özeti sunucudaki ortam değişkenlerinden okunmalıdır; örnek adlar `ADMIN_EMAIL` ve `ADMIN_PASSWORD_HASH` olabilir. Parolayı düz metinle saklamak yerine güçlü parola hash'i kullanılmalı, karşılaştırma güvenli biçimde sunucuda yapılmalıdır. `.env.local` yerel geliştirme içindir ve Git'e eklenmemelidir. Canlı ortamda aynı değerler hosting sağlayıcısının gizli ortam değişkenleri olarak tanımlanmalıdır. Başarılı giriş sonrası HttpOnly, canlıda Secure, SameSite korumalı ve süresi sınırlı oturum çerezi kullanılmalıdır. Oturum imza anahtarı da sunucu ortam değişkeninde tutulmalıdır. Tek admin için veritabanında admin kullanıcı tablosu gerekmez. Denetim kaydında aktör olarak yapılandırılmış admin e-postası veya sabit admin kimliği yazılabilir. Servis rol anahtarı istemciye gönderilmemelidir.

## 3. Navigasyon ve ekran mimarisi

### 3.1 Ana menü

Sol menü veya mobil çekmece şu sırayı izlemelidir:

1. Genel Bakış
2. Kullanıcılar
3. Oyunlar
4. Katılım İstekleri
5. Sahalar
6. Kaleci İlanları
7. Değerlendirmeler
8. Bildirimler
9. Denetim Kayıtları
10. Ayarlar

Menü üst kısmında SoccerFinder logosu ve “Yönetim” etiketi; alt kısmında oturum açan yöneticinin adı/rolü, tema ve çıkış eylemi görünür. Ana uygulamaya dönmek için home simgeli kısayol bulunur.

### 3.2 Genel ekran düzeni

- Masaüstü: sabit veya daraltılabilir sol menü; üst çubukta sayfa başlığı, ekmek kırıntısı, global arama ve profil menüsü; içerikte kartlar ve tablolar.
- Tablet: daraltılmış menü, tablolar yatay kaydırılabilir veya satır kartına dönüşebilir.
- Telefon: menü çekmecesi; filtreler açılır panelde; tablolar kart listesine dönüşür; kritik eylemler kolay erişilir ve yanlışlıkla dokunmaya karşı ayrıştırılır.
- Tüm sayfalarda yükleniyor, boş sonuç, hata, yetkisiz erişim ve başarı durumları tasarlanmalıdır.
- Silme, hesabı askıya alma ve içeriği gizleme gibi geri etkisi olan eylemler onay penceresi ve sonuç bildirimi göstermelidir.

### 3.3 Görsel dil

Mevcut uygulamadaki açık/koyu tema, yüzey kartları, yumuşak gri alanlar, ince kenarlıklar, koyu metin ve zümrüt/yeşil vurgu kullanılmalıdır. Renk, durumun tek göstergesi olmamalı; metin etiketi ve mümkünse ikon eklenmelidir. Birincil eylem yeşil, ikincil eylem nötr, tehlikeli eylem kırmızı olmalıdır. Form alanları, odak halkası ve hata mesajı iPhone Safari dahil küçük ekranda açıkça görünmelidir.

## 4. İşlevsel gereksinimler

Öncelik: **P0** = ilk sürüm için zorunlu, **P1** = önemli, **P2** = sonraki iyileştirme.

### 4.1 Oturum ve erişim

- **FR-AUTH-01 (P0):** `/admin` ve alt sayfaları yalnızca geçerli admin oturumu olan kullanıcıya açılmalıdır.
- **FR-AUTH-02 (P0):** Yetkisiz kullanıcı giriş sayfasına veya erişim reddedildi ekranına yönlendirilmelidir; hassas veri API cevabında dönmemelidir.
- **FR-AUTH-03 (P0):** Her API/Server Action, admin oturumunu sunucu tarafında kontrol etmelidir. Veritabanına erişim yalnızca güvenilir sunucu kodundan yapılmalı; gerekli RLS politikaları ve servis yetkisi güvenli biçimde sınırlandırılmalıdır.
- **FR-AUTH-04 (P0):** Oturum kapandığında admin ekranı ve önbelleklenmiş hassas veriler temizlenmelidir.
- **FR-AUTH-05 (P0):** MVP'de tek admin hesabı ortam değişkenleriyle yapılandırılmalıdır. Parola düz metin tutulmamalı; hash ve sunucu taraflı oturum kullanılmalıdır. Admin hesabı ekleme/çıkarma arayüzü MVP kapsamına girmez.

### 4.2 Genel Bakış

- **FR-DASH-01 (P0):** Kartlar toplam kullanıcı, son 7/30 gündeki yeni kullanıcı, aktif/açık oyun, bekleyen katılım isteği, aktif kaleci ilanı ve inceleme bekleyen kaydı göstermelidir.
- **FR-DASH-02 (P0):** Tarih aralığı seçimi bulunmalıdır: bugün, son 7 gün, son 30 gün ve özel aralık.
- **FR-DASH-03 (P1):** Grafikler tarih aralığında yeni kullanıcı ve oyun trendini gösterebilmelidir.
- **FR-DASH-04 (P1):** Kart seçilince ilgili liste doğru filtreyle açılmalıdır.
- **FR-DASH-05 (P0):** Veri yoksa sıfır/boş durum açıkça gösterilmeli; tahmini sayı üretilmemelidir.

### 4.3 Kullanıcılar ve profiller

- **FR-USR-01 (P0):** Liste ad, telefon, beceri seviyesi (amatör/orta/profesyonel), ortalama yıldız, güvenilirlik puanı, kayıt tarihi ve hesap durumu alanlarını göstermelidir.
- **FR-USR-02 (P0):** Ad, telefon ve kullanıcı kimliğiyle arama; beceri seviyesi, kayıt tarihi, hesap durumu ve puan aralığıyla filtreleme desteklenmelidir.
- **FR-USR-03 (P0):** Detay görünümünde profil bilgisi ve ilişkili oyun, katılım isteği, kaleci ilanı ve değerlendirme özeti gösterilmelidir.
- **FR-USR-04 (P0):** Operasyon yöneticisi kullanıcı hesabını geçici olarak askıya alıp tekrar etkinleştirebilmelidir. Sebep zorunlu ve denetim kaydında tutulmalıdır.
- **FR-USR-05 (P1):** Profil verisi düzeltme işlemi değiştirilen alanları ve önceki/yeni değeri denetim kaydına yazmalıdır.
- **FR-USR-06 (P1):** Hesap silme/anonimleştirme akışı ilişkili verileri ve yasal/ürün politikasını dikkate almalıdır; MVP'de sert silme varsayılan olmamalıdır.
- **FR-USR-07 (P0):** Telefon ve diğer kişisel bilgiler yalnızca gerekli role gösterilmeli; liste görünümünde gizleme/maskeleme seçeneği olmalıdır.

### 4.4 Oyunlar

- **FR-MAT-01 (P0):** Liste; oyun kimliği, saha, rayon, tarih, 24 saat biçiminde saat, format, organizatör, doluluk, kişi başı fiyat, aciliyet, durum ve oluşturulma tarihini göstermelidir.
- **FR-MAT-02 (P0):** Tarih, rayon, format, durum (açık/dolu/iptal/tamamlandı), acil ve organizatör filtreleri bulunmalıdır.
- **FR-MAT-03 (P0):** Admin oyun ayrıntısını ve ilişkili katılım isteklerini görüntüleyebilmelidir.
- **FR-MAT-04 (P0):** Yetkili admin oyun durumunu iptal edebilmeli veya hatalı içeriği gizleyebilmelidir. Gerekçe zorunludur; kullanıcıya bildirim gönderme seçeneği bulunmalıdır.
- **FR-MAT-05 (P1):** Oyun alanlarını düzenleme (tarih, saat, mekan, format, fiyat, oyuncu sayıları) rol ve doğrulama kuralına tabi olmalıdır. Düzenleme geçmişi saklanmalıdır.
- **FR-MAT-06 (P0):** Oyun silme kalıcı silme yerine tercihen iptal/gizleme durumuyla yapılmalıdır. Gerçek silme yalnızca kontrollü, onaylı işlem olmalıdır.
- **FR-MAT-07 (P0):** Tarih ve saat karşılaştırması Bakü saat dilimini doğru ele almalı; geçmiş oyun yanlışlıkla gelecek gibi gösterilmemelidir.

### 4.5 Katılım istekleri

- **FR-REQ-01 (P0):** İstek listesinde oyun, başvuran, rol/mevqe, telefon, başvuru tarihi ve durum (beklemede/kabul/red) görünmelidir.
- **FR-REQ-02 (P0):** Oyun, başvuran, durum ve tarih aralığı filtreleri olmalıdır.
- **FR-REQ-03 (P0):** Admin isteği görüntüleyip moderasyon amaçlı iptal edebilmeli; başvuruyu organizatör adına kabul/red kararı vermek ayrı ve açık yetkiye bağlanmalıdır.
- **FR-REQ-04 (P0):** Karar veya iptal sonrası doluluk/rol sayıları ve kullanıcı bildirimi tutarlı güncellenmelidir; tekrar eden istek aynı işlemi iki kez uygulamamalıdır.

### 4.6 Sahalar

- **FR-PIT-01 (P0):** Liste saha adı, rayon, adres, saatlik fiyat, açık/kapalı saati, puan ve aktiflik durumunu göstermelidir.
- **FR-PIT-02 (P0):** Saha oluşturma/düzenleme alanları: ad, rayon, adres, zemin, aydınlatma, fiyat, çalışma saatleri, olanaklar, görsel URL'si ve aktiflik.
- **FR-PIT-03 (P0):** Saha adı, rayon ve aktiflik filtresi olmalıdır.
- **FR-PIT-04 (P0):** Saha aktif/pasif yapılırken durum değişikliği ve nedeni denetim kaydına yazılmalıdır.

### Gelecek aşama — Rezervasyon yönetimi (MVP kapsamı dışı)

Saha rezervasyonları ve kaleci rezervasyonları admin panelinin ilk sürümüne dahil değildir. Menüde, dashboard kartlarında, kullanıcı detayındaki ilişkili kayıtlarda veya MVP kabul testlerinde yer almamalıdır. Daha sonra ayrı aşamada ele alınabilir.

### 4.7 Kaleci ilanları

- **FR-GK-01 (P0):** İlan listesi kaleci, rayon, maç başı fiyat, müsaitlik saati, puan, aktiflik ve oluşturulma tarihini göstermelidir.
- **FR-GK-02 (P0):** Admin ilanı incelemeye alıp gizleyebilmeli/geri açabilmeli; moderasyon nedeni zorunlu olmalıdır.

### 4.8 Değerlendirmeler

- **FR-RAT-01 (P0):** Değerlendirme listesi değerlendirilen profil, veren kullanıcı, yıldız (1–5), yorum varsa yorum ve zaman bilgisini göstermelidir.
- **FR-RAT-02 (P0):** Profil ve yıldız aralığıyla arama/filtre yapılabilmelidir.
- **FR-RAT-03 (P0):** Moderatör uygunsuz değerlendirmeyi gizleyebilmeli; gerekçe ve işlem kaydı tutulmalıdır.
- **FR-RAT-04 (P0):** Admin yıldız değerini sessizce değiştirememelidir. Düzenleme gerekiyorsa özgün kayıt korunarak gerekçeli düzeltme/itiraz iş akışı tanımlanmalıdır.
- **FR-RAT-05 (P0):** Profil ortalaması yalnızca geçerli ve görünür değerlendirmelerden hesaplanmalı; sayı ve ortalama kullanıcı ekranıyla aynı kaynaktan gelmelidir.

### 4.9 Bildirimler

- **FR-NOT-01 (P1):** Kullanıcıya sistem içi bildirim gönderilebilir; alıcı, başlık, metin ve bağlantı seçilir.
- **FR-NOT-02 (P1):** Gönderim öncesi önizleme ve onay gösterilmelidir. Toplu bildirim yalnızca filtrelenmiş hedef kitleye ve yetkili role açık olmalıdır.
- **FR-NOT-03 (P1):** Gönderim sonucu başarılı/başarısız sayılarıyla ve tekrar deneme bilgisiyle raporlanmalıdır.

### 4.10 Denetim kayıtları ve ayarlar

- **FR-AUD-01 (P0):** Admin tarafından yapılan oluşturma, düzenleme, iptal, gizleme, rol değişikliği ve bildirim işlemleri zaman, aktör, kayıt kimliği, eylem, gerekçe ve değişen alanlarla kaydedilmelidir.
- **FR-AUD-02 (P0):** Denetim kayıtları standart admin tarafından değiştirilememeli/silinememeli; süper yönetici ve analist (salt okunur) görebilmelidir.
- **FR-AUD-03 (P1):** Kayıtlar aktör, eylem, modül ve zaman aralığına göre filtrelenebilmelidir.
- **FR-SET-01 (P1):** Admin uygulama duyurusu ve varsayılan moderasyon seçeneklerini yönetebilmelidir. Admin giriş bilgileri bu ekranda tutulmamalı veya gösterilmemelidir.
- **FR-SET-02 (P0):** Kritik güvenlik parametreleri, Supabase anahtarları ve gizli değişkenler panelde gösterilmemeli veya düzenlenmemelidir.

## 5. İş kuralları

1. Tüm liste tarihleri ve saatleri kullanıcıya Bakü saat diliminde, saatler 24 saat biçiminde gösterilir; veritabanı zaman damgaları UTC tutulur.
2. Oyun formatı ve rol adetleri mevcut uygulama doğrulamalarına uymalıdır. Negatif oyuncu sayısı kabul edilmez; rol dağılımı ile gerekli toplam oyuncu sayısı tutarsızsa kayıt reddedilir ve anlaşılır hata gösterilir.
3. Rezervasyon yönetimi MVP’de bulunmaz. İleride eklenirse çakışma veritabanı seviyesinde de engellenmelidir.
4. Silme yerine durum değiştirme, askıya alma veya gizleme tercih edilir; ilişkili kayıtların yanlışlıkla kaybolması önlenir.
5. Her admin değişikliği aktör ve gerekçe ile izlenebilir olmalıdır. Hassas veri audit log'a düz metin olarak kopyalanmamalıdır.
6. UI'da gizlenen kişisel bilgi API yanıtında da gereksiz yere gönderilmemelidir.
7. Kayıt sayısı arttıkça sayfalama sunucu tarafında uygulanmalıdır; istemciye tüm tabloyu çekmek yasaktır.

## 6. Liste ve form davranışları

- Tablolarda varsayılan sıralama en yeni kayıt veya en yakın gelecek tarih olmalıdır; sıralama başlıkları klavye ile de kullanılmalıdır.
- Sayfalama: 25/50/100 satır seçimi; toplam kayıt sayısı ve mevcut aralık gösterimi.
- Arama kısa gecikmeyle çalışmalı; Enter ile kesin arama da yapılabilmelidir. Filtreler URL sorgusunda korunabilir ve bağlantı paylaşılınca hassas bilgi içermemelidir.
- Filtreleri temizle eylemi bulunmalıdır. Boş liste durumu “kayıt yok” ile “filtreye uygun kayıt yok” durumlarını ayırmalıdır.
- Form doğrulaması alan yanında yapılmalı; sunucu hatası Türkçe açıklanmalı, teknik stack trace kullanıcıya gösterilmemelidir.
- Tehlikeli eylem penceresi nesne adını ve etkisini belirtmelidir. Onay düğmesi varsayılan odakta olmamalıdır.
- Uzun süren işlemde yüklenme durumu ve çift tıklamayı engelleme uygulanmalıdır.

## 7. Veri ve mimari gereksinimleri

### 7.1 Veri eşlemesi

| Admin modülü | Ana veri kaynağı |
| --- | --- |
| Kullanıcılar | `profiles`, Supabase Auth kullanıcı kimliği |
| Oyunlar | `matches`, ilişkili `profiles` ve `pitches` |
| Katılım istekleri | `match_requests`, `matches`, `profiles` |
| Sahalar | `pitches` |
| Kaleci ilanları | `goalkeeper_listings`, `profiles` |
| Bildirimler | `notifications` |
| Profil değerlendirmeleri | `profile_ratings` ve güvenli ortalama/RPC akışı |

### 7.2 Önerilen teknik yaklaşım

- Admin sayfaları Next.js App Router altında `/admin` alanında gruplanmalıdır.
- Admin giriş bilgileri sunucu ortam değişkeninden doğrulanmalı; imzalı oturum çerezi her sayfa/API isteğinde sunucu tarafında kontrol edilmelidir.
- Okuma ve yazma işlemleri route handler/server action üzerinden yapılmalı, input Zod veya eşdeğer şema ile doğrulanmalıdır.
- Mevcut RLS politikaları gözden geçirilmelidir. Sunucu admin oturumu doğrulandıktan sonra gerekli yönetim sorguları güvenli sunucu ortamında yürütülmelidir. `service_role` kullanılırsa yalnızca sunucuda tutulmalı, istemciye asla gönderilmemelidir.
- `admin_audit_logs` önerilen şeması: id, actor (yapılandırılmış admin kimliği/e-posta), action, resource_type, resource_id, reason, changed_fields (hassas değerlerden arındırılmış), created_at. Ekleme yalnızca güvenli sunucu işlemiyle; okuma yetkili adminlere.
- MVP için `admin_users` tablosu eklenmez. Çoklu admin/rol desteği gerekirse ayrı aşamada tasarlanır.
- İstatistik sorguları sayfalı/aggregate sorgularla hesaplanmalı, dashboard yanıtı makul süre için güvenle önbelleklenebilir; admin değişikliği sonrası ilgili önbellek geçersiz kılınmalıdır.

### 7.3 Güvenlik ve gizlilik

- OWASP temel kontrolleri: sunucu yetkilendirmesi, XSS'e dayanıklı metin gösterimi, CSRF/session güvenliği, brute-force/rate limit, güvenli hata yanıtı.
- Admin sayfalarına `noindex` uygulanmalıdır.
- Telefon, kullanıcı kimliği ve notlar kişisel veri sayılır; görüntüleme ve dışa aktarma rol ile sınırlandırılmalıdır.
- MVP'de CSV dışa aktarma zorunlu değildir. Eklenirse alan seçimi, rol kontrolü ve işlem kaydı şarttır.
- Silinen/gizlenen içerik ve askıya alma nedeni, kullanıcıya gösterilen metinden ayrı dahili not olarak tutulabilir. İç notu son kullanıcıya sızdırmamak gerekir.
- Oturum süresi dolduğunda hassas işlemler yeniden kimlik doğrulama isteyebilir.

## 8. İşlevsel olmayan gereksinimler

- **NFR-PERF-01:** Standart filtreli liste ilk sayfası normal ağda 2 saniye içinde görünmelidir (veri tabanı sorgusu hariç olmayan, gerçek uçtan uca hedef).
- **NFR-PERF-02:** Liste sorguları sunucu tarafı sayfalı olmalı; gereksiz ilişkisel sorgu çoğalması engellenmelidir.
- **NFR-REL-01:** Başarısız yazma işleminde kullanıcıya sonuç kesin olarak bildirilmelidir; başarı mesajı yalnızca veritabanı işlemi tamamlandıktan sonra gösterilir.
- **NFR-SEC-01:** Her hassas eylemde aktör ve izin sunucu tarafında doğrulanır.
- **NFR-SEC-02:** API hataları gizli anahtar, SQL sorgusu veya kişisel veriyi log/cevap içinde açığa çıkarmaz.
- **NFR-UX-01:** 320 px genişlikten masaüstüne kadar temel işlemler yatay sayfa taşması olmadan tamamlanabilir.
- **NFR-UX-02:** Klavye odağı görünür; form alanlarının etiketi, hata ilişkisi ve buton adları erişilebilir olmalıdır.
- **NFR-UX-03:** Metin ve durum kontrastı WCAG AA hedefini karşılamalıdır; renk tek başına bilgi taşımamalıdır.
- **NFR-LOC-01:** Admin UI Azerbaycanca, İngilizce ve Rusça yerelleştirme altyapısıyla uyumlu olmalıdır. Tarih, saat ve para biçimi seçilen dile göre görünür; veri saklama biçimi değişmez.
- **NFR-COMP-01:** Güncel Safari/iOS Safari, Chrome, Edge ve Firefox sürümlerinde responsive çalışmalıdır.
- **NFR-MAINT-01:** İş kuralları UI bileşenine gömülmemeli; tekrar kullanılabilir servis/doğrulama katmanında tutulmalıdır.

## 9. Kabul ölçütleri ve test senaryoları

1. Oturumu olmayan kullanıcı `/admin` açtığında admin verisi alamaz ve girişe yönlendirilir.
2. Giriş yapmış normal kullanıcı doğrudan admin URL'si ve API'sini çağırdığında 403/uygun yönlendirme alır; veri dönmez.
3. Yetkili admin kullanıcıyı ad/telefon ile bulur, detayını açar, hesabı sebep belirterek askıya alır; durum ve denetim kaydı görünür.
4. Admin oyunları tarih, rayon, durum ve formatla filtreler; oyun ayrıntısından organizatör ve istekleri görür.
5. Admin oyunu iptal ettiğinde onay penceresi gerekçe ister, kayıt durumu değişir ve seçilmişse kullanıcı bildirimi oluşur.
6. Admin saha saatlik fiyatı ve aktiflik durumunu günceller; değişiklik listede ve audit log'da görünür.
7. Admin e-posta ve parola hash’i yalnızca sunucu ortam değişkeninden okunur; kaynak kodda veya tarayıcı paketinde bulunmaz.
8. Değerlendirme gizlendiğinde profil ortalaması ürün kuralına göre doğru güncellenir.
9. Rezervasyon menüsü, dashboard kartı ve yönetim ekranı MVP’de bulunmaz.
10. Küçük iPhone ekranında sidebar çekmeceye dönüşür; filtreler, formlar ve modal alt düğmeleri ekrana sığar; Safari klavyesiyle alanlar kullanılır.
11. API/DB hatasında başarı bildirimi çıkmaz; kullanıcıya anlaşılır hata ve yeniden deneme imkânı sunulur.
12. Kullanıcı telefonu gereksiz görünümlerde maskeli kalır; export yoksa dışa aktarma düğmesi gösterilmez.

## 10. Uygulama teslimat planı

### Aşama 1 — Temel güvenlik ve iskelet (P0)

- Sunucu ortam değişkenleriyle tek admin girişi, güvenli parola hash’i, oturum ve sunucu kontrolü.
- `/admin` layout, responsive menü, login/403 ve audit log altyapısı.
- Dashboard temel metrikleri.

### Aşama 2 — Operasyon modülleri (P0)

- Kullanıcı, oyun, katılım isteği ve saha listeleri.
- Arama/filtre/sayfalama, detay panelleri, iptal/gizleme ve gerekçeli onay akışları.
- Kaleci ilanı ve değerlendirme moderasyonu.

### Aşama 3 — İyileştirme (P1)

- Grafikler, bildirim merkezi, çoklu admin/roller, rapor filtreleri, gerekirse yetkili CSV dışa aktarma ve rezervasyon modülleri.
- Çok dil tamamlaması, performans ve erişilebilirlik iyileştirmesi.

Her aşama sonunda kabul ölçütleri uygulanmalı ve Supabase migration dosyaları tekrar çalıştırılabilir/versiyonlu şekilde teslim edilmelidir. Üretim veritabanına migration uygulamak ayrı yayın adımıdır; kod teslimi migration'ın canlıda uygulandığı anlamına gelmez.

## 11. Teslim kontrol listesi

- [ ] Admin e-posta ve parola hash’i için `.env.local`/hosting ortam değişkeni yönergesi; gerçek parola repoya yazılmaması
- [ ] Migration dosyaları ve RLS politikaları
- [ ] Admin sayfaları ve responsive ekranlar
- [ ] API/server action yetki kontrolleri ve input doğrulaması
- [ ] Denetim günlüğü ve gerekçe kaydı
- [ ] Boş/yükleniyor/hata/başarı durumları
- [ ] iPhone Safari kontrolü
- [ ] Kabul ölçütlerine göre test kaydı
- [ ] `.env` içinde yeni gizli anahtar gerekiyorsa örnek değişken adı; gerçek anahtar repoya yazılmaması
- [ ] Kurulum, migration ve admin giriş ayarı açıklaması

## 12. Arkadaşa devredilecek kısa görev özeti

SoccerFinder için `/admin` altında güvenli ve responsive yönetim paneli geliştir. Tek admin giriş e-postası ile parola hash’ini veritabanına koymadan sunucu ortam değişkenlerinden oku ve her sayfa/API isteğinde admin oturumunu sunucuda doğrula. `.env.local` dosyasını repoya ekleme; canlıda hosting ortam değişkenlerini kullan. Dashboard, kullanıcı, oyun, katılım isteği, saha, kaleci ilanı ve değerlendirme modüllerini uygula. Rezervasyon yönetimini bu sürüme ekleme; gelecek aşamaya bırak. Değişiklikleri gerekçeleriyle audit log’a yaz. Para tahsilatı ekleme; mobil Safari ve kabul senaryolarını tamamla.

## 13. Ürün sahibinden netleştirilecek kararlar

Bu kararlar ilk geliştirme sırasında güvenli varsayımla çözülebilir; ancak canlı yayından önce ürün sahibiyle kesinleştirilmelidir:

1. Admin giriş e-postası ve parola hash’i hangi güvenli ortam değişkenlerinde tanımlanacak?
2. Admin kullanıcı hesabını kalıcı silme talebi geldiğinde anonimleştirme politikası ne olacak?
3. Moderatör gizlediği içerik için kullanıcıya hangi standart bildirim metni gidecek?
4. Yönetici oyun başvurularını kullanıcı adına kabul/red edebilecek mi, yoksa yalnızca moderasyon mu yapacak?
5. Audit log saklama süresi ve kişisel veri maskeleme politikası ne olacak?
6. CSV dışa aktarma ilk sürüme dahil mi? Varsayılan öneri: hayır.

