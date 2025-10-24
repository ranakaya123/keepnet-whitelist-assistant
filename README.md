# 🛡️ Keepnet Whitelist Assistant

Modern ve kullanıcı dostu bir Chrome extension'ı olan Keepnet Whitelist Assistant, phishing simülasyonları sırasında kullanıcıları yönlendiren ve adım adım rehberlik eden akıllı bir asistan.

## ✨ Özellikler

### 🎯 Ana Özellikler
- **Akıllı Adım Yönlendirmesi**: Kullanıcıları phishing simülasyonu sürecinde adım adım yönlendirir
- **Sayfa Yenileme Direnci**: Sayfa yenilendiğinde kaldığı yerden devam eder
- **Otomatik Devam Etme**: Kullanıcı müdahalesi olmadan kaldığı adımdan devam eder
- **Gerçek Zamanlı Execution**: Kaldığı adımı sadece göstermez, gerçekten çalıştırır
- **Modern UI/UX**: Kullanıcı dostu ve responsive tasarım

### 🔧 Teknik Özellikler
- **Manifest V3**: En güncel Chrome extension standardı
- **Persistent Storage**: localStorage ve chrome.storage.local ile çifte katmanlı veri saklama
- **Feature Detection**: Mevcut metodları otomatik tespit eden güvenli sistem
- **Error Handling**: Kapsamlı hata yönetimi ve fallback sistemi
- **Debug System**: Detaylı loglama ve test sistemi

## 🚀 Kurulum

### Gereksinimler
- Chrome Browser (v88+)
- Node.js (v16+) - Geliştirme için
- pnpm - Paket yöneticisi

### Kurulum Adımları

1. **Repository'yi klonlayın**
```bash
git clone https://github.com/[username]/keepnet-whitelist-assistant.git
cd keepnet-whitelist-assistant
```

2. **Bağımlılıkları yükleyin**
```bash
pnpm install
```

3. **Extension'ı Chrome'a yükleyin**
   - Chrome'da `chrome://extensions/` adresine gidin
   - "Geliştirici modu"nu etkinleştirin
   - "Paketlenmemiş uzantı yükle" butonuna tıklayın
   - `extension` klasörünü seçin

## 📁 Proje Yapısı

```
keepnet-whitelist-assistant/
├── extension/                 # Chrome Extension dosyaları
│   ├── content.js            # Ana content script
│   ├── background.js         # Service worker
│   ├── manifest.json         # Extension manifest
│   ├── content.css          # Stil dosyaları
│   ├── icons/               # Extension ikonları
│   └── test-persistence.html # Test sayfası
├── app/                     # Next.js uygulaması
├── components/              # React bileşenleri
├── lib/                     # Yardımcı kütüphaneler
└── public/                  # Statik dosyalar
```

## 🎮 Kullanım

### Extension Kullanımı
1. Extension'ı Chrome'a yükleyin
2. Extension ikonuna tıklayarak başlatın
3. Adım adım yönergeleri takip edin
4. Sayfa yenilendiğinde otomatik olarak kaldığı yerden devam eder

### Test Etme
- `extension/test-persistence.html` dosyasını açarak test edebilirsiniz
- Console'da detaylı log mesajlarını görebilirsiniz
- Storage durumunu kontrol edebilirsiniz

## 🔧 Geliştirme

### Yerel Geliştirme
```bash
# Next.js uygulamasını başlatın
pnpm dev

# Extension'ı test edin
# Chrome'da extension'ı yeniden yükleyin
```

### Debug Modu
Extension debug modunda çalışır ve console'da detaylı loglar gösterir:
- `[Keepnet]` prefix'i ile başlayan tüm loglar
- Step execution durumları
- Storage işlemleri
- Error handling durumları

## 📚 Dokümantasyon

- [Persistence Features](extension/PERSISTENCE_FEATURES.md)
- [Auto Start Features](extension/AUTO_START_FEATURES.md)
- [Step Resume Fix](extension/STEP_RESUME_FIX.md)
- [Advanced Step Resume](extension/ADVANCED_STEP_RESUME.md)
- [Debug Guide](extension/DEBUG_STEP_RESUME.md)

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Değişikliklerinizi commit edin (`git commit -m 'Add amazing feature'`)
4. Branch'inizi push edin (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır. Detaylar için [LICENSE](LICENSE) dosyasına bakın.

## 🆘 Destek

Sorunlarınız için:
- [Issues](https://github.com/[username]/keepnet-whitelist-assistant/issues) sayfasını kullanın
- Detaylı açıklama ve log mesajları ekleyin
- Test adımlarını belirtin

## 🙏 Teşekkürler

- Chrome Extension API
- Next.js ve React ekosistemi
- Modern web standartları

---

**Not**: Bu extension sadece eğitim amaçlı phishing simülasyonları için tasarlanmıştır. Gerçek phishing saldırılarında kullanılmamalıdır.
