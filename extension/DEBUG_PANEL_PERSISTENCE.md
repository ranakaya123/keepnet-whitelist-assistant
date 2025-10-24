# Panel Persistence Debug Script

## Test Adımları

### 1. Temel Test
```javascript
// Console'da çalıştır:
console.log("Panel state:", await chrome.storage.local.get('keepnet_panel_visible_state'));
console.log("User closed:", await chrome.storage.local.get('keepnet_user_closed_panel'));
```

### 2. Manuel Panel Açma Testi
```javascript
// Console'da çalıştır:
chrome.runtime.sendMessage({ action: 'initAssistant' }, (response) => {
  console.log("Assistant response:", response);
});
```

### 3. Storage Temizleme (Test için)
```javascript
// Console'da çalıştır:
chrome.storage.local.clear();
console.log("Storage cleared");
```

### 4. Panel State Manuel Ayarlama
```javascript
// Panel'i açık olarak işaretle:
chrome.storage.local.set({ 'keepnet_panel_visible_state': true });
chrome.storage.local.set({ 'keepnet_user_closed_panel': false });
console.log("Panel state set to visible");

// Panel'i kapalı olarak işaretle:
chrome.storage.local.set({ 'keepnet_panel_visible_state': false });
chrome.storage.local.set({ 'keepnet_user_closed_panel': true });
console.log("Panel state set to closed");
```

## Beklenen Davranış

### ✅ Panel Açıkken Sayfa Yenileme
1. Panel'i açın
2. F5 ile sayfayı yenileyin
3. **Beklenen**: Panel otomatik olarak geri gelmeli
4. Console'da şu log'ları görmelisiniz:
   - `[Keepnet] Page loaded, checking for panel state...`
   - `[Keepnet] Panel visible state: true`
   - `[Keepnet] User closed panel: false`
   - `[Keepnet] 🔄 Panel should be visible, restoring assistant...`
   - `[Keepnet] ✅ Panel restored and made visible!`

### ✅ Panel Kapalıyken Sayfa Yenileme
1. Panel'i X butonu ile kapatın
2. F5 ile sayfayı yenileyin
3. **Beklenen**: Panel geri gelmemeli
4. Console'da şu log'ları görmelisiniz:
   - `[Keepnet] Panel visible state: false`
   - `[Keepnet] User closed panel: true`
   - `[Keepnet] Panel not visible or user closed, skipping restore`

## Debug Bilgileri

### Storage Keys
- `keepnet_panel_visible_state`: Panel açık/kapalı durumu (boolean)
- `keepnet_user_closed_panel`: Kullanıcı manuel kapatma durumu (boolean)

### Console Log'ları
- `[Keepnet] PanelPersistenceManager initialized`
- `[Keepnet] Loaded panel state: true/false`
- `[Keepnet] Panel state saved as visible/closed`
- `[Keepnet] Page loaded, checking for panel state...`
- `[Keepnet] Panel should be visible, restoring assistant...`

## Sorun Giderme

### Panel Geri Gelmiyor
1. Console'da storage değerlerini kontrol edin
2. `keepnet_panel_visible_state` true olmalı
3. `keepnet_user_closed_panel` false olmalı
4. Eğer değilse, manuel olarak ayarlayın

### Panel Sürekli Geri Geliyor
1. `keepnet_user_closed_panel` true olmalı
2. Close button'a tıkladığınızdan emin olun
3. Storage'ı temizleyip tekrar deneyin

Bu script ile panel persistence sistemini test edebilirsiniz.
