# Panel Persistence Test Rehberi

## Uygulanan Özellikler

### ✅ Tamamlanan Gereksinimler

1. **Manifest V3 Host Permissions**
   - `https://*.microsoft.com/*` host permissions eklendi
   - Content script matches güncellendi

2. **Panel State Storage**
   - Panel açık/kapalı durumu `chrome.storage.local`'da saklanıyor
   - `keepnet_panel_visible_state` key'i ile yönetiliyor

3. **Sayfa Yenileme Desteği**
   - `beforeunload` event'inde panel durumu kaydediliyor
   - `load` event'inde panel durumu restore ediliyor

4. **SPA Navigation Desteği**
   - `history.pushState` ve `history.replaceState` dinleniyor
   - `popstate` ve `hashchange` event'leri dinleniyor

5. **DOM Mutation Observer**
   - Panel'in DOM'dan silinmesi durumunda otomatik restore
   - Panel style değişikliklerini izleme

6. **Duplicate Prevention**
   - `isRestoring` flag'i ile çoklu restore işlemlerini önleme
   - Panel varlık kontrolü ile duplicate eklenmesini engelleme

## Test Senaryoları

### Senaryo 1: Temel Panel Persistence
1. Uzantıyı Microsoft sayfasında açın
2. Panel'i açın
3. Sayfayı yenileyin (F5)
4. **Beklenen**: Panel otomatik olarak geri gelmeli

### Senaryo 2: SPA Navigation
1. Panel'i açın
2. Microsoft sayfasında farklı bölümlere navigate edin
3. **Beklenen**: Panel her navigation'da görünür kalmalı

### Senaryo 3: Panel Kapatma
1. Panel'i açın
2. X butonuna tıklayarak kapatın
3. Sayfayı yenileyin
4. **Beklenen**: Panel geri gelmemeli (kullanıcı kapatmış)

### Senaryo 4: DOM Manipulation
1. Panel'i açın
2. Developer tools ile panel'i DOM'dan silin
3. **Beklenen**: Panel otomatik olarak geri gelmeli

### Senaryo 5: Cross-Domain Navigation
1. Panel'i Microsoft sayfasında açın
2. Başka bir siteye gidin
3. Microsoft sayfasına geri dönün
4. **Beklenen**: Panel restore edilmeli

## Debug Bilgileri

Console'da şu log'ları görebilirsiniz:
- `[Keepnet] PanelPersistenceManager initialized`
- `[Keepnet] Loaded panel state: true/false`
- `[Keepnet] Panel state saved: true/false`
- `[Keepnet] Navigation event detected: pushstate`
- `[Keepnet] DOM change detected, checking panel...`
- `[Keepnet] Panel should be visible but not found, restoring...`

## Storage Keys

- `keepnet_panel_visible_state`: Panel açık/kapalı durumu (boolean)
- `keepnet_user_closed_panel`: Kullanıcı manuel kapatma durumu (boolean)
- `keepnet_panel_last_state`: Panel pozisyon bilgisi (object)

## Teknik Detaylar

### PanelPersistenceManager Sınıfı
- `loadPanelState()`: Storage'dan panel durumunu yükler
- `savePanelState(visible)`: Panel durumunu storage'a kaydeder
- `isPanelExists()`: Panel'in DOM'da var olup olmadığını kontrol eder
- `isPanelVisible()`: Panel'in görünür olup olmadığını kontrol eder
- `restorePanel()`: Panel'i restore eder (duplicate prevention ile)
- `ensurePanelVisible()`: Panel'i görünür hale getirir

### Event Listeners
- `beforeunload`: Sayfa kapanırken panel durumunu kaydet
- `load`: Sayfa yüklenirken panel durumunu restore et
- `popstate`, `hashchange`: SPA navigation dinleme
- `history.pushState`, `history.replaceState`: History API dinleme
- `MutationObserver`: DOM değişikliklerini izleme

Bu sistem sayesinde panel, kullanıcı deneyimini kesintiye uğratmadan kalıcı olarak çalışır.
