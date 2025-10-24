// Keepnet Whitelist Assistant v3.1 - Third-Party Phishing Simulations Only
// Tek panel (sol-alt), otomatik tıklama, gerçek zamanlı validation, screenshot kanıt sistemi

console.log("[Keepnet v3.1] Content script loaded on", location.href)

/* ========== CONSTANTS & GLOBALS ========== */
const STORAGE_KEYS = {
  PANEL_STATE: 'keepnet_panel_state_v3',
  STEP_RESULTS: 'keepnet_step_results_v3',
  SCREENSHOTS: 'keepnet_screenshots_v3',
  CURRENT_STEP: 'keepnet_current_step_v3'
}

const PANEL_SIZE = { width: 340, height: 520 }
const AUTO_CLICK_TIMEOUT = 10000 // 10 saniye
const VALIDATION_INTERVAL = 1000 // 1 saniye

let CURRENT_STEP = 0
let TOTAL_STEPS = 12  // Third-Party Phishing: 12 adım
let LANGUAGE = 'tr'
let screenshotCounter = 0

/* ========== SPESIFIK AKIŞ: Third-Party Phishing Simulations ========== */
const WORKFLOW_STEPS = [
  {
    id: 1,
    name: 'step1_home',
    title: 'Security Center Ana Sayfası',
    description: 'Microsoft Security Center\'da olduğunuzdan emin olun ve devam edin.',
    navigate: 'https://security.microsoft.com/homepage',
    validation: () => {
      return document.location.href.startsWith('https://security.microsoft.com')
    }
  },
  {
    id: 2,
    name: 'step2_emailcollab',
    title: 'E-posta ve İşbirliği',
    description: 'E-posta ve işbirliği menüsünü açın',
    target: {
      selector: 'button[aria-label="E-posta ve işbirliği"]',
      fallback: [
        'button[aria-label*="E-posta"]',
        'button[aria-label*="Email"]',
        'button#Group_200_id12',
        'button#Group_150_id12',
        'button[data-icon-name="Mail"]'
      ]
    },
    tooltip: 'E-posta ve işbirliği\'ne tıklayın',
    autoClick: true,
    validation: () => {
      // Herhangi bir email butonunu bul
      const btn = document.querySelector('button[aria-label*="posta"], button[aria-label*="Email"]')
      return btn && btn.getAttribute('aria-expanded') === 'true'
    },
    waitAfterClick: 1000
  },
  {
    id: 3,
    name: 'step3_policies',
    title: 'İlkeler ve Kurallar',
    description: 'İlkeler ve kurallar sayfasına gidin',
    target: {
      selector: 'a[href*="securitypoliciesandrules"]',
      textMatch: /İlkeler ve kurallar|Policies & rules/i,
      fallback: [
        'a[data-automation-id*="securitypoliciesandrules"]',
        'a[href*="policy"]',
        'span:contains("İlkeler")'
      ]
    },
    tooltip: 'İlkeler ve kurallar\'a tıklayın',
    autoClick: false,  // Kullanıcı manuel tıklasın
    validation: () => {
      return document.location.href.includes('/securitypoliciesandrules') || 
             document.location.href.includes('/policy')
    },
    waitAfterClick: 3000
  },
  {
    id: 4,
    name: 'step4_threat_policies',
    title: 'Tehdit İlkeleri',
    description: 'Tehdit ilkeleri\'ne tıklayın',
    target: {
      selector: 'a[href*="threatpolicy"]',
      textMatch: /Tehdit ilkeleri|Threat policies/i,
      fallback: [
        'a[data-automation-id*="threatpolicy"]',
        'span:contains("Tehdit ilkeleri")',
        'a:contains("Threat")'
      ]
    },
    tooltip: 'Tehdit ilkeleri\'ne tıklayın',
    autoClick: false,  // Kullanıcı manuel tıklasın
    validation: () => {
      return document.location.href.includes('/threatpolicy')
    },
    waitAfterClick: 3000
  },
  {
    id: 5,
    name: 'step5_advanced_delivery',
    title: 'Advanced Delivery',
    description: 'Advanced delivery butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Advanced delivery"]',
      textMatch: /Advanced delivery/i,
      fallback: [
        'button[aria-label*="OverridePolicy"]',
        'button.ms-Link',
        'button[type="button"]'
      ]
    },
    tooltip: 'Advanced delivery\'ye tıklayın',
    autoClick: false,  // Kullanıcı manuel tıklasın
    validation: () => {
      return document.location.href.includes('/advanceddelivery')
    },
    waitAfterClick: 3000
  },
  {
    id: 6,
    name: 'step6_phishing_simulation',
    title: 'Phishing Simulation Tab',
    description: 'Phishing simulation sekmesine tıklayın',
    target: {
      selector: 'button[name="Phishing simulation"]',
      textMatch: /Phishing simulation/i,
      fallback: [
        'span.ms-Pivot-text',
        'button[role="tab"]',
        '[data-automation-id*="phishing"]',
        '.ms-Pivot button'
      ]
    },
    tooltip: 'Phishing simulation sekmesine tıklayın',
    autoClick: true,
    validation: () => {
      const tab = Array.from(document.querySelectorAll('button[role="tab"], .ms-Pivot-text')).find(el => 
        /Phishing simulation/i.test(el.textContent)
      )
      return tab && (tab.getAttribute('aria-selected') === 'true' || tab.classList.contains('is-selected'))
    },
    waitAfterClick: 1500
  },
  {
    id: 7,
    name: 'step7_edit_button',
    title: 'Düzenle Butonu',
    description: 'Düzenle butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Düzenle"]',
      textMatch: /Düzenle/i,
      fallback: [
        'span.ms-Button-label',
        'button.ms-Button',
        'button[type="button"]'
      ]
    },
    tooltip: 'Düzenle butonuna tıklayın',
    autoClick: true,
    validation: () => {
      // Panel veya modal açıldı mı kontrol et
      return !!document.querySelector('[role="dialog"], .ms-Panel, [data-automation-id="panel"]')
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'step8_domains_input',
    title: 'Etki Alanları',
    description: 'Etki alanlarını girin (örn: *.keepnetdomain.com)',
    target: {
      selector: 'label.ms-Label:contains("Etki Alanı")',
      textMatch: /Etki Alanı/i,
      fallback: [
        'label.ms-Label.root-995',
        'input[aria-label="Etki alanları"]',
        'input.ms-BasePicker-input'
      ]
    },
    tooltip: 'Etki alanlarını girin',
    autoClick: false,
    validation: () => {
      const label = Array.from(document.querySelectorAll('label.ms-Label')).find(el => 
        /Etki Alanı/i.test(el.textContent)
      )
      return label && !label.textContent.includes('(0 öğe)')
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },
  {
    id: 8,
    name: 'step9_ip_input',
    title: 'IP Adresleri',
    description: 'White list IP adreslerini girin',
    target: {
      selector: 'input[aria-label="IP picker"]',
      fallback: [
        'input.ms-BasePicker-input',
        'input[id*="combobox"][aria-label*="IP"]'
      ]
    },
    tooltip: 'White list IP adreslerini girin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[aria-label="IP picker"]')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },

  {
    id: 9,
    name: 'step10_simulation_urls_input',
    title: 'Simülasyon URL\'leri',
    description: 'Simülasyon URL\'lerini girin',
    target: {
      selector: 'label.ms-Label.root-985',
      textMatch: /İzin verilen simülasyon URL/i,
      fallback: [
        'label.ms-Label:contains("İzin verilen simülasyon URL")',
        'input[aria-label="URL picker"]',
        'input.ms-BasePicker-input'
      ]
    },
    tooltip: 'Simülasyon URL\'lerini girin',
    autoClick: false,
    validation: () => {
      const label = Array.from(document.querySelectorAll('label.ms-Label')).find(el => 
        /İzin verilen simülasyon URL/i.test(el.textContent)
      )
      return label && !label.textContent.includes('(0 öğe)')
    },
    realTimeValidation: true,
    criticalStep: false,
    waitAfterClick: 500
  },
  {
    id: 10,
    name: 'step11_save',
    title: 'Kaydet',
    description: 'Değişiklikleri kaydedin',
    target: {
      selector: 'button:has(span.ms-Button-label:contains("Save"))',
      textMatch: /Save|Kaydet/i,
      fallback: [
        'span.ms-Button-label[id*="id__"]',
        'button[aria-label*="Save"]',
        'button.ms-Button--primary'
      ]
    },
    tooltip: 'Kaydet butonuna tıklayın',
    autoClick: true,
    validation: () => {
      // Save işlemi başarılı mı kontrol et
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 11,
    name: 'step12_summary',
    title: 'Tamamlandı! ✅',
    description: 'Tüm adımlar başarıyla tamamlandı',
    isSummary: true
  }
]

/* ========== WORKFLOW 2: Threat Policies - Anti-Spam ========== */
const THREAT_POLICIES_STEPS = [
  {
    id: 1,
    name: 'antispam_step1_navigate',
    title: 'Anti-Spam Politikalarına Git',
    description: 'Anti-Spam politikalarına gitmek için "Sayfaya Git" butonuna tıklayın',
    navigate: 'https://security.microsoft.com/antispam',
    validation: () => {
      return document.location.href.includes('/antispam')
    },
    isNavigation: true
  },
  {
    id: 2,
    name: 'antispam_step2_select_checkbox',
    title: 'Connection Filter Policy Checkbox',
    description: 'Connection Filter Policy satırının checkbox\'ını seçin',
    target: {
      selector: 'div.ms-DetailsRow div[data-automationid="DetailsRowCheck"]',
      textMatch: /Connection filter policy/i,
      customFinder: () => {
        // "Connection filter policy" metnini içeren row'u bul
        const rows = document.querySelectorAll('div.ms-DetailsRow')
        for (const row of rows) {
          const text = row.textContent || ''
          if (text.includes('Connection filter policy')) {
            // Bu row'un checkbox'ını bul
            const checkbox = row.querySelector('div[data-automationid="DetailsRowCheck"]')
            if (checkbox) return checkbox
          }
        }
        return null
      },
      fallback: [
        'div.ms-DetailsRow-cellCheck div[role="radio"][data-automationid="DetailsRowCheck"]:nth-of-type(2)',
        'div.ms-DetailsRow:nth-child(2) div[data-automationid="DetailsRowCheck"]',
        'div.checkCell-924 div[data-automationid="DetailsRowCheck"]',
        'div[data-automationid="DetailsRowCheck"]:nth-of-type(2)'
      ]
    },
    tooltip: 'Connection Filter Policy checkbox\'ını seçin',
    autoClick: false,
    validation: () => {
      // Seçili checkbox var mı kontrol et
      const checkedBoxes = document.querySelectorAll('div.ms-DetailsRow-cellCheck div[data-automationid="DetailsRowCheck"][aria-checked="true"]')
      return checkedBoxes.length > 0
    },
    waitAfterClick: 1000
  },
  {
    id: 3,
    name: 'antispam_step3_click_row',
    title: 'Connection Filter Policy',
    description: 'Connection filter policy (Varsayılan) satırına tıklayın',
    target: {
      selector: 'span.scc-list-first-column',
      textMatch: /Connection filter policy/i,
      fallback: [
        'div[data-automationid="DetailsRowCell"] span.scc-list-first-column',
        'span.scc-list-first-column',
        'div.ms-DetailsRow-cell span'
      ]
    },
    tooltip: 'Connection filter policy\'ye tıklayın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('button[aria-label*="Edit connection filter"]')
    },
    waitAfterClick: 2000
  },
  {
    id: 4,
    name: 'antispam_step4_edit_button',
    title: 'Edit Connection Filter',
    description: 'Edit connection filter policy butonuna tıklayın',
    target: {
      selector: 'button[aria-label="Edit connection filter policy"]',
      textMatch: /Edit connection filter/i,
      fallback: [
        'button[aria-label*="Edit connection"]',
        'button.ms-Link[aria-label*="Edit"]'
      ]
    },
    tooltip: 'Edit connection filter policy\'ye tıklayın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('textarea[aria-label*="IP"], input[aria-label*="IP"]')
    },
    waitAfterClick: 2000
  },
  {
    id: 5,
    name: 'antispam_step5_add_ips',
    title: 'IP Adresleri Ekle',
    description: 'IP adreslerini "Always allow messages from the following IP addresses" kısmına ekleyin (Her IP yeni satıra)',
    target: {
      selector: 'label.ms-Label[style*="margin-top"]',
      textMatch: /Always allow messages/i,
      fallback: [
        'input.ms-BasePicker-input',
        'textarea.ms-TextField-field',
        'textarea',
        'input[type="text"]'
      ]
    },
    tooltip: 'IP adreslerini girin (Her satıra bir IP)',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input.ms-BasePicker-input') ||
                    document.querySelector('textarea.ms-TextField-field') ||
                    document.querySelector('textarea')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500,
    isLabelStep: true  // Bu step label içeriyor, input'u bul
  },
  {
    id: 6,
    name: 'antispam_step6_safe_list',
    title: 'Turn on Safe List',
    description: '"Turn on safe list" checkbox\'ını işaretleyin',
    target: {
      selector: 'label.ms-Checkbox-label[for*="checkbox"]',
      textMatch: /Turn on safe list/i,
      fallback: [
        'input[type="checkbox"]',
        '.ms-Checkbox-label',
        '.ms-Checkbox input'
      ]
    },
    tooltip: 'Turn on safe list checkbox\'ını işaretleyin',
    autoClick: false,
    validation: () => {
      const checkbox = Array.from(document.querySelectorAll('input[type="checkbox"]')).find(el => {
        const label = el.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent : el.parentElement?.textContent
        return label && /Turn on safe list/i.test(label)
      })
      return checkbox && checkbox.checked
    },
    waitAfterClick: 500
  },
  {
    id: 7,
    name: 'antispam_step7_save',
    title: 'Kaydet',
    description: 'Save (Kaydet) butonuna tıklayarak işlemi tamamlayın',
    target: {
      selector: 'span.ms-Button-label:contains("Kaydet"), span.ms-Button-label:contains("Save")',
      textMatch: /Kaydet|Save/i,
      fallback: [
        'button[aria-label*="Save"]',
        'button.ms-Button--primary',
        'span.ms-Button-label'
      ]
    },
    tooltip: 'Kaydet butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'antispam_summary',
    title: 'Tamamlandı! ✅',
    description: 'Anti-Spam yapılandırması başarıyla tamamlandı',
    isSummary: true
  }
]

/* ========== WORKFLOW 3: Safe Links ========== */
const SAFE_LINKS_STEPS = [
  {
    id: 1,
    name: 'safelinks_step1_navigate',
    title: 'Security Center',
    description: 'Microsoft Security & Compliance Center\'a gidin',
    navigate: 'https://security.microsoft.com/threatpolicy',
    validation: () => {
      return document.location.href.includes('/threatpolicy')
    }
  },
  {
    id: 2,
    name: 'safelinks_step2_email_collab',
    title: 'E-posta ve İşbirliği',
    description: 'Email & Collaboration sekmesini açın',
    target: {
      selector: 'button[aria-label*="E-posta"]',
      fallback: [
        'button[aria-label*="Email"]',
        'button[data-icon-name="Mail"]'
      ]
    },
    tooltip: 'E-posta ve işbirliği\'ne tıklayın',
    autoClick: true,
    validation: () => {
      const btn = document.querySelector('button[aria-label*="posta"], button[aria-label*="Email"]')
      return btn && btn.getAttribute('aria-expanded') === 'true'
    },
    waitAfterClick: 1000
  },
  {
    id: 3,
    name: 'safelinks_step3_policies',
    title: 'Policies & Rules',
    description: 'Policies and rules > Threat Policies kısmına gidin',
    target: {
      selector: 'a[href*="threatpolicy"]',
      textMatch: /Threat policies/i,
      fallback: [
        'a[href*="policy"]'
      ]
    },
    tooltip: 'Threat Policies\'e tıklayın',
    autoClick: false,
    validation: () => {
      return document.location.href.includes('/threatpolicy')
    },
    waitAfterClick: 2000
  },
  {
    id: 4,
    name: 'safelinks_step4_safe_links',
    title: 'Safe Links',
    description: 'Safe Links\'e tıklayın',
    target: {
      selector: 'a:contains("Safe Links")',
      textMatch: /Safe Links/i,
      fallback: [
        'a[href*="safelinks"]',
        'button:contains("Safe Links")'
      ]
    },
    tooltip: 'Safe Links\'e tıklayın',
    autoClick: false,
    validation: () => {
      return document.location.href.includes('safelinks') || 
             document.querySelector('[aria-label*="Safe Links"]')
    },
    waitAfterClick: 2000
  },
  {
    id: 5,
    name: 'safelinks_step5_create',
    title: 'Create Butonu',
    description: 'Create butonuna tıklayın',
    target: {
      selector: 'button:contains("Create")',
      textMatch: /Create/i,
      fallback: [
        'button[aria-label*="Create"]',
        'button.ms-Button--primary'
      ]
    },
    tooltip: 'Create butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('[role="dialog"], .ms-Panel')
    },
    waitAfterClick: 2000
  },
  {
    id: 6,
    name: 'safelinks_step6_name',
    title: 'İsim ve Açıklama',
    description: 'Bir isim ve açıklama ekleyin',
    target: {
      selector: 'input[placeholder*="name"], input[aria-label*="Name"]',
      fallback: [
        'input[type="text"]',
        'textarea'
      ]
    },
    tooltip: 'İsim girin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[placeholder*="name"], input[type="text"]')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    waitAfterClick: 500
  },
  {
    id: 7,
    name: 'safelinks_step7_next1',
    title: 'Next (1)',
    description: 'Next butonuna tıklayın',
    target: {
      selector: 'button:contains("Next")',
      textMatch: /Next/i,
      fallback: [
        'button[aria-label*="Next"]',
        'button.ms-Button--primary'
      ]
    },
    tooltip: 'Next butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'safelinks_step8_domain',
    title: 'Domain Ekle',
    description: 'Şirket domaininizi ekleyin',
    target: {
      selector: 'input[aria-label*="domain"]',
      fallback: [
        'input.ms-BasePicker-input',
        'input[type="text"]'
      ]
    },
    tooltip: 'Domain ekleyin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[aria-label*="domain"], input.ms-BasePicker-input')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    waitAfterClick: 500
  },
  {
    id: 8,
    name: 'safelinks_step9_next2',
    title: 'Next (2)',
    description: 'Next butonuna tıklayın',
    target: {
      selector: 'button:contains("Next")',
      textMatch: /Next/i,
      fallback: [
        'button[aria-label*="Next"]'
      ]
    },
    tooltip: 'Next\'e tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 9,
    name: 'safelinks_step10_deselect_options',
    title: 'Seçenekleri Kaldır',
    description: '"Track user clicks" ve "Office 365 Apps" seçeneklerini deselect edin',
    target: {
      selector: 'input[type="checkbox"][aria-label*="Track"]',
      fallback: [
        'input[type="checkbox"]'
      ]
    },
    tooltip: 'Track user clicks seçeneğini kaldırın',
    autoClick: false,
    validation: () => {
      const checkbox = document.querySelector('input[type="checkbox"][aria-label*="Track"]')
      return checkbox && !checkbox.checked
    },
    waitAfterClick: 500
  },
  {
    id: 10,
    name: 'safelinks_step11_add_urls',
    title: 'Phishing Domain Ekle',
    description: 'Do not rewrite the following URLs kısmına *.domain.com/* formatında ekleyin',
    target: {
      selector: 'textarea[aria-label*="URL"], input[aria-label*="URL"]',
      fallback: [
        'textarea',
        'input.ms-BasePicker-input'
      ]
    },
    tooltip: 'Phishing domainlerini ekleyin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('textarea[aria-label*="URL"], textarea')
      return input && input.value && input.value.includes('*.')
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },
  {
    id: 11,
    name: 'safelinks_step12_next3',
    title: 'Next (3)',
    description: 'Next butonuna tıklayın',
    target: {
      selector: 'button:contains("Next")',
      textMatch: /Next/i,
      fallback: [
        'button[aria-label*="Next"]'
      ]
    },
    tooltip: 'Next\'e tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 13,
    name: 'safelinks_step13_submit',
    title: 'Submit',
    description: 'Submit diyerek işlemi tamamlayın',
    target: {
      selector: 'button:contains("Submit")',
      textMatch: /Submit/i,
      fallback: [
        'button[aria-label*="Submit"]',
        'button.ms-Button--primary'
      ]
    },
    tooltip: 'Submit butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 14,
    name: 'safelinks_summary',
    title: 'Tamamlandı! ✅',
    description: 'Safe Links yapılandırması tamamlandı. Birkaç saat içinde etkili olacaktır.',
    isSummary: true
  }
]

/* ========== WORKFLOW 4: Spam Filter Bypass ========== */
const SPAM_FILTER_BYPASS_STEPS = [
  {
    id: 1,
    name: 'spambypass_step1_navigate',
    title: 'Admin Portalına Git',
    description: 'Exchange Admin Portalına gitmek için "Sayfaya Git" butonuna tıklayın',
    navigate: 'https://admin.exchange.microsoft.com/#/transportrules',
    validation: () => {
      return document.location.href.includes('admin.exchange.microsoft.com')
    },
    isNavigation: true
  },
  {
    id: 2,
    name: 'spambypass_step2_mail_flow',
    title: 'Mail Flow Menüsü',
    description: 'Mail flow butonuna tıklayın',
    target: {
      selector: 'button[data-value="mailflownode"]',
      textMatch: /Mail flow/i,
      fallback: [
        'button[aria-label*="mailflownode"]',
        'button[name="Mail flow"]',
        'button[data-automation-id*="mailflow"]'
      ]
    },
    tooltip: 'Mail flow menüsünü açın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('a[data-value="transportrules"]') || document.location.href.includes('transportrules')
    },
    waitAfterClick: 1000
  },
  {
    id: 3,
    name: 'spambypass_step3_rules',
    title: 'Rules Sayfası',
    description: 'Rules kısmına gidin',
    target: {
      selector: 'a[data-value="transportrules"]',
      textMatch: /Rules/i,
      fallback: [
        'a[name="Rules"]',
        'a#transportrules',
        'a[data-automation-id*="transportrules"]'
      ]
    },
    tooltip: 'Rules\'e tıklayın',
    autoClick: false,
    validation: () => {
      return document.location.href.includes('transportrules')
    },
    waitAfterClick: 2000
  },
  {
    id: 4,
    name: 'spambypass_step4_add_rule',
    title: 'Yeni Kural Ekle',
    description: '+ Add a rule butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Add"]',
      textMatch: /Add a rule/i,
      fallback: [
        'button[name*="Add"]',
        'button:contains("Add a rule")',
        'button.ms-Button--primary'
      ]
    },
    tooltip: '+  Add a rule butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('button[aria-label*="Bypass"]') || document.location.href.includes('new')
    },
    waitAfterClick: 2000
  },
  {
    id: 5,
    name: 'spambypass_step5_create_rule',
    title: 'Create A New Rule',
    description: 'Açılan menüden "Create a new rule" seçeneğini seçin',
    target: {
      selector: 'span.ms-ContextualMenu-itemText.label-685',
      textMatch: /Create a new rule/i,
      fallback: [
        'span.ms-ContextualMenu-itemText:contains("Create a new rule")',
        'a:contains("Create a new rule")',
        'div[role="menuitem"]:contains("Create a new rule")',
        'button:contains("Create a new rule")',
        'a:contains("new rule")'
      ]
    },
    tooltip: '"Create a new rule" seçeneğini tıklayın',
    autoClick: true,
    validation: () => {
      return document.location.href.includes('new') || document.querySelector('input[placeholder*="name"]')
    },
    waitAfterClick: 4000
  },
  {
    id: 6,
    name: 'spambypass_step6_rule_name',
    title: 'Kural İsmi',
    description: 'Beyaz liste kuralı için bir isim girin: "Keepnet_Whitelist_AllEdges"',
    target: {
      selector: 'input[data-automation-id="EditTransportRule_Name_TextField"]',
      fallback: [
        'input[placeholder*="name"]',
        'input[aria-label*="name"]',
        'input[aria-label*="Name"]',
        'input[type="text"]:first-of-type'
      ]
    },
    tooltip: 'Kural adını girin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[data-automation-id="EditTransportRule_Name_TextField"]')
      return input && input.value && input.value.length > 0
    },
    waitAfterClick: 1000,
    criticalStep: true
  },
  {
    id: 7,
    name: 'spambypass_step7_apply_rule_if',
    title: 'Apply This Rule If',
    description: '"Apply this rule if..." kısmını ayarlayın - The sender > IP address seçeneğini tıklayın',
    target: {
      selector: 'span.ms-Dropdown-title',
      textMatch: /Select one/i,
      fallback: [
        'span[id*="Dropdown"][id*="option"]',
        'button[aria-label*="Apply this rule"]',
        'button:contains("Apply this rule")',
        'button[aria-label*="condition"]'
      ]
    },
    tooltip: '"Apply this rule if..." dropdown"ını tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 1000
  },
  {
    id: 8,
    name: 'spambypass_step8_select_sender',
    title: 'The Sender Seçeneği',
    description: '"The sender" seçeneğini seçin',
    target: {
      selector: 'span.ms-Dropdown-optionText.dropdownOptionText-777',
      textMatch: /The sender/i,
      fallback: [
        'span.ms-Dropdown-optionText:contains("The sender")',
        'div[role="option"]:contains("The sender")',
        'button:contains("The sender")'
      ]
    },
    tooltip: '"The sender" seçeneğine tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 1000
  },
  {
    id: 9,
    name: 'spambypass_step9_open_dropdown',
    title: 'İkinci Dropdown Açılsın',
    description: '"Select one" dropdown"ını açın',
    target: {
      selector: 'span.ms-Dropdown-titleIsPlaceHolder',
      textMatch: /Select one/i,
      fallback: [
        'span[id*="Dropdown"][id*="option"]',
        'span.ms-Dropdown-title.ms-Dropdown-titleIsPlaceHolder'
      ]
    },
    tooltip: '"Select one" dropdown"ını tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 1000
  },
  {
    id: 10,
    name: 'spambypass_step10_select_ip_range',
    title: 'IP Address Condition',
    description: '"IP address is in any of these ranges or exactly matches" seçeneğini seçin',
    target: {
      selector: 'span.ms-Dropdown-optionText:contains("IP address is in any of these ranges or exactly matches")',
      textMatch: /IP address is in any of these ranges/i,
      fallback: [
        'span.ms-Dropdown-optionText.dropdownOptionText-777',
        'span.ms-Dropdown-optionText:contains("IP address")',
        'div[role="option"]:contains("IP address")',
        'button:contains("IP address")'
      ]
    },
    tooltip: 'IP address seçeneğine tıklayın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 1000
  },
  {
    id: 11,
    name: 'spambypass_step11_enter_ip',
    title: 'IP Adreslerini Gir',
    description: 'IP adreslerini girin: 149.72.161.59, 149.72.42.201, 149.72.154.87',
    target: {
      selector: 'input[data-automation-id="SenderIpRanges_Input"]',
      fallback: [
        'input[placeholder*="IPv4 or IPv6"]',
        'input.ms-BasePicker-input',
        'textarea.ms-TextField-field',
        'input[aria-label*="IP"]',
        'textarea'
      ]
    },
    tooltip: 'IP adreslerini girin (Her satıra bir IP)',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[data-automation-id="SenderIpRanges_Input"]')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500,
    isLabelStep: false
  },
  {
    id: 12,
    name: 'spambypass_step12_add_ip',
    title: 'Add IP',
    description: 'IP adresini eklemek için "Add" tuşuna basın',
    target: {
      selector: 'button[aria-label*="Add"]',
      textMatch: /Add/i,
      fallback: [
        'span.ms-Button-label:contains("Add")',
        'button:contains("Add")',
        'button[data-automation-id*="Add"]'
      ]
    },
    tooltip: '"Add" tuşuna tıklayın',
    autoClick: true,
    validation: () => {
      return true
    },
    waitAfterClick: 1000
  },
  {
    id: 13,
    name: 'spambypass_step13_save_ip',
    title: 'Save IP',
    description: 'IP adresini kaydetmek için "Save" tuşuna basın',
    target: {
      selector: 'span.ms-Button-label:contains("Save")',
      textMatch: /Save/i,
      fallback: [
        'button:contains("Save")',
        'button[data-automation-id*="Save"]'
      ]
    },
    tooltip: '"Save" tuşuna tıklayın',
    autoClick: true,
    validation: () => {
      return true
    },
    waitAfterClick: 1500
  },
  {
    id: 14,
    name: 'spambypass_step14_do_following',
    title: 'Do The Following',
    description: '"Do the following" kısmında Modify the message properties > Set SCL > -1 ve Bypass spam filtering seçeneğini ayarlayın',
    target: {
      selector: 'button[aria-label*="Do the following"]',
      textMatch: /Do the following/i,
      fallback: [
        'button:contains("Do the following")',
        'button[aria-label*="action"]'
      ]
    },
    tooltip: '"Do the following" ayarlarını yapın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 15,
    name: 'spambypass_step15_message_header',
    title: 'Message Header Ayarı',
    description: 'Modify the message properties > set a message header > X-MS-Exchange-Organization-BypassClutter = true seçeneğini ayarlayın',
    target: {
      selector: 'button[aria-label*="message header"]',
      textMatch: /message header|set a message/i,
      fallback: [
        'button:contains("message header")',
        'button[aria-label*="header"]'
      ]
    },
    tooltip: 'Message header ayarlarını yapın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 16,
    name: 'spambypass_step16_save_final',
    title: 'Kaydet',
    description: 'Tüm ayarları kaydedip kuralı oluşturun',
    target: {
      selector: 'button[aria-label*="Save"]',
      textMatch: /Save|Kaydet/i,
      fallback: [
        'button.ms-Button--primary',
        'button[type="button"]:contains("Save")'
      ]
    },
    tooltip: 'Kuralı kaydedin',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 3000
  },
  {
    id: 17,
    name: 'spambypass_summary',
    title: 'Tamamlandı! ✅',
    description: 'Spam Filter Bypass kuralı başarıyla oluşturuldu.',
    isSummary: true
  }
]

/* ========== WORKFLOW 5: ATP Link Bypass (SkipSafeLinksProcessing) ========== */
const ATP_LINK_BYPASS_STEPS = [
  {
    id: 1,
    name: 'atplink_step1_add_rule',
    title: 'Yeni Kural Ekle',
    description: 'Exchange Admin Rules sayfasında + Add a rule butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Add"]',
      textMatch: /Add a rule/i,
      fallback: [
        'button[name*="Add"]',
        'button:contains("Add a rule")',
        'button.ms-Button--primary'
      ]
    },
    tooltip: '+ Add a rule butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('input[placeholder*="name"], input[aria-label*="name"]')
    },
    waitAfterClick: 3000
  },
  {
    id: 2,
    name: 'atplink_step2_rule_name',
    title: 'Kural İsmi',
    description: 'Beyaz liste kuralı için bir isim girin (örn: "ATP Link Bypass")',
    target: {
      selector: 'input[placeholder*="name"]',
      fallback: [
        'input[aria-label*="name"]',
        'input[aria-label*="Name"]',
        'input[type="text"]:first-of-type'
      ]
    },
    tooltip: 'Kural adını girin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[placeholder*="name"]') || document.querySelector('input[aria-label*="name"]')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },
  {
    id: 3,
    name: 'atplink_step3_apply_rule_if',
    title: 'Apply This Rule If',
    description: '"Apply this rule if..." > The sender > IP address is in any of these ranges or exactly matches',
    target: {
      selector: 'button[aria-label*="Apply this rule"]',
      textMatch: /Apply this rule if/i,
      fallback: [
        'button:contains("Apply this rule")',
        'button[aria-label*="condition"]'
      ]
    },
    tooltip: '"Apply this rule if..." ayarlarını yapın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 4,
    name: 'atplink_step4_sender_ip',
    title: 'Gönderici IP Adresi',
    description: 'The sender > IP address is seçeneğini ayarlayın ve IP adreslerini girin',
    target: {
      selector: 'input.ms-BasePicker-input',
      fallback: [
        'textarea.ms-TextField-field',
        'input[aria-label*="IP"]',
        'textarea'
      ]
    },
    tooltip: 'IP adreslerini girin (Her satıra bir IP)',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input.ms-BasePicker-input') || document.querySelector('textarea')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },
  {
    id: 5,
    name: 'atplink_step5_do_following',
    title: 'Do The Following',
    description: '"Do the following" > Modify the message properties > Set a message header',
    target: {
      selector: 'button[aria-label*="Do the following"]',
      textMatch: /Do the following/i,
      fallback: [
        'button:contains("Do the following")',
        'button[aria-label*="action"]'
      ]
    },
    tooltip: '"Do the following" ayarlarını yapın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 6,
    name: 'atplink_step6_message_header',
    title: 'Message Header Ayarı',
    description: 'X-MS-Exchange-Organization-SkipSafeLinksProcessing başlığını girin ve 1 değeriyle kaydedin',
    target: {
      selector: 'input[aria-label*="header name"]',
      fallback: [
        'input[placeholder*="header"]',
        'input.ms-TextField-field'
      ]
    },
    tooltip: 'Header name: X-MS-Exchange-Organization-SkipSafeLinksProcessing, Value: 1',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'atplink_step7_save',
    title: 'Kaydet',
    description: 'Kuralı kaydetmek için Save butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Save"]',
      textMatch: /Save|Kaydet/i,
      fallback: [
        'button.ms-Button--primary',
        'button[type="button"]:contains("Save")'
      ]
    },
    tooltip: 'Kuralı kaydedin',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'atplink_summary',
    title: 'Tamamlandı! ✅',
    description: 'ATP Link Bypass (SkipSafeLinksProcessing) kuralı başarıyla oluşturuldu.',
    isSummary: true
  }
]

/* ========== WORKFLOW 6: ATP Attachment Bypass (SkipSafeAttachmentProcessing) ========== */
const ATP_ATTACHMENT_BYPASS_STEPS = [
  {
    id: 1,
    name: 'atpattach_step1_add_rule',
    title: 'Yeni Kural Ekle',
    description: '+ Add a rule butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Add"]',
      textMatch: /Add a rule/i,
      fallback: [
        'button[name*="Add"]',
        'button:contains("Add a rule")',
        'button.ms-Button--primary'
      ]
    },
    tooltip: '+ Add a rule butonuna tıklayın',
    autoClick: false,
    validation: () => {
      return !!document.querySelector('input[placeholder*="name"], input[aria-label*="name"]')
    },
    waitAfterClick: 2000
  },
  {
    id: 2,
    name: 'atpattach_step2_rule_name',
    title: 'Kural İsmi',
    description: 'Beyaz liste kuralı için bir isim girin (örn: "ATP Attachment Bypass")',
    target: {
      selector: 'input[placeholder*="name"]',
      fallback: [
        'input[aria-label*="name"]',
        'input[aria-label*="Name"]',
        'input[type="text"]:first-of-type'
      ]
    },
    tooltip: 'Kural adını girin',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input[placeholder*="name"]') || document.querySelector('input[aria-label*="name"]')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },
  {
    id: 3,
    name: 'atpattach_step3_apply_rule_if',
    title: 'Apply This Rule If',
    description: '"Apply this rule if..." > The sender > IP address is in any of these ranges or exactly matches',
    target: {
      selector: 'button[aria-label*="Apply this rule"]',
      textMatch: /Apply this rule if/i,
      fallback: [
        'button:contains("Apply this rule")',
        'button[aria-label*="condition"]'
      ]
    },
    tooltip: '"Apply this rule if..." ayarlarını yapın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 4,
    name: 'atpattach_step4_sender_ip',
    title: 'Gönderici IP Adresi',
    description: 'The sender > IP address is seçeneğini ayarlayın ve IP adreslerini girin',
    target: {
      selector: 'input.ms-BasePicker-input',
      fallback: [
        'textarea.ms-TextField-field',
        'input[aria-label*="IP"]',
        'textarea'
      ]
    },
    tooltip: 'IP adreslerini girin (Her satıra bir IP)',
    autoClick: false,
    validation: () => {
      const input = document.querySelector('input.ms-BasePicker-input') || document.querySelector('textarea')
      return input && input.value && input.value.length > 0
    },
    realTimeValidation: true,
    criticalStep: true,
    waitAfterClick: 500
  },
  {
    id: 5,
    name: 'atpattach_step5_do_following',
    title: 'Do The Following',
    description: '"Do the following" > Modify the message properties > Set a message header',
    target: {
      selector: 'button[aria-label*="Do the following"]',
      textMatch: /Do the following/i,
      fallback: [
        'button:contains("Do the following")',
        'button[aria-label*="action"]'
      ]
    },
    tooltip: '"Do the following" ayarlarını yapın',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 6,
    name: 'atpattach_step6_message_header',
    title: 'Message Header Ayarı',
    description: 'X-MS-Exchange-Organization-SkipSafeAttachmentProcessing başlığını girin ve 1 değeriyle kaydedin',
    target: {
      selector: 'input[aria-label*="header name"]',
      fallback: [
        'input[placeholder*="header"]',
        'input.ms-TextField-field'
      ]
    },
    tooltip: 'Header name: X-MS-Exchange-Organization-SkipSafeAttachmentProcessing, Value: 1',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'atpattach_step7_save',
    title: 'Kaydet',
    description: 'Kuralı kaydetmek için Save butonuna tıklayın',
    target: {
      selector: 'button[aria-label*="Save"]',
      textMatch: /Save|Kaydet/i,
      fallback: [
        'button.ms-Button--primary',
        'button[type="button"]:contains("Save")'
      ]
    },
    tooltip: 'Kuralı kaydedin',
    autoClick: false,
    validation: () => {
      return true
    },
    waitAfterClick: 2000
  },
  {
    id: 7,
    name: 'atpattach_summary',
    title: '🎊 Tebrikler! Tüm Adımları Tamamladınız!',
    description: 'ATP Attachment Bypass kuralı başarıyla oluşturuldu. Office 365 ortamında IP adreslerini beyaz listeye aldınız ve güvenlik simülasyonları, spam filtreleme ve tehdit öncesi (ATP) özelliklerini başarıyla yapılandırdınız!',
    isSummary: true
  }
]

/* ========== STORAGE HELPERS ========== */
const Storage = {
  async get(key) {
    return new Promise((resolve) => {
        chrome.storage.local.get([key], (result) => {
          resolve(result[key] || null)
        })
    })
  },
  
  async set(key, value) {
    return new Promise((resolve) => {
        chrome.storage.local.set({ [key]: value }, () => resolve(true))
    })
  }
}

/* ========== ANIMATION UTILITIES ========== */
const AnimationUtils = {
  // Framer Motion benzeri spring animasyon
  animate(element, animation, duration = 300, easing = 'cubic-bezier(0.34, 1.56, 0.64, 1)') {
    if (!element) return
    
    const animations = {
      'fadeIn': 'keepnet-fade-in',
      'fadeInUp': 'keepnet-fade-in-up',
      'slideInRight': 'keepnet-slide-in-right',
      'slideInBottom': 'keepnet-slide-in-bottom',
      'scaleIn': 'keepnet-scale-in',
      'rotateIn': 'keepnet-rotate-in',
      'pulse': 'keepnet-pulse',
      'bounce': 'keepnet-bounce',
      'shake': 'keepnet-shake'
    }
    
    const animationName = animations[animation] || animation
    
    element.style.animation = `${animationName} ${duration}ms ${easing} forwards`
    element.style.opacity = '1'
    
    return new Promise(resolve => {
      setTimeout(() => {
        element.style.animation = ''
        resolve()
      }, duration)
    })
  },
  
  // Stagger animasyon (çocukları sırayla animasyon yap)
  async staggerChildren(parent, animation, staggerDelay = 50) {
    if (!parent) return
    
    const children = Array.from(parent.children)
    for (let i = 0; i < children.length; i++) {
      await Utils.sleep(staggerDelay)
      this.animate(children[i], animation, 300)
    }
  },
  
  // Smooth scroll to element
  scrollToElement(element, offset = -100) {
    if (!element) return
    
    const elementPosition = element.getBoundingClientRect().top
    const offsetPosition = elementPosition + window.pageYOffset + offset
    
    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    })
  },
  
  // Highlight element with animation
  highlightElement(element) {
    if (!element) return
    
    element.classList.add('keepnet-highlight')
    this.animate(element, 'pulse', 600)
    this.scrollToElement(element)
  },
  
  // Remove highlight with fade out
  removeHighlight(element) {
    if (!element) return
    
    element.style.animation = 'keepnet-fade-out 300ms ease-out forwards'
    setTimeout(() => {
      element.classList.remove('keepnet-highlight')
      element.style.animation = ''
    }, 300)
  },
  
  // Progress bar animation
  animateProgressBar(element, from, to, duration = 500) {
    if (!element) return
    
    const startTime = performance.now()
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      
      // Easing function (easeOutCubic)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = from + (to - from) * eased
      
      element.style.width = `${current}%`
      
      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }
    
    requestAnimationFrame(animate)
  },
  
  // Counter animation
  animateCounter(element, from, to, duration = 1000, suffix = '') {
    if (!element) return
    
    const startTime = performance.now()
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round(from + (to - from) * eased)
      
      element.textContent = current + suffix
      
      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }
    
    requestAnimationFrame(animate)
  },
  
  // Confetti effect for completion
  showConfetti(container) {
    const colors = ['#7c3aed', '#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd']
    const confettiCount = 50
    
    for (let i = 0; i < confettiCount; i++) {
      setTimeout(() => {
        const confetti = document.createElement('div')
        confetti.style.cssText = `
          position: fixed;
          width: 10px;
          height: 10px;
          background: ${colors[Math.floor(Math.random() * colors.length)]};
          top: 50%;
          left: 50%;
          border-radius: 50%;
          pointer-events: none;
          z-index: 999999;
        `
        
        container.appendChild(confetti)
        
        const angle = Math.random() * Math.PI * 2
        const velocity = 15 + Math.random() * 15
        const tx = Math.cos(angle) * velocity * 30
        const ty = Math.sin(angle) * velocity * 30
        
        confetti.animate([
          { transform: 'translate(0, 0) scale(0)', opacity: 1 },
          { transform: `translate(${tx}px, ${ty}px) scale(1)`, opacity: 0 }
        ], {
          duration: 1000 + Math.random() * 500,
          easing: 'cubic-bezier(0, .9, .57, 1)'
        }).onfinish = () => confetti.remove()
      }, i * 10)
    }
  }
}

/* ========== UTILITY FUNCTIONS ========== */
const Utils = {
  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  },
  
  findElement(target) {
    if (!target) return null
    
    // customFinder varsa önce onu dene
    if (target.customFinder && typeof target.customFinder === 'function') {
      try {
        const el = target.customFinder()
        if (el && this.isVisible(el)) {
          console.log('[Keepnet] Element found with customFinder')
          return el
        }
      } catch (e) {
        console.warn('[Keepnet] customFinder error:', e)
      }
    }
    
    // Önce selector dene (text match olmadan)
    if (target.selector && !target.textMatch) {
      try {
        // :contains() gibi pseudo-selector'ları temizle
        const cleanSelector = target.selector.replace(/:contains\([^)]+\)/g, '')
        if (cleanSelector.trim()) {
          const el = document.querySelector(cleanSelector)
          if (el && this.isVisible(el)) return el
        }
      } catch (e) {}
    }
    
    // Text match varsa
    if (target.textMatch) {
      const regex = typeof target.textMatch === 'string' 
        ? new RegExp(target.textMatch, 'i') 
        : target.textMatch
      
      // Önce selector ile sınırla (eğer varsa)
      let candidates = []
      
      if (target.selector) {
        const selectorBase = target.selector.replace(/:contains\([^)]+\)/g, '').trim()
        if (selectorBase) {
          try {
            candidates = Array.from(document.querySelectorAll(selectorBase))
          } catch (e) {}
        }
      }
      
      // Selector yoksa veya bulunamadıysa fallback dene
      if (candidates.length === 0 && target.fallback) {
        const fallbacks = Array.isArray(target.fallback) ? target.fallback : [target.fallback]
        
        for (const fb of fallbacks) {
          const fallbackBase = fb.replace(/:contains\([^)]+\)/g, '').trim()
          if (fallbackBase) {
            try {
              const fbCandidates = Array.from(document.querySelectorAll(fallbackBase))
              if (fbCandidates.length > 0) {
                candidates = fbCandidates
                break
              }
            } catch (e) {}
          }
        }
      }
      
      // Hiçbiri yoksa tüm elementleri ara
      if (candidates.length === 0) {
        candidates = Array.from(document.querySelectorAll('button, a, span, div[role="tab"], [role="button"]'))
      }
      
      // Text match ile filtrele
      for (const el of candidates) {
        const text = el.textContent || el.innerText || ''
        if (regex.test(text) && this.isVisible(el)) {
          return el
        }
      }
    }
    
    // Fallback dene (text match olmadan) - array veya string olabilir
    if (target.fallback) {
      const fallbacks = Array.isArray(target.fallback) ? target.fallback : [target.fallback]
      
      for (const fb of fallbacks) {
        try {
          const cleanFallback = fb.replace(/:contains\([^)]+\)/g, '').trim()
          if (cleanFallback) {
            const el = document.querySelector(cleanFallback)
            if (el && this.isVisible(el)) {
              console.log('[Keepnet] Element found with fallback:', fb)
              return el
            }
          }
        } catch (e) {
          console.warn('[Keepnet] Fallback selector error:', fb)
        }
      }
    }
    
    return null
  },
  
  isVisible(el) {
    if (!el) return false
    return !!(el.offsetWidth && el.offsetHeight && el.offsetParent)
  },
  
  scrollToElement(el) {
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

/* ========== SCREENSHOT MANAGER ========== */
class ScreenshotManager {
  constructor() {
    this.screenshots = {}
  }
  
  async init() {
    this.screenshots = await Storage.get(STORAGE_KEYS.SCREENSHOTS) || {}
  }
  
  async capture(stepName) {
    try {
      return new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'captureScreenshot',
          stepName: stepName
        }, (response) => {
          resolve(response?.dataUrl || null)
        })
      })
    } catch (error) {
      console.error("[Keepnet] Screenshot error:", error)
      return null
    }
  }
  
  async save(stepName, dataUrl, validationResult = {}) {
    this.screenshots[stepName] = {
      dataUrl,
      timestamp: new Date().toISOString(),
      validation: validationResult
    }
    
    await Storage.set(STORAGE_KEYS.SCREENSHOTS, this.screenshots)
    console.log(`[Keepnet] Screenshot saved: ${stepName}.png`)
  }
  
  getAll() {
    return this.screenshots
  }
}

/* ========== AUTO CLICK ENGINE ========== */
class AutoClickEngine {
  constructor() {
    this.timeout = null
    this.countdown = null
    this.onTimeout = null
  }
  
  start(element, delay, callback) {
    this.stop()
    
    let remaining = delay
    this.onTimeout = callback
    
    // Countdown göster
    this.countdown = setInterval(() => {
      remaining -= 1000
      if (remaining <= 0) {
        clearInterval(this.countdown)
      } else {
        console.log(`[Keepnet] Auto-click in ${remaining / 1000}s...`)
      }
    }, 1000)
    
    // Timeout
    this.timeout = setTimeout(() => {
      console.log("[Keepnet] Auto-clicking element:", element)
      this.clickElement(element)
      if (callback) callback()
    }, delay)
  }
  
  stop() {
    if (this.timeout) {
      clearTimeout(this.timeout)
      this.timeout = null
    }
    if (this.countdown) {
      clearInterval(this.countdown)
      this.countdown = null
    }
  }
  
  clickElement(el) {
    if (!el) return
    
    try {
      // Mouse events dispatch et
      const rect = el.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      
      const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true,
        clientX: centerX,
        clientY: centerY
      })
      
      el.dispatchEvent(clickEvent)
      
      // Fallback
      if (el.click) {
        el.click()
      }
    } catch (e) {
      console.error("[Keepnet] Click error:", e)
    }
  }
}

/* ========== FLOATING PANEL (SOL-ALT) ========== */
class FloatingPanel {
  constructor() {
    this.container = null
    this.header = null
    this.body = null
    this.footer = null
    this.isDragging = false
    this.dragOffset = { x: 0, y: 0 }
    this.position = { x: 20, y: window.innerHeight - PANEL_SIZE.height - 20 } // SOL-ALT
  }
  
  async init() {
    const savedState = await Storage.get(STORAGE_KEYS.PANEL_STATE)
    if (savedState?.position) {
      this.position = savedState.position
    }
    
    this.createPanel()
    this.attachEventListeners()
    this.injectStyles()
  }
  
  createPanel() {
    if (this.container) return
    
    // Duplicate panel kontrolü
    const existingPanel = document.querySelector('#keepnet-floating-panel')
    if (existingPanel) {
      console.log("[Keepnet] 🧹 Duplicate panel detected, removing existing one")
      existingPanel.remove()
    }
    
    this.container = document.createElement('div')
    this.container.id = 'keepnet-floating-panel'
    this.container.style.cssText = `
      position: fixed !important;
      top: ${this.position.y}px !important;
      left: ${this.position.x}px !important;
      width: ${PANEL_SIZE.width}px !important;
      height: ${PANEL_SIZE.height}px !important;
      background: white !important;
      border-radius: 12px !important;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.1) !important;
      z-index: 2147483647 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      opacity: 0 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      transform: translateX(100px) scale(0.95) !important;
      transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
    `
    
    console.log("[Keepnet] Panel created at:", this.position)
    
    // Trigger entrance animation
    requestAnimationFrame(() => {
      this.container.style.opacity = '1'
      this.container.style.transform = 'translateX(0) scale(1)'
    })
    
    // Header
    this.header = document.createElement('div')
    this.header.style.cssText = `
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 12px 14px;
      cursor: move;
      display: flex;
      align-items: center;
      justify-content: space-between;
      user-select: none;
    `
    
    this.header.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <div style="font-size: 16px;">🛡️</div>
        <div>
          <div style="font-size: 13px; font-weight: 600;">Keepnet White List</div>
          <div style="font-size: 11px; opacity: 0.85;" id="keepnet-step-indicator">Adım 0 / ${TOTAL_STEPS}</div>
        </div>
      </div>
      <button id="keepnet-close-btn" style="
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
      ">×</button>
    `
    
    // Progress bar
    const progressBar = document.createElement('div')
    progressBar.style.cssText = `
      width: 100%;
      height: 3px;
      background: rgba(0,0,0,0.1);
    `
    progressBar.innerHTML = `
      <div id="keepnet-progress-bar" style="
        width: 0%;
        height: 100%;
        background: #22c55e;
        transition: width 0.4s ease;
      "></div>
    `
    this.header.appendChild(progressBar)
    
    // Body
    this.body = document.createElement('div')
    this.body.id = 'keepnet-panel-body'
    this.body.style.cssText = `
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      background: #f9fafb;
    `
    
    // Footer
    this.footer = document.createElement('div')
    this.footer.id = 'keepnet-panel-footer'
    this.footer.style.cssText = `
      padding: 12px 14px;
      background: white;
      border-top: 1px solid #e5e7eb;
      display: flex;
      gap: 8px;
      justify-content: space-between;
    `
    
    this.footer.innerHTML = `
      <button id="keepnet-prev-btn" class="keepnet-btn keepnet-btn-secondary" style="flex: 1;">
        ← Geri
      </button>
      <button id="keepnet-next-btn" class="keepnet-btn keepnet-btn-primary" style="flex: 2;">
        Devam Et →
      </button>
      <button id="keepnet-summary-btn" class="keepnet-btn keepnet-btn-secondary" style="flex: 1; font-size: 11px;" title="Tamamlanmamış adımları atla ve özet rapora git">
        📊 Özet
      </button>
    `
    
    this.container.appendChild(this.header)
    this.container.appendChild(this.body)
    this.container.appendChild(this.footer)
    
    console.log("[Keepnet] Appending panel to body...")
    document.body.appendChild(this.container)
    console.log("[Keepnet] Panel appended! Visible:", this.container.offsetWidth > 0)
    
    // Force visibility check
    setTimeout(() => {
      if (this.container.style.display === 'none' || !this.container.offsetWidth) {
        console.warn("[Keepnet] Panel not visible! Forcing...")
        this.container.style.display = 'flex'
        this.container.style.opacity = '1'
        this.container.style.visibility = 'visible'
      }
    }, 100)
  }
  
  attachEventListeners() {
    // Dragging
    this.header.addEventListener('mousedown', (e) => {
      if (e.target.id === 'keepnet-close-btn') return
      this.isDragging = true
      this.dragOffset = {
        x: e.clientX - this.position.x,
        y: e.clientY - this.position.y
      }
    })
    
    document.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return
      
      this.position = {
        x: e.clientX - this.dragOffset.x,
        y: e.clientY - this.dragOffset.y
      }
      
      this.updatePosition()
    })
    
    document.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false
        this.saveState()
      }
    })
    
    // Close button
    const closeBtn = document.getElementById('keepnet-close-btn')
    if (closeBtn) {
      closeBtn.addEventListener('click', async (e) => {
        e.preventDefault()
        e.stopPropagation()
        console.log("[Keepnet] Close button clicked")
        this.container.style.display = 'none'
        
        // Panel kapatıldığında state'i kaydet
        await Storage.set('keepnet_panel_visible_state', false)
        await Storage.set('keepnet_user_closed_panel', true)
        console.log("[Keepnet] ✅ Panel state saved as closed")
        
        // 10 saniye sonra otomatik olarak tekrar açılabilir hale getir
        setTimeout(async () => {
          await Storage.set('keepnet_user_closed_panel', false)
          console.log("[Keepnet] 🔄 Panel can be reopened after user close")
        }, 10000)
      })
    }
  }
  
  updatePosition() {
    if (this.container) {
      this.container.style.left = `${this.position.x}px`
      this.container.style.top = `${this.position.y}px`
    }
  }
  
  setContent(html) {
    this.body.innerHTML = html
  }
  
  updateProgress(current, total) {
    const percent = Math.round((current / total) * 100)
    
    const progressBar = document.getElementById('keepnet-progress-bar')
    if (progressBar) {
      const currentWidth = parseInt(progressBar.style.width) || 0
      AnimationUtils.animateProgressBar(progressBar, currentWidth, percent, 600)
      
      // Add shimmer effect on progress
      progressBar.style.background = `linear-gradient(90deg, 
        #22c55e 0%, 
        #16a34a 50%, 
        #22c55e 100%)`
      progressBar.style.backgroundSize = '200% 100%'
      progressBar.style.animation = 'keepnet-shimmer 2s linear infinite'
    }
    
    const indicator = document.getElementById('keepnet-step-indicator')
    if (indicator) {
      indicator.style.transition = 'all 0.3s ease'
      indicator.textContent = `Adım ${current} / ${total}`
      AnimationUtils.animate(indicator, 'pulse', 300)
    }
  }
  
  showError(message) {
    const existing = this.body.querySelector('.keepnet-error-message')
    if (existing) {
      AnimationUtils.animate(existing, 'shake', 500)
      return
    }
    
    const errorEl = document.createElement('div')
    errorEl.className = 'keepnet-error-message'
    errorEl.style.cssText = `
      background: #fee2e2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 12px;
      font-size: 13px;
      font-weight: 500;
      opacity: 0;
      transform: translateY(-10px);
    `
    errorEl.textContent = message
    
    this.body.insertBefore(errorEl, this.body.firstChild)
    
    // Animate entrance
    AnimationUtils.animate(errorEl, 'fadeInUp', 400)
  }
  
  showSuccess(message) {
    const existing = this.body.querySelector('.keepnet-success-message')
    if (existing) existing.remove()
    
    const successEl = document.createElement('div')
    successEl.className = 'keepnet-success-message'
    successEl.style.cssText = `
      background: #d1fae5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 12px;
      font-size: 13px;
      font-weight: 500;
      opacity: 0;
      transform: scale(0.9);
    `
    successEl.textContent = message
    
    this.body.insertBefore(successEl, this.body.firstChild)
    
    // Animate entrance with scale
    AnimationUtils.animate(successEl, 'scaleIn', 500)
  }
  
  async saveState() {
    await Storage.set(STORAGE_KEYS.PANEL_STATE, {
      position: this.position
    })
  }
  
  injectStyles() {
    if (document.getElementById('keepnet-styles')) {
      console.log("[Keepnet] Styles already injected")
      return
    }
    
    console.log("[Keepnet] Injecting styles...")
    const style = document.createElement('style')
    style.id = 'keepnet-styles'
    style.textContent = `
      .keepnet-btn {
        padding: 8px 14px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 500;
        border: none;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
      }
      
      .keepnet-btn-primary {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
      
      .keepnet-btn-primary:hover {
        opacity: 0.9;
        transform: translateY(-1px);
      }
      
      .keepnet-btn-secondary {
        background: white;
        color: #374151;
        border: 1px solid #d1d5db;
      }
      
      .keepnet-btn-secondary:hover {
        background: #f3f4f6;
      }
      
      #keepnet-panel-body::-webkit-scrollbar {
        width: 6px;
      }
      
      #keepnet-panel-body::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 3px;
      }
      
      .keepnet-highlight {
        outline: 4px solid #10b981 !important;
        outline-offset: 4px !important;
        background-color: rgba(16, 185, 129, 0.15) !important;
        box-shadow: 
          0 0 0 6px rgba(16, 185, 129, 0.3),
          0 0 20px rgba(16, 185, 129, 0.5),
          inset 0 0 20px rgba(16, 185, 129, 0.1) !important;
        position: relative !important;
        z-index: 999998 !important;
        animation: keepnet-pulse 2s ease-in-out infinite !important;
        cursor: pointer !important;
        transform: scale(1.02) !important;
        transition: all 0.3s ease !important;
      }
      
      @keyframes keepnet-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }
      
      @keyframes keepnet-bounce {
        0%, 100% { 
          transform: translateY(0px); 
          opacity: 1;
        }
        50% { 
          transform: translateY(-8px); 
          opacity: 0.8;
        }
      }
      
      .keepnet-tooltip {
        position: fixed;
        background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 12px;
        font-size: 16px;
        font-weight: 600;
        pointer-events: none;
        z-index: 1000000;
        box-shadow: 0 8px 24px rgba(124, 58, 237, 0.5), 0 0 0 2px rgba(255,255,255,0.8);
        white-space: nowrap;
        animation: keepnet-tooltip-pulse 2s ease-in-out infinite;
      }
      
      .keepnet-tooltip::before {
        content: '→';
        display: inline-block;
        margin-right: 8px;
        font-size: 20px;
        animation: keepnet-bounce 1s ease-in-out infinite;
      }
      
      @keyframes keepnet-tooltip-pulse {
        0%, 100% { 
          transform: scale(1);
          box-shadow: 0 8px 24px rgba(124, 58, 237, 0.5), 0 0 0 2px rgba(255,255,255,0.8);
        }
        50% { 
          transform: scale(1.05);
          box-shadow: 0 12px 32px rgba(124, 58, 237, 0.7), 0 0 0 3px rgba(255,255,255,1);
        }
      }
    `
    
    document.head.appendChild(style)
  }
}

/* ========== MAIN ORCHESTRATOR ========== */
class KeepnetAssistant {
  constructor() {
    this.panel = null
    this.autoClick = null
    this.screenshots = null
    this.currentStep = 0
    this.stepResults = {}
    this.highlightedElement = null
    this.tooltip = null
    this.validationInterval = null
    this.currentWorkflow = WORKFLOW_STEPS  // Aktif workflow
    this.workflowName = 'WORKFLOW_1'  // Workflow adı
  }
  
  async init() {
    try {
      console.log("[Keepnet] Initializing assistant...")
      
      // Hangi workflow'dayız? URL'ye göre belirle
      const currentUrl = window.location.href
      const nextWorkflowName = await Storage.get('keepnet_next_workflow')
      
      if (nextWorkflowName) {
        // Yeni workflow başlatılıyor
        console.log("[Keepnet] 🚀 Starting new workflow from storage:", nextWorkflowName)
        
        if (nextWorkflowName === 'WORKFLOW_2') {
          this.currentWorkflow = THREAT_POLICIES_STEPS
          this.workflowName = 'WORKFLOW_2'
        } else if (nextWorkflowName === 'WORKFLOW_3') {
          this.currentWorkflow = SAFE_LINKS_STEPS
          this.workflowName = 'WORKFLOW_3'
        } else if (nextWorkflowName === 'WORKFLOW_4') {
          this.currentWorkflow = SPAM_FILTER_BYPASS_STEPS
          this.workflowName = 'WORKFLOW_4'
          console.log("[Keepnet] ✅ WORKFLOW_4 (Spam Filter Bypass) selected!")
        } else if (nextWorkflowName === 'WORKFLOW_5') {
          this.currentWorkflow = ATP_LINK_BYPASS_STEPS
          this.workflowName = 'WORKFLOW_5'
          console.log("[Keepnet] ✅ WORKFLOW_5 (ATP Link Bypass) selected!")
        } else if (nextWorkflowName === 'WORKFLOW_6') {
          this.currentWorkflow = ATP_ATTACHMENT_BYPASS_STEPS
          this.workflowName = 'WORKFLOW_6'
          console.log("[Keepnet] ✅ WORKFLOW_6 (ATP Attachment Bypass) selected!")
        }
        
        // Workflow değiştiği için tüm state'i temizle
        console.log("[Keepnet] 🧹 Clearing all state for new workflow...")
        this.currentStep = 0
        this.stepResults = {}
        await Storage.set(STORAGE_KEYS.CURRENT_STEP, 0)
        await Storage.set(STORAGE_KEYS.STEP_RESULTS, {})
        
        // ⚠️ ÖNEMLI: nextWorkflowName varsa, URL kontrolünü ATLAMA!
        // Workflow zaten yukarıda seçildi, URL'ye bakmaya gerek yok
      } else {
        // nextWorkflowName YOK, URL'ye göre workflow belirle
        if (currentUrl.includes('/antispam')) {
          console.log("[Keepnet] Detected Anti-Spam page, setting WORKFLOW_2")
          this.currentWorkflow = THREAT_POLICIES_STEPS
          this.workflowName = 'WORKFLOW_2'
        } else if (currentUrl.includes('/safelinks') || currentUrl.includes('/threatpolicy')) {
          console.log("[Keepnet] Detected Safe Links page, setting WORKFLOW_3")
          this.currentWorkflow = SAFE_LINKS_STEPS
          this.workflowName = 'WORKFLOW_3'
        } else if (currentUrl.includes('admin.exchange.microsoft.com')) {
          console.log("[Keepnet] Detected Exchange Admin page, setting WORKFLOW_4 (default)")
          // Exchange admin sayfasında varsayılan olarak WORKFLOW_4
          this.currentWorkflow = SPAM_FILTER_BYPASS_STEPS
          this.workflowName = 'WORKFLOW_4'
        } else {
          console.log("[Keepnet] Default to WORKFLOW_1 (Phishing Simulation)")
          this.currentWorkflow = WORKFLOW_STEPS
          this.workflowName = 'WORKFLOW_1'
        }
      }
      
      console.log("[Keepnet] Current workflow:", this.workflowName)
      
      // Load saved progress (ama sadece yeni workflow değilse)
      if (!nextWorkflowName) {
      const saved = await Storage.get(STORAGE_KEYS.CURRENT_STEP)
      if (saved && saved > 0) {
        this.currentStep = saved
          console.log("[Keepnet] 📂 Loaded saved step:", saved)
      } else {
        this.currentStep = 1
      }
      
      const savedResults = await Storage.get(STORAGE_KEYS.STEP_RESULTS)
        if (savedResults) {
          this.stepResults = savedResults
          console.log("[Keepnet] 📂 Loaded saved results")
        }
      } else {
        // Yeni workflow başlatıyoruz, saved state yükleme
        this.currentStep = 1
        console.log("[Keepnet] 🆕 New workflow, starting from step 1")
      }
      
      // Initialize components
      // Önce mevcut panel'i kontrol et ve temizle
      const existingPanel = document.querySelector('#keepnet-floating-panel')
      if (existingPanel) {
        console.log("[Keepnet] 🧹 Removing existing panel to prevent duplicates")
        existingPanel.remove()
      }
      
      this.panel = new FloatingPanel()
      await this.panel.init()
      
      // Panel açıldığında state'i kaydet
      await Storage.set('keepnet_panel_visible_state', true)
      console.log("[Keepnet] ✅ Panel state saved as visible")
      
      this.autoClick = new AutoClickEngine()
      
      this.screenshots = new ScreenshotManager()
      await this.screenshots.init()
      
      // Attach button handlers
      this.attachButtonHandlers()
      
      // Global fonksiyonları tanımla (summary ekranı için)
      this.setupGlobalFunctions()
      
      // ✅ YENİ: "Git ve Düzelt" modunu kontrol et
      const fixingStep = await Storage.get('keepnet_fixing_step')
      if (fixingStep) {
        console.log("[Keepnet] 🔧 Fixing mode detected! Going to step:", fixingStep)
        
        // Fixing flag'ini temizle
        await Storage.set('keepnet_fixing_step', null)
        
        // Footer'ı göster
        const footer = document.getElementById('keepnet-panel-footer')
        if (footer) {
          footer.style.display = 'flex'
        }
        
        // Direkt adıma git
        await this.executeStep(fixingStep)
        return
      }
      
      // Start first step (navigation step ise 2. adımdan başla)
      const firstStep = this.currentWorkflow[this.currentStep - 1]
      if (firstStep && firstStep.isNavigation && this.currentStep === 1) {
        // Navigation adımını atla, 2. adıma geç
        console.log("[Keepnet] Skipping navigation step, starting from step 2")
        this.currentStep = 2
        await Storage.set(STORAGE_KEYS.CURRENT_STEP, 2)
        await this.executeStep(2)
      } else {
        // Normal şekilde başlat
      await this.executeStep(this.currentStep)
      }
      
      console.log("[Keepnet] Assistant ready!")
    } catch (error) {
      console.error("[Keepnet] Init error:", error)
      alert("Keepnet Asistanı başlatılamadı. Lütfen sayfayı yenileyip tekrar deneyin.\n\nHata: " + error.message)
    }
  }
  
  setupGlobalFunctions() {
    const assistant = this
    
    console.log("[Keepnet] setupGlobalFunctions() called")
    
    // Global function - Sonraki workflow'a git
    window.keepnetContinueWorkflow = async () => {
      console.log("[Keepnet] keepnetContinueWorkflow() called!")
      console.log("[Keepnet] Current workflow:", assistant.workflowName)
      
      try {
        let nextWorkflow = null
        let nextWorkflowName = ''
        
        console.log("[Keepnet] 🔍 Determining next workflow from:", assistant.workflowName)
        
        // ✅ DOĞRU SIRALAMA
        if (assistant.workflowName === 'WORKFLOW_1') {
          console.log("[Keepnet] Starting WORKFLOW_2...")
          nextWorkflow = THREAT_POLICIES_STEPS
          nextWorkflowName = 'WORKFLOW_2'
          
        } else if (assistant.workflowName === 'WORKFLOW_2') {
          console.log("[Keepnet] Starting WORKFLOW_3...")
          nextWorkflow = SAFE_LINKS_STEPS
          nextWorkflowName = 'WORKFLOW_3'
          
        } else if (assistant.workflowName === 'WORKFLOW_3') {
          console.log("[Keepnet] Starting WORKFLOW_4...")
          nextWorkflow = SPAM_FILTER_BYPASS_STEPS
          nextWorkflowName = 'WORKFLOW_4'
          
        } else if (assistant.workflowName === 'WORKFLOW_4') {
          console.log("[Keepnet] Starting WORKFLOW_5...")
          nextWorkflow = ATP_LINK_BYPASS_STEPS
          nextWorkflowName = 'WORKFLOW_5'
          
        } else if (assistant.workflowName === 'WORKFLOW_5') {
          // 🎯 WORKFLOW_5 -> WORKFLOW_6 AYNI SAYFADA!
          console.log("[Keepnet] Starting WORKFLOW_6 on SAME PAGE...")
          nextWorkflow = ATP_ATTACHMENT_BYPASS_STEPS
          nextWorkflowName = 'WORKFLOW_6'
          
          // ⚡ ÖNEMLI: Aynı sayfada workflow değiştir!
          assistant.currentWorkflow = nextWorkflow
          assistant.workflowName = nextWorkflowName
          assistant.currentStep = 0
          assistant.stepResults = {}
          
          await Storage.set(STORAGE_KEYS.CURRENT_STEP, 0)
          await Storage.set(STORAGE_KEYS.STEP_RESULTS, {})
          await Storage.set('keepnet_next_workflow', null)
          
          // Footer'ı göster
          const footer = document.getElementById('keepnet-panel-footer')
          if (footer) {
            footer.style.display = 'flex'
          }
          
          console.log("[Keepnet] 🚀 Starting WORKFLOW_6 Step 1...")
          await assistant.executeStep(1)
          console.log("[Keepnet] ✅ WORKFLOW_6 started!")
          return // 🛑 Burada return et, sayfa değiştirme!
          
        } else if (assistant.workflowName === 'WORKFLOW_6') {
          console.log("[Keepnet] 🎉 All workflows completed!")
          assistant.panel?.showSuccess('✅ Tüm workflow\'lar tamamlandı!')
          return
        }
        
        // ❌ WORKFLOW_5 değilse, diğer workflow'lar için normal akış
        if (!nextWorkflow) {
          console.error("[Keepnet] No next workflow found!")
          return
        }
        
        // Step results'ı temizle
        assistant.stepResults = {}
        await Storage.set(STORAGE_KEYS.STEP_RESULTS, {})
        
        // Yeni workflow'u storage'a kaydet
        await Storage.set('keepnet_next_workflow', nextWorkflowName)
        
        // İlk adım navigation mı?
        const firstStep = nextWorkflow[0]
        
        if (firstStep.isNavigation && firstStep.navigate) {
          console.log("[Keepnet] First step is navigation, going to:", firstStep.navigate)
          
          await Storage.set(STORAGE_KEYS.CURRENT_STEP, 1)
          
          const currentUrl = window.location.href
          const targetUrl = firstStep.navigate
          
          console.log("[Keepnet] Current URL:", currentUrl)
          console.log("[Keepnet] Target URL:", targetUrl)
          
          // Farklı sayfaya git
          console.log("[Keepnet] Navigating to:", targetUrl)
          window.location.href = targetUrl
          
        } else {
          // Navigation yoksa aynı sayfada devam et
          console.log("[Keepnet] No navigation step, starting on same page...")
          
          const footer = document.getElementById('keepnet-panel-footer')
          if (footer) {
            footer.style.display = 'flex'
          }
          
          assistant.currentWorkflow = nextWorkflow
          assistant.workflowName = nextWorkflowName
          assistant.currentStep = 0
          await Storage.set(STORAGE_KEYS.CURRENT_STEP, 0)
          
          console.log("[Keepnet] 🚀 Starting", nextWorkflowName, "...")
          await assistant.executeStep(1)
          console.log("[Keepnet] ✅ Step 1 executed!")
        }
        
      } catch (error) {
        console.error("[Keepnet] Error continuing workflow:", error)
        assistant.panel?.showError(`❌ Hata: ${error.message}`)
      }
    }
    
    // ✅ YENİ: Akıllı "Git ve Düzelt" sistemi
    window.keepnetGoToStep = async (stepId, workflowName) => {
      console.log(`[Keepnet] Git ve Düzelt: Step ${stepId}, Workflow: ${workflowName}`)
      
      // Hangi workflow'dayız?
      const targetWorkflow = workflowName || assistant.workflowName
      
      // Workflow'a göre steps array'ini al
      let stepsArray = null
      let baseUrl = ''
      
      switch (targetWorkflow) {
        case 'WORKFLOW_1':
          stepsArray = WORKFLOW_STEPS
          baseUrl = 'https://security.microsoft.com'
          break
        case 'WORKFLOW_2':
          stepsArray = THREAT_POLICIES_STEPS
          baseUrl = 'https://security.microsoft.com/antispam'
          break
        case 'WORKFLOW_3':
          stepsArray = SAFE_LINKS_STEPS
          baseUrl = 'https://security.microsoft.com/threatpolicy'
          break
        case 'WORKFLOW_4':
          stepsArray = SPAM_FILTER_BYPASS_STEPS
          baseUrl = 'https://admin.exchange.microsoft.com/#/transportrules'
          break
        case 'WORKFLOW_5':
          stepsArray = ATP_LINK_BYPASS_STEPS
          baseUrl = 'https://admin.exchange.microsoft.com/#/transportrules'
          break
        case 'WORKFLOW_6':
          stepsArray = ATP_ATTACHMENT_BYPASS_STEPS
          baseUrl = 'https://admin.exchange.microsoft.com/#/transportrules'
          break
      }
      
      if (!stepsArray) {
        console.error("[Keepnet] Unknown workflow:", targetWorkflow)
        alert('Bilinmeyen workflow!')
        return
      }
      
      // Target step'i bul
      const targetStep = stepsArray[stepId - 1]
      if (!targetStep) {
        console.error("[Keepnet] Step not found:", stepId)
        alert('Adım bulunamadı!')
        return
      }
      
      // Step'in navigate URL'i var mı?
      const targetUrl = targetStep.navigate || baseUrl
      const currentUrl = window.location.href
      
      console.log(`[Keepnet] Target URL: ${targetUrl}`)
      console.log(`[Keepnet] Current URL: ${currentUrl}`)
      
      // Workflow değiştiriyorsak, önce workflow'u kaydet
      if (targetWorkflow !== assistant.workflowName) {
        console.log(`[Keepnet] Switching from ${assistant.workflowName} to ${targetWorkflow}`)
        await Storage.set('keepnet_next_workflow', targetWorkflow)
        await Storage.set('keepnet_fixing_step', stepId)
      } else {
        // Aynı workflow içinde adım değiştirme
        await Storage.set('keepnet_fixing_step', stepId)
      }
      
      // Step'i kaydet
      await Storage.set(STORAGE_KEYS.CURRENT_STEP, stepId)
      
      // Farklı sayfadaysak yönlendir
      if (!currentUrl.startsWith(targetUrl.split('?')[0].split('#')[0])) {
        console.log(`[Keepnet] Git ve Düzelt: Navigating to ${targetUrl}`)
        window.location.href = targetUrl
      } else {
        // Aynı sayfadaysak direkt adıma geç
        console.log(`[Keepnet] Git ve Düzelt: Same page, executing step ${stepId}`)
        
        // Workflow değiştiyse güncelle
        if (targetWorkflow !== assistant.workflowName) {
          assistant.currentWorkflow = stepsArray
          assistant.workflowName = targetWorkflow
        }
        
        await assistant.executeStep(stepId)
      }
    }
    
    console.log("[Keepnet] Global functions registered")
  }
  
  attachButtonHandlers() {
    // setTimeout ile bekle ki DOM hazır olsun
    setTimeout(() => {
      const nextBtn = document.getElementById('keepnet-next-btn')
      const prevBtn = document.getElementById('keepnet-prev-btn')
      const summaryBtn = document.getElementById('keepnet-summary-btn')
      
      if (nextBtn) {
        nextBtn.onclick = (e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log("[Keepnet] Next button clicked")
          this.nextStep()
        }
      }
      
      if (prevBtn) {
        prevBtn.onclick = (e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log("[Keepnet] Prev button clicked")
          this.prevStep()
        }
      }
      
      if (summaryBtn) {
        summaryBtn.onclick = (e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log("[Keepnet] Summary button clicked - jumping to summary")
          this.showSummary()
        }
      }
      
      console.log("[Keepnet] Button handlers attached")
    }, 100)
  }
  
  async executeStep(stepNum, customSteps = null) {
    try {
      // Current step'i güncelle ve kaydet
      this.currentStep = stepNum
      await this.saveCurrentStep()
      
      // Hangi steps array'ini kullanacağız?
      if (customSteps) {
        this.currentWorkflow = customSteps
        this.workflowName = customSteps === THREAT_POLICIES_STEPS ? 'WORKFLOW_2' : 
                           customSteps === SAFE_LINKS_STEPS ? 'WORKFLOW_3' : 'WORKFLOW_1'
        console.log(`[Keepnet] Switching to ${this.workflowName}`)
      }
      
      const stepsArray = this.currentWorkflow
      const step = stepsArray[stepNum - 1]
      
      if (!step) {
        console.error("[Keepnet] Step not found:", stepNum)
        return
      }
      
      console.log(`[Keepnet] Executing step ${stepNum}: ${step.title}`)
      
      await Storage.set(STORAGE_KEYS.CURRENT_STEP, stepNum)
      
      // Update panel
      const totalSteps = stepsArray.length
      this.panel.updateProgress(stepNum, totalSteps)
      
      // Footer'ı göster (summary değilse)
      const footer = document.getElementById('keepnet-panel-footer')
      if (footer && !step.isSummary) {
        footer.style.display = 'flex'
      }
      
      // Clear previous highlights
      this.clearHighlight()
      
      // Summary step?
      if (step.isSummary) {
        await this.showSummary()
        return
      }
      
      // Render step content
      this.renderStepContent(step)
      
      // Navigate if needed - AMA sadece navigation step DEĞİLSE otomatik git
      // Navigation step ise butonu göster, kullanıcı bassın
      if (step.navigate && !step.isNavigation) {
        const currentUrl = window.location.href
        const targetUrl = step.navigate
        
        // Daha akıllı URL karşılaştırması
        const needsNavigation = !currentUrl.startsWith(targetUrl.split('?')[0])
        
        if (needsNavigation) {
          console.log(`[Keepnet] Navigating to: ${targetUrl}`)
          window.location.href = targetUrl
          // Wait for load
          await Utils.sleep(2000)
          return
        } else {
          console.log(`[Keepnet] Already on target page, skipping navigation`)
        }
      }
      
      // isNavigation step ise, sadece butonu göster (renderStepContent zaten gösterdi)
      if (step.isNavigation) {
        console.log(`[Keepnet] Navigation step - waiting for user to click button`)
        return
      }
      
      // Wait a bit for page to settle
      await Utils.sleep(500)
      
      // Find and highlight target
      if (step.target) {
        const element = Utils.findElement(step.target)
        
        if (element) {
          this.highlightElement(element, step.tooltip)
          
          // Auto-click?
          if (step.autoClick) {
            this.autoClick.start(element, AUTO_CLICK_TIMEOUT, async () => {
              await this.onElementClicked(step)
            })
          }
          
          // Manual click listener
          element.addEventListener('click', async () => {
            this.autoClick.stop()
            await this.onElementClicked(step)
          }, { once: true })
        } else {
          console.warn("[Keepnet] Element not found:", step.title)
          this.panel.showError(`⚠️ Element bulunamadı: ${step.title}\n\nLütfen manuel olarak devam edin.`)
        }
      }
      
      // Real-time validation?
      if (step.realTimeValidation) {
        this.startRealTimeValidation(step)
      }
      
      // Auto-fill for IP step?
      if (step.autoFill && step.id === 8) {
        this.setupAutoFillForIPs(step)
      }
    } catch (error) {
      console.error("[Keepnet] executeStep error:", error)
      this.panel?.showError(`❌ Hata: ${error.message}`)
    }
  }
  
  renderStepContent(step) {
    let html = `
      <div class="keepnet-step-content">
        <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #111827;">
          ${step.title}
        </h3>
        <p style="margin: 0 0 12px 0; font-size: 13px; color: #6b7280; line-height: 1.5;">
          ${step.description}
        </p>
    `
    
    // Navigation step için "Sayfaya Git" butonu
    if (step.isNavigation && step.navigate) {
      html += `
        <div style="background: linear-gradient(135deg, rgba(124, 58, 237, 0.08), rgba(99, 102, 241, 0.08)); border: 2px solid #7c3aed; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
          <div style="font-size: 13px; font-weight: 600; color: #5b21b6; margin-bottom: 8px;">
            ${step.title}
          </div>
          <button id="keepnet-navigate-btn" data-url="${step.navigate}" style="
            width: 100%;
            background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 10px 16px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 2px 4px rgba(124, 58, 237, 0.3);
          " onmouseover="this.style.transform='scale(1.02)'; this.style.boxShadow='0 4px 8px rgba(124, 58, 237, 0.5)'"
             onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 2px 4px rgba(124, 58, 237, 0.3)'">
            🌐 Sayfaya Git
          </button>
        </div>
      `
    }
    
    // Step 1 Workflow 1 için eski buton (geriye dönük uyumluluk)
    if (step.id === 1 && step.name === 'step1_home') {
      html += `
        <div style="background: linear-gradient(135deg, rgba(124, 58, 237, 0.08), rgba(99, 102, 241, 0.08)); border: 2px solid #7c3aed; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
          <div style="font-size: 13px; font-weight: 600; color: #5b21b6; margin-bottom: 8px;">
            Microsoft Security Center'a git
          </div>
          <button id="keepnet-go-to-security-btn" style="
            width: 100%;
            background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 10px 16px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 2px 4px rgba(124, 58, 237, 0.3);
          " onmouseover="this.style.transform='scale(1.02)'; this.style.boxShadow='0 4px 8px rgba(124, 58, 237, 0.5)'"
             onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 2px 4px rgba(124, 58, 237, 0.3)'">
            🌐 Sayfaya Git
          </button>
        </div>
      `
    }
    
    // IP Adresleri için özel liste (Workflow 1 step 9 veya Workflow 2 step 5)
    if (step.id === 9 || step.name === 'antispam_step5_add_ips') {
      html += `
        <div style="background: linear-gradient(135deg, rgba(124, 58, 237, 0.08), rgba(99, 102, 241, 0.08)); border: 2px solid #7c3aed; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
          <div style="font-size: 13px; font-weight: 600; color: #5b21b6; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
            📋 White List IP Adresleri
          </div>
          <div style="background: white; border-radius: 6px; padding: 8px; margin-bottom: 8px; font-family: 'Courier New', monospace; font-size: 13px; color: #1f2937;">
            <div style="padding: 4px 0;">149.72.161.59</div>
            <div style="padding: 4px 0;">149.72.42.201</div>
            <div style="padding: 4px 0;">149.72.154.87</div>
          </div>
          <button id="keepnet-copy-ips-btn" style="
            width: 100%;
            background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
            color: white;
            border: none;
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 2px 4px rgba(124, 58, 237, 0.3);
          " onmouseover="this.style.transform='scale(1.02)'; this.style.boxShadow='0 4px 8px rgba(124, 58, 237, 0.5)'"
             onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 2px 4px rgba(124, 58, 237, 0.3)'">
            📋 Tümünü Kopyala
          </button>
        </div>
      `
    }
    
    if (step.requiredIPs) {
      html += `
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
          <div style="font-size: 12px; font-weight: 600; color: #1e40af; margin-bottom: 4px;">
            Gerekli IP'ler:
          </div>
          <div style="font-size: 12px; color: #1e3a8a; font-family: monospace;">
            ${step.requiredIPs.map(ip => `• ${ip}`).join('<br>')}
          </div>
        </div>
      `
    }
    
    if (step.autoClick) {
      html += `
        <div style="background: #fef3c7; border: 1px solid #fde68a; border-radius: 6px; padding: 8px; font-size: 11px; color: #92400e;">
          ⏱️ 5 saniye içinde otomatik tıklanacak...
        </div>
      `
    }
    
    html += '</div>'
    
    this.panel.setContent(html)
    
    // Navigation butonları için event listener
      setTimeout(() => {
      const navBtn = document.getElementById('keepnet-navigate-btn')
      if (navBtn) {
        navBtn.addEventListener('click', () => {
          const url = navBtn.getAttribute('data-url')
          console.log('[Keepnet] Navigate button clicked, going to:', url)
          window.location.href = url
        })
      }
      
        const goBtn = document.getElementById('keepnet-go-to-security-btn')
        if (goBtn) {
          goBtn.addEventListener('click', () => {
            console.log('[Keepnet] Sayfaya Git clicked')
            window.location.href = 'https://security.microsoft.com/homepage'
          })
        }
      }, 100)
    
    // IP copy butonu için event listener ekle (Workflow 1 step 9 veya Workflow 2 step 5)
    if (step.id === 9 || step.name === 'antispam_step5_add_ips') {
      setTimeout(() => {
        const copyBtn = document.getElementById('keepnet-copy-ips-btn')
        if (copyBtn) {
          copyBtn.addEventListener('click', () => {
            const ips = '149.72.161.59\n149.72.42.201\n149.72.154.87'
            navigator.clipboard.writeText(ips).then(() => {
              copyBtn.textContent = '✅ Kopyalandı!'
              copyBtn.style.background = 'linear-gradient(135deg, #5b21b6 0%, #4c1d95 100%)'
              setTimeout(() => {
                copyBtn.textContent = '📋 Tümünü Kopyala'
                copyBtn.style.background = 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)'
              }, 2000)
            }).catch(err => {
              console.error('[Keepnet] Clipboard error:', err)
              copyBtn.textContent = '❌ Hata'
              setTimeout(() => {
                copyBtn.textContent = '📋 Tümünü Kopyala'
              }, 2000)
            })
          })
        }
      }, 100)
    }
  }
  
  highlightElement(element, tooltipText) {
    this.clearHighlight()
    
    this.highlightedElement = element
    element.classList.add('keepnet-highlight')
    
    // Animate highlight with pulse
    AnimationUtils.animate(element, 'pulse', 600)
    AnimationUtils.scrollToElement(element)
    
    // Tooltip - element'in üstünde ortalı
    if (tooltipText) {
      const rect = element.getBoundingClientRect()
      
      this.tooltip = document.createElement('div')
      this.tooltip.className = 'keepnet-tooltip'
      this.tooltip.textContent = tooltipText
      this.tooltip.style.opacity = '0'
      this.tooltip.style.transform = 'translateY(10px) scale(0.9)'
      
      // Tooltip'i önce append et ki genişliğini ölçebilelim
      document.body.appendChild(this.tooltip)
      
      // Tooltip genişliğini al
      const tooltipWidth = this.tooltip.offsetWidth
      
      // Element'in üstünde ortalı konumlandır
      const centerX = rect.left + (rect.width / 2) - (tooltipWidth / 2)
      const topY = rect.top - 60 // Element'in 60px üstünde
      
      // Ekran sınırlarını kontrol et
      const finalX = Math.max(10, Math.min(centerX, window.innerWidth - tooltipWidth - 10))
      const finalY = Math.max(10, topY)
      
      this.tooltip.style.top = `${finalY}px`
      this.tooltip.style.left = `${finalX}px`
      
      // Animate tooltip entrance
      AnimationUtils.animate(this.tooltip, 'fadeInUp', 400)
      
      console.log(`[Keepnet] Tooltip positioned at (${finalX}, ${finalY})`)
    }
  }
  
  clearHighlight() {
    if (this.highlightedElement) {
      AnimationUtils.removeHighlight(this.highlightedElement)
      this.highlightedElement = null
    }
    
    if (this.tooltip) {
      this.tooltip.style.animation = 'keepnet-fade-out 200ms ease-out forwards'
      setTimeout(() => {
        this.tooltip?.remove()
      this.tooltip = null
      }, 200)
    }
    
    this.autoClick.stop()
    this.stopRealTimeValidation()
  }
  
  async onElementClicked(step) {
    console.log(`[Keepnet] Element clicked for step ${step.id}`)
    
    // Eğer bir LABEL'a tıklandıysa, altındaki INPUT'u bul ve focus et
    if (this.highlightedElement && this.highlightedElement.tagName === 'LABEL') {
      console.log("[Keepnet] Label clicked, finding input...")
      
      // Label'ın parent container'ını bul (birkaç level yukarı çık)
      let container = this.highlightedElement.closest('div')
      
      // Container içinde input ara - fallback ile
      let input = container?.querySelector('input.ms-BasePicker-input') || 
                  container?.querySelector('input[role="combobox"]') ||
                  container?.querySelector('textarea.ms-TextField-field') ||
                  container?.querySelector('textarea') ||
                  container?.querySelector('input[type="text"]')
      
      // Container'ı yukarı çıkarak bul (3 level kadar)
      if (!input && container) {
        for (let i = 0; i < 3; i++) {
          container = container.parentElement
      if (container) {
            input = container.querySelector('input.ms-BasePicker-input') || 
                      container.querySelector('input[role="combobox"]') ||
                    container.querySelector('textarea.ms-TextField-field') ||
                    container.querySelector('textarea') ||
                      container.querySelector('input[type="text"]')
            if (input) break
          }
        }
      }
        
        if (input) {
          console.log("[Keepnet] Input found, focusing...")
          input.focus()
          input.click()
          
          // Highlight'ı input'a taşı
          this.clearHighlight()
          this.highlightElement(input, `${step.tooltip} (buraya yazın)`)
      } else {
        console.warn("[Keepnet] Input not found for label step")
      }
    }
    
    // Wait if specified
    if (step.waitAfterClick) {
      await Utils.sleep(step.waitAfterClick)
    }
    
    // Validate
    const isValid = await this.validateStep(step)
    
    // Screenshot
    await this.captureScreenshot(step, isValid)
    
    // Save result
    this.stepResults[step.id] = {
      title: step.title,
      valid: isValid,
      timestamp: new Date().toISOString()
    }
    await Storage.set(STORAGE_KEYS.STEP_RESULTS, this.stepResults)
    
    // Clear highlight (eğer valid değilse temizleme, kullanıcı girsin)
    if (isValid) {
      this.clearHighlight()
    }
    
    // OTOMATIK SONRAKI ADIMA GEÇ - Sadece valid ise!
    if (isValid) {
      console.log(`[Keepnet] Step ${step.id} tamamlandı, otomatik sonraki adıma geçiliyor...`)
      await Utils.sleep(500)
      await this.nextStep()
    } else if (step.criticalStep) {
      // Kritik adımda validation başarısızsa uyar
      this.panel.showError(`❌ Lütfen ${step.title} alanını doldurun!`)
    } else {
      // Kritik olmayan adımda da geç
      await Utils.sleep(500)
      await this.nextStep()
    }
  }
  
  async validateStep(step) {
    if (!step.validation) return true
    
    try {
      const result = step.validation()
      return result
    } catch (e) {
      console.error("[Keepnet] Validation error:", e)
      return false
    }
  }
  
  startRealTimeValidation(step) {
    this.stopRealTimeValidation()
    
    this.validationInterval = setInterval(async () => {
      const isValid = await this.validateStep(step)
      
      if (step.id === 8) {
        // IP validation
        const panel = document.querySelector('.ms-Panel-main')
        if (!panel) return
        
        const text = panel.innerText
        const requiredIPs = step.requiredIPs || []
        const found = requiredIPs.filter(ip => text.includes(ip))
        const missing = requiredIPs.filter(ip => !text.includes(ip))
        
        if (missing.length > 0) {
          this.panel.showError(`❌ IP girmeyi unuttunuz: ${missing.join(', ')}`)
        } else {
          this.panel.showSuccess(`✅ Tüm IP'ler eklendi! (${found.length}/3)`)
        }
      }
    }, VALIDATION_INTERVAL)
  }
  
  stopRealTimeValidation() {
    if (this.validationInterval) {
      clearInterval(this.validationInterval)
      this.validationInterval = null
    }
  }
  
  setupAutoFillForIPs(step) {
    const autoFillTimer = setTimeout(async () => {
      // Kullanıcı 10s içinde giriş yapmadı mı?
      const panel = document.querySelector('.ms-Panel-main')
      if (!panel) return
      
      const text = panel.innerText
      const hasAnyIP = step.requiredIPs.some(ip => text.includes(ip))
      
      if (!hasAnyIP) {
        // Otomatik doldur seçeneği sun
        const confirmFill = confirm('IP\'leri otomatik doldurmak ister misiniz?')
        if (confirmFill) {
          await this.autoFillIPs(step.requiredIPs)
        }
      }
    }, step.autoFillDelay || 10000)
    
    // Kullanıcı bir şey girerse timer'ı iptal et
    document.addEventListener('input', () => {
      clearTimeout(autoFillTimer)
    }, { once: true })
  }
  
  async autoFillIPs(ips) {
    // IP input field'ını bul ve doldur
    const panel = document.querySelector('.ms-Panel-main')
    if (!panel) return
    
    const input = panel.querySelector('input[type="text"], textarea')
    if (!input) return
    
    for (const ip of ips) {
      input.value = ip
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
      
      // "Add" butonunu bul ve tıkla
      const addBtn = Array.from(panel.querySelectorAll('button')).find(btn => 
        /Add|Ekle/i.test(btn.textContent)
      )
      if (addBtn) {
        addBtn.click()
      }
      
      await Utils.sleep(500)
    }
    
    this.panel.showSuccess('✅ IP\'ler otomatik eklendi!')
  }
  
  async captureScreenshot(step, isValid) {
    const stepName = step.name
    const dataUrl = await this.screenshots.capture(stepName)
    
    if (dataUrl) {
      await this.screenshots.save(stepName, dataUrl, { valid: isValid })
      console.log(`[Keepnet] Screenshot saved: ${stepName}.png`)
    }
  }
  
  async nextStep() {
    console.log("[Keepnet] Next step clicked")
    
    // Current step validation (sadece uyarı, bloklama yok)
    const currentStepConfig = this.currentWorkflow[this.currentStep - 1]
    if (currentStepConfig && currentStepConfig.validation) {
      const isValid = await this.validateStep(currentStepConfig)
      if (!isValid && currentStepConfig.criticalStep) {
        // Kritik adım tamamlanmamış - sadece uyarı göster
        console.warn("[Keepnet] Critical step not completed, but continuing anyway")
        this.panel.showError(`⚠️ Bu adım tamamlanmamış ama devam ediliyor...`)
      }
    }
    
    // Screenshot current step
    if (currentStepConfig && !currentStepConfig.isSummary) {
      await this.captureScreenshot(currentStepConfig, true)
    }
    
    // Next
    const totalSteps = this.currentWorkflow.length
    if (this.currentStep >= totalSteps) {
      await this.showSummary()
    } else {
      await this.executeStep(this.currentStep + 1)
    }
  }

  setCurrentStep(step) {
    console.log(`[Keepnet] 🔧 Setting current step to: ${step}`)
    console.log(`[Keepnet] Previous step was: ${this.currentStep}`)
    
    this.currentStep = step
    this.saveCurrentStep()
    
    console.log(`[Keepnet] ✅ Current step set to: ${this.currentStep}`)
  }

  async saveCurrentStep() {
    try {
      console.log(`[Keepnet] Saving current step: ${this.currentStep}`)
      
      // Hem chrome.storage hem de localStorage'a kaydet
      await chrome.storage.local.set({ 'keepnet_current_step': this.currentStep })
      localStorage.setItem('keepnet_current_step', this.currentStep.toString())
      
      // Kaydetme işlemini doğrula
      const savedLocal = localStorage.getItem('keepnet_current_step')
      const savedChrome = await chrome.storage.local.get(['keepnet_current_step'])
      
      console.log(`[Keepnet] Step saved to localStorage: "${savedLocal}"`)
      console.log(`[Keepnet] Step saved to chrome.storage:`, savedChrome)
      
      if (savedLocal === this.currentStep.toString() && savedChrome.keepnet_current_step === this.currentStep) {
        console.log(`[Keepnet] ✅ Current step saved successfully: ${this.currentStep}`)
      } else {
        console.error(`[Keepnet] ❌ Step save verification failed! Expected: ${this.currentStep}, Local: ${savedLocal}, Chrome: ${savedChrome.keepnet_current_step}`)
      }
    } catch (error) {
      console.error("[Keepnet] Error saving current step:", error)
    }
  }
  
  async prevStep() {
    if (this.currentStep <= 1) return
    await this.executeStep(this.currentStep - 1)
  }
  
  async showSummary() {
    this.clearHighlight()
    
    // Footer'ı gizle (summary ekranında footer butonu gösterme)
    const footer = document.getElementById('keepnet-panel-footer')
    if (footer) {
      footer.style.display = 'none'
    }
    
    const screenshots = this.screenshots.getAll()
    
    let html = `
      <div class="keepnet-summary">
        <h2 style="margin: 0 0 16px 0; font-size: 16px; color: #111827;">
          📊 Özet Rapor - ${this.workflowName}
        </h2>
        <div style="background: white; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
    `
    
    // Summary adımını hariç tut
    const stepsToShow = this.currentWorkflow.filter(s => !s.isSummary)
    
    for (let i = 0; i < stepsToShow.length; i++) {
      const step = stepsToShow[i]
      const result = this.stepResults[step.id]
      const screenshot = screenshots[step.name]
      
      const status = result?.valid ? '✅' : (result ? '❌' : '⏳')
      
      html += `
        <div style="display: flex; align-items: center; padding: 8px 0; border-bottom: 1px solid #f3f4f6;">
          <div style="font-size: 18px; margin-right: 10px;">${status}</div>
          <div style="flex: 1;">
            <div style="font-size: 13px; font-weight: 500; color: #111827;">
              ${step.title}
            </div>
            ${screenshot ? `<div style="font-size: 11px; color: #6b7280;">Screenshot: ${step.name}.png</div>` : ''}
          </div>
          ${!result?.valid ? `
            <button 
              class="keepnet-goto-step-btn" 
              data-step-id="${step.id}" 
              data-workflow="${this.workflowName}"
              style="
                padding: 4px 8px;
                font-size: 11px;
                background: #667eea;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
              ">Git ve Düzelt</button>
          ` : ''}
        </div>
      `
    }
    
    html += `
        </div>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 10px; font-size: 12px; color: #1e40af;">
          💾 Tüm screenshot'lar chrome.storage'da kaydedildi
        </div>
    `
    
    // WORKFLOW_6 için özel tebrik mesajı
    if (this.workflowName === 'WORKFLOW_6') {
      html += `
        <div style="
          background: linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%);
          border-radius: 12px;
          padding: 20px;
          margin-top: 16px;
          color: white;
          text-align: center;
          box-shadow: 0 4px 16px rgba(124, 58, 237, 0.3);
        ">
          <div style="font-size: 48px; margin-bottom: 12px;">🎊</div>
          <div style="font-size: 18px; font-weight: 700; margin-bottom: 8px;">
            Tebrikler! Tüm Adımları Tamamladınız!
          </div>
          <div style="font-size: 13px; line-height: 1.6; opacity: 0.95;">
            Bu adımlar ile Office 365 ortamında IP adreslerini beyaz listeye aldınız ve<br>
            güvenlik simülasyonları, spam filtreleme ve tehdit öncesi (ATP) özelliklerini<br>
            başarıyla yapılandırdınız!
          </div>
          <div style="font-size: 14px; font-weight: 600; margin-top: 16px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.3);">
            ✅ 6 Workflow Tamamlandı • 62 Adım Başarılı • 🎉
          </div>
        </div>
      `
    }
    
    // Sonraki workflow var mı kontrol et
    let nextWorkflowText = ''
    let hasNextWorkflow = false
    
    console.log("[Keepnet] 🔍 Summary step - Current workflowName:", this.workflowName)
    
    if (this.workflowName === 'WORKFLOW_1') {
      nextWorkflowText = 'Devam Et (Workflow 2: Anti-Spam)'
      hasNextWorkflow = true
    } else if (this.workflowName === 'WORKFLOW_2') {
      nextWorkflowText = 'Devam Et (Workflow 3: Safe Links)'
      hasNextWorkflow = true
    } else if (this.workflowName === 'WORKFLOW_3') {
      nextWorkflowText = 'Devam Et (Workflow 4: Spam Filter Bypass)'
      hasNextWorkflow = true
    } else if (this.workflowName === 'WORKFLOW_4') {
      nextWorkflowText = 'Devam Et (Workflow 5: ATP Link Bypass)'
      hasNextWorkflow = true
    } else if (this.workflowName === 'WORKFLOW_5') {
      nextWorkflowText = 'Devam Et (Workflow 6: ATP Attachment Bypass)'
      hasNextWorkflow = true
      console.log("[Keepnet] ✅ WORKFLOW_5 summary - hasNextWorkflow:", hasNextWorkflow, "nextWorkflowText:", nextWorkflowText)
    } else if (this.workflowName === 'WORKFLOW_6') {
      nextWorkflowText = '🎊 Tebrikler! Tüm Workflow\'lar Tamamlandı'
      hasNextWorkflow = false
    } else {
      nextWorkflowText = '✅ Tüm Workflow\'lar Tamamlandı'
      hasNextWorkflow = false
    }
    
    html += `
        <div style="margin-top: 12px; display: flex; gap: 8px;">
          <button id="keepnet-continue-workflow-btn" ${!hasNextWorkflow ? 'disabled' : ''} class="keepnet-workflow-btn" style="
            flex: 1;
            padding: 10px 16px;
            background: ${hasNextWorkflow ? 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)' : '#9ca3af'};
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: ${hasNextWorkflow ? 'pointer' : 'not-allowed'};
            transition: all 0.2s;
            box-shadow: 0 2px 4px rgba(124, 58, 237, 0.3);
          ">
            ${hasNextWorkflow ? '➡️' : '✅'} ${nextWorkflowText}
          </button>
        </div>
      </div>
    `
    
    this.panel.setContent(html)
    
    // Show confetti celebration ONLY on final workflow! 🎉
    if (this.workflowName === 'WORKFLOW_6') {
      console.log("[Keepnet] 🎊 FINAL WORKFLOW COMPLETED! Showing confetti celebration!")
      setTimeout(() => {
        AnimationUtils.showConfetti(document.body)
      }, 300)
      
      // Extra confetti for final workflow
      setTimeout(() => {
        AnimationUtils.showConfetti(document.body)
      }, 800)
    }
    
    // Animate summary items with stagger
    setTimeout(() => {
      const summaryItems = this.panel.body.querySelectorAll('.keepnet-summary > div > div')
      if (summaryItems.length > 0) {
        AnimationUtils.staggerChildren(summaryItems[0].parentElement, 'fadeInUp', 80)
      }
    }, 100)
    
    // Global fonksiyonları yeniden kaydet (emin olmak için)
    console.log("[Keepnet] Re-registering global functions for summary...")
    this.setupGlobalFunctions()
    
    // Event listeners
    setTimeout(() => {
      // Continue butonu için
      const continueBtn = document.getElementById('keepnet-continue-workflow-btn')
      if (continueBtn && hasNextWorkflow) {
        console.log("[Keepnet] Attaching click handler to continue button")
        
        // Click handler
        continueBtn.addEventListener('click', async (e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log("[Keepnet] Continue workflow button clicked!")
          
          if (typeof window.keepnetContinueWorkflow === 'function') {
            await window.keepnetContinueWorkflow()
          } else {
            console.error("[Keepnet] window.keepnetContinueWorkflow is not a function!")
            alert("Hata: Fonksiyon bulunamadı. Lütfen extension'ı yeniden yükleyin.")
          }
        })
        
        // Hover animations (CSP-safe)
        continueBtn.addEventListener('mouseenter', () => {
          continueBtn.style.transform = 'scale(1.02)'
          continueBtn.style.boxShadow = '0 4px 8px rgba(124, 58, 237, 0.5)'
        })
        
        continueBtn.addEventListener('mouseleave', () => {
          continueBtn.style.transform = 'scale(1)'
          continueBtn.style.boxShadow = '0 2px 4px rgba(124, 58, 237, 0.3)'
        })
        
        console.log("[Keepnet] Click handler and hover effects attached successfully")
      }
      
      // ✅ YENİ: Git ve Düzelt butonları için workflow bilgisiyle
      const gotoButtons = document.querySelectorAll('.keepnet-goto-step-btn')
      gotoButtons.forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.preventDefault()
          e.stopPropagation()
          
          const stepId = parseInt(btn.getAttribute('data-step-id'))
          const workflowName = btn.getAttribute('data-workflow')
          
          console.log(`[Keepnet] Git ve Düzelt clicked: Step ${stepId}, Workflow: ${workflowName}`)
          
          if (typeof window.keepnetGoToStep === 'function') {
            await window.keepnetGoToStep(stepId, workflowName)
          } else {
            console.error("[Keepnet] window.keepnetGoToStep is not a function!")
            alert("Hata: Fonksiyon bulunamadı. Lütfen extension'ı yeniden yükleyin.")
          }
        })
        
        // Hover effect
        btn.addEventListener('mouseenter', () => {
          btn.style.background = '#5b21b6'
          btn.style.transform = 'scale(1.05)'
        })
        
        btn.addEventListener('mouseleave', () => {
          btn.style.background = '#667eea'
          btn.style.transform = 'scale(1)'
        })
      })
      console.log("[Keepnet] Git ve Düzelt handlers attached:", gotoButtons.length)
    }, 100)
    
    console.log("[Keepnet] Summary displayed, global functions:", {
      keepnetContinueWorkflow: typeof window.keepnetContinueWorkflow,
      keepnetGoToStep: typeof window.keepnetGoToStep
    })
  }
  
  async waitForPageLoad() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve()
      } else {
        window.addEventListener('load', resolve, { once: true })
      }
    })
  }
}

/* ========== MESSAGE HANDLERS ========== */
let assistantInstance = null

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log("[Keepnet] Message received:", request.action)
  
  switch (request.action) {
    case 'ping':
      console.log("[Keepnet] Ping received, responding...")
      sendResponse({ ok: true })
      return false
      
    case 'initAssistant':
      console.log("[Keepnet] initAssistant received!")
      if (!assistantInstance) {
        assistantInstance = new KeepnetAssistant()
        assistantInstance.init().then(() => {
          console.log("[Keepnet] Assistant initialized successfully")
          sendResponse({ ok: true })
        }).catch((error) => {
          console.error("[Keepnet] Init failed:", error)
          sendResponse({ ok: false, error: error.message })
        })
        return true // Async response
      } else {
        console.log("[Keepnet] Assistant already running")
        sendResponse({ ok: true })
        return false
      }
      
    case 'screenshotCaptured':
      console.log("[Keepnet] Screenshot captured notification received")
      sendResponse({ ok: true })
      return false
      
    case 'checkPanelState':
      console.log("[Keepnet] Checking panel state...")
      // Panel durumunu kontrol et ve gerekirse geri yükle
      if (window.panelPersistenceManager) {
        const shouldRestore = localStorage.getItem('keepnet_panel_persistent')
        if (shouldRestore === 'true') {
          console.log("[Keepnet] Restoring panel from background check...")
          window.panelPersistenceManager.restorePanelAfterReload()
          localStorage.removeItem('keepnet_panel_persistent')
        }
      }
      sendResponse({ ok: true })
      break
      
    case 'getPanelState':
      const panel = document.querySelector('#keepnet-floating-panel')
      sendResponse({ 
        visible: panel && panel.style.display !== 'none',
        exists: !!panel
      })
      break
      
    case 'getAssistantState':
      sendResponse({ 
        running: !!window.assistantInstance,
        currentStep: window.assistantInstance ? window.assistantInstance.currentStep : 0
      })
      break
      
    case 'autoStartAssistant':
      console.log("[Keepnet] Auto-starting assistant from background...")
      if (window.panelPersistenceManager) {
        window.panelPersistenceManager.autoStartAssistant()
      }
      sendResponse({ ok: true })
      break
  }
  
  return false
})

/* ========== READY ========== */
console.log("[Keepnet] Content script ready! Waiting for initAssistant message...")
console.log("[Keepnet] Current URL:", location.href)

// Sayfa yüklendiğinde assistant'ı restore et
window.addEventListener('load', async () => {
  console.log("[Keepnet] Page loaded, checking for panel state...")
  
  // Panel durumunu kontrol et
  const panelVisible = await Storage.get('keepnet_panel_visible_state')
  const userClosed = await Storage.get('keepnet_user_closed_panel')
  
  console.log("[Keepnet] Panel visible state:", panelVisible)
  console.log("[Keepnet] User closed panel:", userClosed)
  
  // Eğer panel açık olması gerekiyorsa ve kullanıcı kapatmamışsa restore et
  if (panelVisible && !userClosed) {
    console.log("[Keepnet] 🔄 Panel should be visible, restoring assistant...")
    
    // Kısa bekleme, sonra asistan başlat
    setTimeout(async () => {
      chrome.runtime.sendMessage({ action: 'initAssistant' }, (response) => {
        console.log("[Keepnet] initAssistant response:", response)
        
        // Panel'i force visible et
        setTimeout(() => {
          const panel = document.querySelector('#keepnet-floating-panel')
          if (panel) {
            panel.style.display = 'flex'
            panel.style.opacity = '1'
            panel.style.visibility = 'visible'
            panel.style.zIndex = '2147483647'
            console.log("[Keepnet] ✅ Panel restored and made visible!")
          } else {
            console.log("[Keepnet] ❌ Panel not found after initAssistant")
          }
        }, 500)
      })
    }, 1000)
  } else {
    console.log("[Keepnet] Panel not visible or user closed, skipping restore")
  }
})

// Sayfa yüklenince ayrıca kontrol et (load event'i çalışmazsa)
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  console.log("[Keepnet] Document already loaded, checking panel state...")
  
  setTimeout(async () => {
    const panelVisible = await Storage.get('keepnet_panel_visible_state')
    const userClosed = await Storage.get('keepnet_user_closed_panel')
    
    if (panelVisible && !userClosed) {
      console.log("[Keepnet] 🔄 Panel should be visible (document ready), restoring assistant...")
      chrome.runtime.sendMessage({ action: 'initAssistant' })
    }
  }, 500)
}

// TEST: Panel var mı kontrol et (10 saniyede bir)
setInterval(() => {
  const panel = document.querySelector('#keepnet-floating-panel')
  if (panel) {
    console.log("[Keepnet] ✅ Panel exists! Display:", panel.style.display, "Size:", panel.offsetWidth, "x", panel.offsetHeight)
  } else {
    console.log("[Keepnet] ❌ Panel NOT found in DOM!")
  }
}, 10000)

/* ========== PANEL PERSISTENCE SYSTEM ========== */
// Floating panel'in kalıcı olması için sistem
class PanelPersistenceManager {
  constructor() {
    this.isUserClosed = false
    this.panelCheckInterval = null
    this.navigationListeners = []
    this.domObserver = null
    this.clickOutsideListener = null
    this.workflowActive = false
    this.currentStep = 0
    this.panelVisible = false
    this.isRestoring = false
    this.init()
  }

  async init() {
    console.log("[Keepnet] PanelPersistenceManager initialized")
    
    // Panel durumunu yükle
    await this.loadPanelState()
    
    // Kullanıcının panel'i kapatıp kapatmadığını takip et
    this.trackUserCloseAction()
    
    // Sayfa navigasyon olaylarını dinle
    this.setupNavigationListeners()
    
    // DOM değişikliklerini izle
    this.setupDOMObserver()
    
    // Periyodik panel kontrolü
    this.startPanelCheck()
    
    // Sayfa yenilenme olaylarını dinle
    this.setupPageReloadListeners()
    
    // Workflow durumunu takip et
    this.trackWorkflowState()
    
    // Click outside davranışını kontrol et
    this.setupClickOutsideProtection()
    
    // Eğer panel açık olması gerekiyorsa restore et
    if (this.panelVisible && !this.isPanelExists()) {
      console.log("[Keepnet] Panel should be visible but not found, restoring...")
      await this.restorePanel()
    }
  }

  async loadPanelState() {
    try {
      // Önce localStorage'dan dene
      const localState = localStorage.getItem('keepnet_panel_state')
      if (localState) {
        const state = JSON.parse(localState)
        this.panelVisible = state.visible === true
        console.log("[Keepnet] Loaded panel state from localStorage:", state)
        
        // Chrome storage'a da kaydet
        await Storage.set('keepnet_panel_visible_state', this.panelVisible)
        return
      }
      
      // Chrome storage'dan dene
      const panelState = await Storage.get('keepnet_panel_visible_state')
      this.panelVisible = panelState === true
      console.log("[Keepnet] Loaded panel state from chrome.storage:", this.panelVisible)
      
      // localStorage'a da kaydet
      const state = {
        visible: this.panelVisible,
        timestamp: Date.now(),
        url: window.location.href
      }
      localStorage.setItem('keepnet_panel_state', JSON.stringify(state))
    } catch (error) {
      console.error("[Keepnet] Error loading panel state:", error)
      this.panelVisible = false
    }
  }

  async savePanelState(visible) {
    try {
      this.panelVisible = visible
      
      // Hem chrome.storage hem de localStorage'a kaydet
      await Storage.set('keepnet_panel_visible_state', visible)
      
      const state = {
        visible: visible,
        timestamp: Date.now(),
        url: window.location.href
      }
      
      localStorage.setItem('keepnet_panel_state', JSON.stringify(state))
      console.log("[Keepnet] Panel state saved:", state)
    } catch (error) {
      console.error("[Keepnet] Error saving panel state:", error)
    }
  }

  isPanelExists() {
    return document.querySelector('#keepnet-floating-panel')
  }

  isPanelVisible() {
    const panel = this.isPanelExists()
    if (!panel) return false
    
    const style = window.getComputedStyle(panel)
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           panel.offsetWidth > 0
  }

  trackUserCloseAction() {
    // Close butonuna tıklama olayını yakala
    document.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'keepnet-close-btn') {
        console.log("[Keepnet] User manually closed panel")
        this.isUserClosed = true
        
        // Panel durumunu kaydet
        this.savePanelState(false)
        
        // Kullanıcı kapatma durumunu storage'a kaydet
        Storage.set('keepnet_user_closed_panel', true)
        
        // 10 saniye sonra tekrar açılabilir hale getir
        setTimeout(() => {
          this.isUserClosed = false
          Storage.set('keepnet_user_closed_panel', false)
          console.log("[Keepnet] 🔄 Panel can be reopened after user close")
        }, 10000)
      }
    })
  }

  trackWorkflowState() {
    // Workflow durumunu takip et
    setInterval(async () => {
      const currentStep = await Storage.get(STORAGE_KEYS.CURRENT_STEP)
      const nextWorkflow = await Storage.get('keepnet_next_workflow')
      
      this.workflowActive = (currentStep && currentStep > 0) || !!nextWorkflow
      this.currentStep = currentStep || 0
      
      if (this.workflowActive) {
        console.log(`[Keepnet] Workflow active - Step: ${this.currentStep}`)
      }
    }, 1000)
  }

  setupClickOutsideProtection() {
    // Click outside olaylarını yakala ve panel'i koru
    this.clickOutsideListener = (e) => {
      const panel = document.querySelector('#keepnet-floating-panel')
      if (!panel) return
      
      // Panel'in içine tıklanmışsa hiçbir şey yapma
      if (panel.contains(e.target)) return
      
      // Workflow aktifse ve kullanıcı manuel kapatmadıysa panel'i koru
      if (this.workflowActive && !this.isUserClosed) {
        console.log("[Keepnet] Click outside detected during workflow, protecting panel...")
        
        // Panel'in görünür olduğundan emin ol
        if (panel.style.display === 'none' || !panel.offsetWidth) {
          console.log("[Keepnet] Panel was hidden by click outside, restoring...")
          this.ensurePanelVisible()
        }
      }
    }
    
    document.addEventListener('click', this.clickOutsideListener, true)
  }

  setupNavigationListeners() {
    // SPA navigasyon olayları
    const navigationEvents = ['popstate', 'hashchange']
    
    navigationEvents.forEach(eventType => {
      const handler = () => {
        console.log(`[Keepnet] Navigation event detected: ${eventType}`)
        this.handlePageChange()
      }
      
      window.addEventListener(eventType, handler)
      this.navigationListeners.push({ type: eventType, handler })
    })

    // History API için özel dinleyici
    const originalPushState = history.pushState
    const originalReplaceState = history.replaceState
    
    history.pushState = function(...args) {
      originalPushState.apply(history, args)
      console.log("[Keepnet] pushState detected")
      setTimeout(() => {
        if (window.panelPersistenceManager) {
          window.panelPersistenceManager.handlePageChange()
        }
      }, 100)
    }
    
    history.replaceState = function(...args) {
      originalReplaceState.apply(history, args)
      console.log("[Keepnet] replaceState detected")
      setTimeout(() => {
        if (window.panelPersistenceManager) {
          window.panelPersistenceManager.handlePageChange()
        }
      }, 100)
    }
  }

  handlePageChange() {
    console.log("[Keepnet] Page change detected, ensuring panel persistence...")
    
    // Panel durumunu kontrol et
    const panelVisible = Storage.get('keepnet_panel_visible_state')
    const userClosed = Storage.get('keepnet_user_closed_panel')
    
    panelVisible.then(async (visible) => {
      const closed = await userClosed
      
      if (visible && !closed) {
        console.log("[Keepnet] 🔄 Panel should be visible after navigation, ensuring visibility...")
        
        // Kısa bir gecikme ile panel'i kontrol et ve geri getir
        setTimeout(() => {
          this.checkPanelStatus()
        }, 1000)
      } else {
        console.log("[Keepnet] Panel not visible or user closed, skipping navigation restore")
      }
    })
  }

  setupDOMObserver() {
    // DOM değişikliklerini izle
    this.domObserver = new MutationObserver((mutations) => {
      let shouldCheckPanel = false
      
      mutations.forEach((mutation) => {
        // Panel'in kendisi silinmiş mi?
        if (mutation.type === 'childList') {
          mutation.removedNodes.forEach((node) => {
            if (node.id === 'keepnet-floating-panel' || 
                (node.querySelector && node.querySelector('#keepnet-floating-panel'))) {
              shouldCheckPanel = true
            }
          })
        }
        
        // Panel'in style'ı değişmiş mi?
        if (mutation.type === 'attributes' && 
            mutation.target.id === 'keepnet-floating-panel' &&
            mutation.attributeName === 'style') {
          shouldCheckPanel = true
        }
      })
      
      if (shouldCheckPanel) {
        console.log("[Keepnet] DOM change detected, checking panel...")
        setTimeout(() => this.ensurePanelVisible(), 100)
      }
    })
    
    this.domObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class']
    })
  }

  setupPageReloadListeners() {
    // Sayfa yenilenme öncesi
    window.addEventListener('beforeunload', () => {
      console.log("[Keepnet] Page unloading, saving panel state...")
      this.savePanelState(this.isPanelVisible())
    })
    
    // Load event listener'ı kaldırıldı - ana load listener kullanılıyor
  }

  startPanelCheck() {
    // Her 1 saniyede bir panel durumunu kontrol et
    this.panelCheckInterval = setInterval(() => {
      this.checkPanelStatus()
    }, 1000)
  }

  async checkPanelStatus() {
    if (this.isRestoring) {
      return // Zaten restore işlemi devam ediyor
    }

    const panel = this.isPanelExists()
    const isVisible = this.isPanelVisible()
    
    // Panel açık olması gerekiyorsa ama görünmüyorsa restore et
    if (this.panelVisible && (!panel || !isVisible)) {
      console.log("[Keepnet] Panel should be visible but missing/invisible, restoring...")
      await this.restorePanel()
    }
    
    // Workflow aktifse ve panel görünür değilse zorla göster
    if (this.workflowActive && panel && !isVisible) {
      console.log("[Keepnet] Workflow active but panel hidden, forcing visibility...")
      this.ensurePanelVisible()
    }
  }

  async restorePanel() {
    if (this.isRestoring) {
      console.log("[Keepnet] Already restoring panel, skipping...")
      return
    }

    // Kullanıcı manuel kapatmadıysa panel'i geri getir
    const userClosed = await Storage.get('keepnet_user_closed_panel')
    if (userClosed) {
      console.log("[Keepnet] User closed panel, not restoring")
      return
    }
    
    this.isRestoring = true
    console.log("[Keepnet] Restoring panel...")
    
    try {
      // Assistant'ı yeniden başlat
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ action: 'initAssistant' }, (response) => {
          console.log("[Keepnet] Panel restoration response:", response)
          
          // Panel'i force visible et
          setTimeout(() => {
            this.ensurePanelVisible()
            this.isRestoring = false
          }, 500)
        })
      } else {
        // Chrome runtime yoksa direkt panel'i göster
        setTimeout(() => {
          this.ensurePanelVisible()
          this.isRestoring = false
        }, 500)
      }
    } catch (error) {
      console.error("[Keepnet] Error restoring panel:", error)
      this.isRestoring = false
    }
  }

  ensurePanelVisible() {
    const panel = document.querySelector('#keepnet-floating-panel')
    if (panel) {
      console.log("[Keepnet] Making panel visible...")
      panel.style.display = 'flex'
      panel.style.opacity = '1'
      panel.style.visibility = 'visible'
      panel.style.zIndex = '2147483647'
      
      // Panel durumunu kaydet
      this.savePanelState(true)
    } else {
      console.log("[Keepnet] Panel not found, cannot make visible")
    }
  }

  hidePanel() {
    const panel = document.querySelector('#keepnet-floating-panel')
    if (panel) {
      console.log("[Keepnet] Hiding panel...")
      panel.style.display = 'none'
      
      // Panel durumunu kaydet
      this.savePanelState(false)
    }
  }

  restorePanelAfterReload() {
    console.log("[Keepnet] Restoring panel after page reload...")
    
    // Panel'in var olup olmadığını kontrol et
    let panel = document.querySelector('#keepnet-floating-panel')
    
    if (!panel) {
      console.log("[Keepnet] Panel not found, creating new one...")
      // Panel'i yeniden oluştur
      this.createPanel()
      panel = document.querySelector('#keepnet-floating-panel')
    }
    
    if (panel) {
      // Panel'i görünür yap
      panel.style.display = 'flex'
      panel.style.opacity = '1'
      panel.style.visibility = 'visible'
      panel.style.zIndex = '2147483647'
      
      // Pozisyonu geri yükle
      const savedPosition = localStorage.getItem('keepnet_panel_position')
      if (savedPosition) {
        try {
          const position = JSON.parse(savedPosition)
          if (position.x) panel.style.left = position.x
          if (position.y) panel.style.top = position.y
        } catch (e) {
          console.log("[Keepnet] Could not parse saved position")
        }
        localStorage.removeItem('keepnet_panel_position')
      }
      
      // Panel durumunu kaydet
      this.savePanelState(true)
      
      // Otomatik olarak assistant'ı başlat
      this.autoStartAssistant()
      
      console.log("[Keepnet] Panel restored successfully")
    }
  }

  async autoStartAssistant() {
    // Otomatik başlatma sırasında çifte tetiklemeyi engelle
    if (window.__keepnetAutoStartLock) {
      console.log("[Keepnet] ⏳ Auto-start already in progress, skipping duplicate call.");
      return;
    }
    window.__keepnetAutoStartLock = true;

    console.log("[Keepnet] Auto-starting assistant after reload...");

    try {
      // 1) Mevcut step'i yükle
      const currentStep = await this.getCurrentStep();
      console.log(`[Keepnet] 🔍 Current step from storage: ${currentStep}`);

      // 2) Assistant instance hazırla
      if (!window.assistantInstance) {
        console.log("[Keepnet] Creating new assistant instance...");
        window.assistantInstance = new KeepnetAssistant();
      }

      // 3) Initialize
      if (typeof window.assistantInstance.init === "function") {
        await window.assistantInstance.init();
      }
      console.log(
        `[Keepnet] Assistant initialized, current step: ${window.assistantInstance.currentStep}`
      );

      // Küçük yardımcılar
      const safeSetCurrentStep = (n) => {
        if (typeof window.assistantInstance.setCurrentStep === "function") {
          window.assistantInstance.setCurrentStep(n);
          return true;
        }
        // Bazı sürümlerde currentStep doğrudan atanabilir
        if ("currentStep" in window.assistantInstance) {
          window.assistantInstance.currentStep = n;
          return true;
        }
        return false;
      };

      const safeExecuteExactStep = async (n) => {
        // En sağlıklı yol: executeStep(n)
        if (typeof window.assistantInstance.executeStep === "function") {
          return await window.assistantInstance.executeStep(n);
        }
        // Alternatif: runStep(n)
        if (typeof window.assistantInstance.runStep === "function") {
          return await window.assistantInstance.runStep(n);
        }
        // Alternatif: set + executeCurrentStep()
        if (typeof window.assistantInstance.executeCurrentStep === "function") {
          safeSetCurrentStep(n);
          return await window.assistantInstance.executeCurrentStep();
        }
        // Alternatif: runFrom(n) -> n'den itibaren devam eder (yalnızca bu varsa)
        if (typeof window.assistantInstance.runFrom === "function") {
          return await window.assistantInstance.runFrom(n);
        }
        // Yöntem bulunamazsa hata
        throw new Error(
          "No executable method found (executeStep/runStep/executeCurrentStep/runFrom)."
        );
      };

      const safeUpdatePanel = (zeroBasedIndex) => {
        if (typeof this.updatePanelContent === "function") {
          this.updatePanelContent(zeroBasedIndex);
        }
      };

      const safeSyncWorkflow = async (stepNumber1Based) => {
        if (typeof this.syncWorkflowState === "function") {
          await this.syncWorkflowState(stepNumber1Based);
        }
      };

      const safePersistStep = async (n) => {
        // Bu projede adı değişik olabilir; varsa kaydet
        if (typeof this.saveCurrentStep === "function") {
          try {
            await this.saveCurrentStep(n);
          } catch (e) {
            console.warn("[Keepnet] saveCurrentStep failed:", e);
          }
        }
      };

      // 4) Kaldığı adımdan BAŞLAT ve ÇALIŞTIR
      // Not: storage 1-based tutuyorsa currentStep>0 anlamlıdır.
      if (Number.isFinite(currentStep) && currentStep > 0) {
        console.log(
          `[Keepnet] 🎯 Resuming from step ${currentStep} (WILL execute)...`
        );

        // Assistant'ın current step'ini ayarla (çoğu akış 1-based kullanıyor)
        safeSetCurrentStep(currentStep);
        console.log(
          `[Keepnet] Assistant step set to: ${window.assistantInstance.currentStep}`
        );

        // Panel içeriğini güncelle (0-based index için -1)
        safeUpdatePanel(currentStep - 1);
        console.log(`[Keepnet] Panel content updated for step ${currentStep}`);

        // Workflow state senkronizasyonu
        await safeSyncWorkflow(currentStep);
        console.log(`[Keepnet] Workflow synced for step ${currentStep}`);

        // 🔥 Asıl çalışma: tam olarak kaldığımız adımı icra et
        const result = await safeExecuteExactStep(currentStep);
        console.log(
          `[Keepnet] ✅ Executed step ${currentStep} successfully`,
          result ?? ""
        );

        // (Opsiyonel) Step kaydını güncelle (örn. tekrar yüklemede aynı yerde başlamak için)
        await safePersistStep(currentStep);

        console.log(
          `[Keepnet] ✅ Successfully resumed and executed step ${currentStep}`
        );
      } else {
        // Hiç step yoksa baştan başlat ve ilk adımı çalıştır
        console.log("[Keepnet] Starting from beginning and executing step 1...");
        safeSetCurrentStep(1);

        // İlk panel
        safeUpdatePanel(0);
        console.log(`[Keepnet] Panel content updated for step 1`);

        await safeSyncWorkflow(1);
        console.log(`[Keepnet] Workflow synced for step 1`);

        const result = await safeExecuteExactStep(1);
        console.log(`[Keepnet] ✅ Executed step 1 successfully`, result ?? "");

        await safePersistStep(1);
        console.log(`[Keepnet] Started and executed from step 1`);
      }

      console.log("[Keepnet] ✅ Assistant auto-started successfully");
    } catch (error) {
      console.error("[Keepnet] ❌ Auto-start failed:", error);

      // Görünür bir fallback: kullanıcıya en azından paneli göstermek isteyebiliriz
      try {
        const stepForFallback =
          (typeof window.assistantInstance?.currentStep === "number" &&
            window.assistantInstance.currentStep) ||
          1;
        this.updatePanelContent?.(Math.max(0, stepForFallback - 1));
      } catch (e) {
        // sessizce geç
      }
    } finally {
      window.__keepnetAutoStartLock = false;
    }
  }

  async syncWorkflowState(step) {
    try {
      console.log(`[Keepnet] 🔄 Syncing workflow state for step ${step}...`)
      
      // Step bilgilerini al
      const stepInfo = WORKFLOW_STEPS[step - 1] // step 1-based, array 0-based
      if (!stepInfo) {
        console.log(`[Keepnet] ❌ Step info not found for step: ${step}`)
        return
      }
      
      console.log(`[Keepnet] Step info found: ${stepInfo.title}`)
      
      // Panel'i güncelle
      if (window.assistantInstance && window.assistantInstance.panel) {
        const totalSteps = WORKFLOW_STEPS.length
        console.log(`[Keepnet] Updating progress: ${step}/${totalSteps}`)
        window.assistantInstance.panel.updateProgress(step, totalSteps)
        
        // Sadece panel içeriğini güncelle, step'i execute etme
        this.updatePanelContent(step - 1) // 0-based index için -1
        console.log(`[Keepnet] Panel content updated for step ${step}`)
      } else {
        console.log(`[Keepnet] ⚠️ Assistant or panel not found for sync`)
      }
      
      console.log(`[Keepnet] ✅ Workflow state synced for step ${step}`)
    } catch (error) {
      console.error("[Keepnet] ❌ Error syncing workflow state:", error)
    }
  }

  async getCurrentStep() {
    try {
      // Önce localStorage'dan dene
      const localStep = localStorage.getItem('keepnet_current_step')
      console.log(`[Keepnet] localStorage current step: "${localStep}"`)
      
      if (localStep !== null && localStep !== undefined && localStep !== '') {
        const step = parseInt(localStep)
        console.log(`[Keepnet] Parsed step from localStorage: ${step}`)
        return step
      }
      
      // Chrome storage'dan dene
      const result = await chrome.storage.local.get(['keepnet_current_step'])
      console.log(`[Keepnet] Chrome storage result:`, result)
      const chromeStep = result.keepnet_current_step || 0
      console.log(`[Keepnet] Step from chrome storage: ${chromeStep}`)
      return chromeStep
    } catch (error) {
      console.error("[Keepnet] Error getting current step:", error)
      return 0
    }
  }

  updatePanelContent(step) {
    console.log(`[Keepnet] 📝 Updating panel content for step ${step}...`)
    
    const panel = document.querySelector('#keepnet-floating-panel')
    if (!panel) {
      console.log(`[Keepnet] ❌ Panel not found for content update`)
      return
    }
    
    const content = panel.querySelector('#keepnet-panel-content')
    if (!content) {
      console.log(`[Keepnet] ❌ Panel content not found`)
      return
    }
    
    // Step bilgilerini al
    const stepInfo = WORKFLOW_STEPS[step]
    if (!stepInfo) {
      console.log(`[Keepnet] ❌ Step info not found for step ${step}`)
      return
    }
    
    console.log(`[Keepnet] Step info: ${stepInfo.title}`)
    
    // Panel içeriğini güncelle (sadece görüntüleme, execute etme)
    content.innerHTML = `
      <div style="text-align: center; margin-bottom: 20px;">
        <h3 style="color: #0078d4; margin: 0 0 10px 0;">Adım ${step + 1}/${TOTAL_STEPS}</h3>
        <h4 style="color: #333; margin: 0 0 15px 0;">${stepInfo.title}</h4>
        <p style="color: #666; font-size: 14px; margin: 0;">${stepInfo.description}</p>
      </div>
      
      <div style="background: #f0f8ff; padding: 15px; border-radius: 8px; border-left: 4px solid #0078d4;">
        <div style="font-weight: 600; color: #0078d4; margin-bottom: 10px;">
          📍 Kaldığınız yerden devam ediliyor...
        </div>
        <div style="font-size: 13px; color: #666;">
          Sayfa yenilendiğinde otomatik olarak kaldığınız adımdan devam ettiniz.
        </div>
      </div>
      
      <div style="margin-top: 20px; text-align: center;">
        <button onclick="window.assistantInstance && window.assistantInstance.nextStep()" 
                style="background: #0078d4; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-weight: 600;">
          ➡️ Sonraki Adım
        </button>
      </div>
    `
    
    console.log(`[Keepnet] ✅ Panel content updated for step ${step + 1}`)
  }

  createPanel() {
    // Panel HTML'ini oluştur
    const panelHTML = `
      <div id="keepnet-floating-panel" style="
        position: fixed;
        bottom: 20px;
        left: 20px;
        width: ${PANEL_SIZE.width}px;
        height: ${PANEL_SIZE.height}px;
        background: white;
        border: 2px solid #0078d4;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        z-index: 2147483647;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        display: flex;
        flex-direction: column;
        opacity: 1;
        visibility: visible;
        resize: both;
        overflow: hidden;
      ">
        <div style="
          background: linear-gradient(135deg, #0078d4, #106ebe);
          color: white;
          padding: 12px 16px;
          border-radius: 10px 10px 0 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: move;
          user-select: none;
        ">
          <div style="font-weight: 600; font-size: 14px;">
            Keepnet Whitelist Assistant
          </div>
          <div style="display: flex; gap: 8px;">
            <button id="keepnet-minimize-btn" style="
              background: rgba(255,255,255,0.2);
              border: none;
              color: white;
              width: 24px;
              height: 24px;
              border-radius: 4px;
              cursor: pointer;
              font-size: 12px;
            ">−</button>
            <button id="keepnet-close-btn" style="
              background: rgba(255,255,255,0.2);
              border: none;
              color: white;
              width: 24px;
              height: 24px;
              border-radius: 4px;
              cursor: pointer;
              font-size: 12px;
            ">×</button>
          </div>
        </div>
        <div id="keepnet-panel-content" style="
          flex: 1;
          padding: 16px;
          overflow-y: auto;
          background: #f8f9fa;
        ">
          <div style="text-align: center; color: #666; font-size: 14px;">
            Panel yeniden yüklendi. Devam etmek için extension ikonuna tıklayın.
          </div>
        </div>
      </div>
    `
    
    // Panel'i DOM'a ekle
    document.body.insertAdjacentHTML('beforeend', panelHTML)
    
    // Event listener'ları ekle
    this.setupPanelEvents()
    
    console.log("[Keepnet] Panel created successfully")
  }

  setupPanelEvents() {
    const panel = document.querySelector('#keepnet-floating-panel')
    if (!panel) return
    
    // Drag functionality
    let isDragging = false
    let startX, startY, startLeft, startTop
    
    const header = panel.querySelector('div')
    header.addEventListener('mousedown', (e) => {
      isDragging = true
      startX = e.clientX
      startY = e.clientY
      startLeft = parseInt(panel.style.left) || 20
      startTop = parseInt(panel.style.top) || 20
      panel.style.cursor = 'grabbing'
    })
    
    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return
      
      const deltaX = e.clientX - startX
      const deltaY = e.clientY - startY
      
      panel.style.left = (startLeft + deltaX) + 'px'
      panel.style.top = (startTop + deltaY) + 'px'
    })
    
    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false
        panel.style.cursor = 'move'
      }
    })
    
    // Close button
    const closeBtn = panel.querySelector('#keepnet-close-btn')
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        this.hidePanel()
      })
    }
    
    // Minimize button
    const minimizeBtn = panel.querySelector('#keepnet-minimize-btn')
    if (minimizeBtn) {
      minimizeBtn.addEventListener('click', () => {
        const content = panel.querySelector('#keepnet-panel-content')
        if (content.style.display === 'none') {
          content.style.display = 'block'
          panel.style.height = PANEL_SIZE.height + 'px'
        } else {
          content.style.display = 'none'
          panel.style.height = '40px'
        }
      })
    }
  }

  destroy() {
    // Event listener'ları temizle
    this.navigationListeners.forEach(({ type, handler }) => {
      window.removeEventListener(type, handler)
    })
    
    // Click outside listener'ı temizle
    if (this.clickOutsideListener) {
      document.removeEventListener('click', this.clickOutsideListener, true)
    }
    
    // Observer'ı durdur
    if (this.domObserver) {
      this.domObserver.disconnect()
    }
    
    // Interval'ı temizle
    if (this.panelCheckInterval) {
      clearInterval(this.panelCheckInterval)
    }
    
    console.log("[Keepnet] PanelPersistenceManager destroyed")
  }
}

// Panel kalıcılık sistemini başlat
let panelPersistenceManager = null

// Global erişim için window'a ekle
window.panelPersistenceManager = null

// Otomatik başlatma sırasında çifte tetiklemeyi engelle
window.__keepnetAutoStartLock = window.__keepnetAutoStartLock || false

// Sayfa yüklendiğinde başlat
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    panelPersistenceManager = new PanelPersistenceManager()
    window.panelPersistenceManager = panelPersistenceManager
  })
} else {
  panelPersistenceManager = new PanelPersistenceManager()
  window.panelPersistenceManager = panelPersistenceManager
}

// Sayfa yenilendiğinde panel durumunu koru
window.addEventListener('beforeunload', () => {
  if (panelPersistenceManager) {
    // Panel durumunu localStorage'a kaydet
    const panel = document.querySelector('#keepnet-floating-panel')
    if (panel && panel.style.display !== 'none') {
      localStorage.setItem('keepnet_panel_persistent', 'true')
      localStorage.setItem('keepnet_panel_position', JSON.stringify({
        x: panel.style.left,
        y: panel.style.top
      }))
    }
  }
})

// Sayfa yüklendiğinde panel durumunu geri yükle
window.addEventListener('load', () => {
  setTimeout(() => {
    const shouldRestore = localStorage.getItem('keepnet_panel_persistent')
    if (shouldRestore === 'true') {
      console.log("[Keepnet] Restoring panel after page reload...")
      
      // Panel'i yeniden oluştur
      if (window.panelPersistenceManager) {
        window.panelPersistenceManager.restorePanelAfterReload()
      }
      
      // Flag'i temizle
      localStorage.removeItem('keepnet_panel_persistent')
    }
  }, 2000) // 2 saniye bekle ki sayfa tamamen yüklensin
})

