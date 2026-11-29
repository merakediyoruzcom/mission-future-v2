# MISSION: FUTURE v2

**2085 · Proxima B · Nova-X Kolonisi (100 Günlük Koloni Simülasyonu)**  
*Gölge Veri (Shadow Data) Odaklı Oyunlaştırılmış Karakter Analizi ve Rehberlik Simülasyonu*

> **“Test Çözmek Yok, Gezegen Kurtarmak Var.”**

![HTML5](https://img.shields.io/badge/HTML5-Vanilla_JS-00f7ff?style=flat-square)
![Zero Dependencies](https://img.shields.io/badge/Bağımlılık-Sıfır_Kütüphane-00ffcc?style=flat-square)
![Offline First](https://img.shields.io/badge/PWA-Offline--First-38bdf8?style=flat-square)
![KVKK](https://img.shields.io/badge/Gizlilik-KVKK_Anonim-22c55e?style=flat-square)
![License](https://img.shields.io/badge/Lisans-MIT-a855f7?style=flat-square)

---

## Proje Hakkında

**Mission: Future v2**, öğrencilerin geleneksel rehberlik anketlerinde “olması gerekeni” işaretleme eğilimini (*sosyal istenirlik yanılgısı*) aşmak için geliştirilmiş tarayıcı tabanlı bir bilim kurgu koloni simülasyonudur.

Öğrenci, 2085 yılında **Nova-X** koloni gemisinin kaptanı olarak Proxima B gezegeninde 100 gün boyunca hayatta kalmaya çalışır. Sistem yalnızca yapılan seçimleri değil, arka plandaki davranışsal **gölge verileri (shadow data)** de analiz ederek 6 boyutlu bilişsel profil ve 7 özgün karakter arketipi (John Holland RIASEC uyumlu) üretir.

---

## Temel Özellikler

- **100 Günlük Dinamik Simülasyon:** Enerji, Oksijen, Besin, Moral ve Gövde kaynakları; günlük tüketim deltaları ve 5 farklı koloni modülü inşası (Güneş Paneli, Yosun Filtresi, Hidroponik Sera, Holo-Sosyal Alan, Nanit Onarım Hangarı).
- **12 Kritik Olay Düğümü:** 1, 5, 12, 20, 30, 40, 50, 60, 70, 75, 80 ve 90. günlerde stratejik kararlar, Gün 5 interaktif kablo onarım görevi, zaman baskılı krizler ve Gün 60 ilk temas ikilemi.
- **Gölge Veri (Shadow Data) Telemetrisi:** Karar tereddüt süreleri, görev brifingi/kılavuz inceleme süresi, deneme-yanılma sayısı, panik tıklamalar, seçenekler arası gezinme, geri alma (Undo) ve checkpoint sonrası toparlanma eğilimi.
- **Öğrenci Sonuç Raporu:** 100. gün tamamlandığında birincil ve ikincil arketip, Holland (RIASEC) kodu, 6 eksenli radar grafiği, gölge veri özeti, meslek önerileri ve yazdırılabilir çıktı.
- **Ayrık Rehber Öğretmen Paneli (`teacher.html`):** PIN korumalı (`2085`) kokpit, canlı `localStorage`/`BroadcastChannel` senkronizasyonu, 7 arketipi kapsayan tek tık Demo Sınıfı (`DEMO-01`..`DEMO-07`), arama/durum filtreleme, detay radar modalı ve anonim CSV/JSON dışa aktarım.
- **Sıfır Bağımlılık & Tam Çevrimdışı (Offline-First):** Harici CDN, font veya sunucu çağrısı yoktur. `manifest.webmanifest` ve `sw.js` ile GitHub Pages veya yerel HTTP sunucusundan çevrimdışı PWA olarak çalışır.

---

## 7 Karakter Arketipi ve Holland (RIASEC) Eşleşmesi

| # | Arketip | Holland Kodu | Odak |
|---|---------|--------------|------|
| 1 | **Sistemik Stratejist** | `IC` (Investigative – Conventional) | Kılavuz disiplini, veri analizi, sistematik onarım |
| 2 | **Çevik Kriz Yöneticisi** | `ER` (Enterprising – Realistic) | Hızlı karar, zaman baskısında aksiyon |
| 3 | **İnsani Diplomat & Arabulucu** | `SE` (Social – Enterprising) | İletişim, empati, koloni morali ve diplomasi |
| 4 | **Yenilikçi Kâşif & Mucit** | `IA` (Investigative – Artistic) | Keşif, inovasyon ve yeni sistem geliştirme |
| 5 | **Temkinli Koruyucu & Savunma Mimarı** | `CR` (Conventional – Realistic) | Güvenlik, gövde savunması ve riskten kaçınma |
| 6 | **Sürdürülebilir Koloni Lideri** | `ES` (Enterprising – Social) | Uzun vadeli kaynak ve ekosistem dengesi |
| 7 | **Pragmatist Uygulayıcı** | `RC` (Realistic – Conventional) | Sahada doğrudan uygulama ve pratik sonuç |

---

## Depo Yapısı

```text
mission-future/
├── index.html                    # Öğrenci oyunu (100 günlük koloni simülasyonu)
├── teacher.html                  # Rehber öğretmen paneli (Varsayılan PIN: 2085)
├── icon.svg                      # Uygulama vektör ikonu
├── manifest.webmanifest          # PWA manifest yapılandırması
├── sw.js                         # Offline-first Service Worker
├── css/
│   └── style.css                 # Cybernetic EdTech HUD, responsive ve print stilleri
├── js/
│   ├── audio.js                  # Web Audio API prosedürel ses sentezleyici
│   ├── telemetry.js              # Gölge veri ve 7 arketip psikometri motoru
│   ├── game.js                   # 100 gün döngüsü, canvas görselleri, modüller ve 12 olay
│   └── teacher.js                # Öğretmen paneli, canlı senkronizasyon ve dışa aktarım
├── docs/
│   ├── DEGISIKLIK_NOTLARI.txt    # v1 -> v2 geçiş ve sürüm notları
│   └── KULLANIM_VE_SINIRLAR.txt  # Kullanım kılavuzu, KVKK ve bilimsel sınırlar
├── .github/workflows/
│   └── pages.yml                 # Otomatik GitHub Pages dağıtım iş akışı
├── .nojekyll                     # GitHub Pages için Jekyll devre dışı bırakma
├── .gitignore
├── LICENSE
└── README.md
```

---

## Kurulum ve Çalıştırma

### 1. Doğrudan Tarayıcıda Açma (Kurulumsuz)
1. Depoyu indirin (`Code → Download ZIP`) ve klasöre çıkartın.
2. `index.html` dosyasını Google Chrome veya Microsoft Edge ile açın.
3. Rehber öğretmen paneli için aynı tarayıcıda `teacher.html` dosyasını açın (Varsayılan PIN: `2085`).

### 2. Yerel HTTP Sunucusu ile Çalıştırma (PWA + Offline Cache Aktif)
```bash
python -m http.server 8000
```
Tarayıcıda şu adresleri açın:
- Öğrenci Oyunu: `http://localhost:8000/index.html`
- Öğretmen Paneli: `http://localhost:8000/teacher.html`

### 3. GitHub Pages ile Canlı Yayınlama
Bu depo `.nojekyll` ve `.github/workflows/pages.yml` ile GitHub Pages için hazırdır:
1. Dosyaları GitHub deponuzun `main` dalına yükleyin.
2. GitHub depo ayarlarından **Settings → Pages → Build and deployment → Source** kısmını **GitHub Actions** olarak seçin (veya **Deploy from a branch → `main` / `(root)`** seçin).
3. Yayın tamamlandığında oyun `https://<kullanici-adi>.github.io/<depo-adi>/` adresinde canlı olarak çalışır.

---

## Gizlilik (KVKK) ve Bilimsel Sınırlar

- **Anonim Oturum:** Öğrenciden ad, soyad, T.C. kimlik no veya e-posta istenmez; oturumlar yalnızca `NX-XXXX` formatındaki kodlarla tarayıcının yerel belleğinde (`localStorage`) tutulur.
- **İnternet Aktarımı Yok:** Hiçbir veri harici sunucuya gönderilmez; öğretmen panelindeki *"Yerel Eşleme"* notları dışa aktarılan CSV/JSON dosyalarına eklenmez.
- **İstemci Tarafı PIN:** Öğretmen panelindeki `2085` PIN'i sunucusuz yapıda yalnızca temel arayüz bariyeridir.
- **Kuramsal Kalibrasyon:** 6 boyut ağırlıkları ve 7 arketip eşikleri kuramsal başlangıç katsayılarıdır; rehberlik veya araştırma raporlarında tanı yerine yönlendirme aracı olarak ele alınmalı ve gerçek pilot verisi (`N ≥ 30`) ile kalibre edilmelidir.

Detaylı kullanım ve sınırlar için bkz: [`docs/KULLANIM_VE_SINIRLAR.txt`](docs/KULLANIM_VE_SINIRLAR.txt) ve [`docs/DEGISIKLIK_NOTLARI.txt`](docs/DEGISIKLIK_NOTLARI.txt).
