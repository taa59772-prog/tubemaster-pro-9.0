document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    e.target.classList.add('active');
    document.getElementById(e.target.dataset.tab).classList.add('active');
  });
});

const settingsList = [
  'globalToggle', 'customBg', 'accentColor', 'textColor', 'uiColor', 'glassEffect', 'glowEffect',
  'uiLanguage', 'showTranslateBtn', 'turboMode', 'vpnStub', 'showWatermark', 'stealthWatermark', 'cinemaFocus',
  'hideShorts', 'hideComments', 'hideSidebar', 'hideHome', 'hideAccount'
];

const defaultTheme = { 
  customBg: '', accentColor: '#ff0000', textColor: '#ffffff', uiColor: '#212121', 
  glassEffect: false, glowEffect: false 
};

function translateUI(langCode) {
  const dict = translations[langCode] || translations['ru'];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
}

document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(settingsList, (data) => {
    const currentLang = data.uiLanguage || 'ru';
    document.getElementById('uiLanguage').value = currentLang;
    translateUI(currentLang);

    document.getElementById('globalToggle').checked = data.globalToggle !== false;
    document.getElementById('customBg').value = data.customBg || defaultTheme.customBg;
    document.getElementById('accentColor').value = data.accentColor || defaultTheme.accentColor;
    document.getElementById('textColor').value = data.textColor || defaultTheme.textColor;
    document.getElementById('uiColor').value = data.uiColor || defaultTheme.uiColor;
    
    settingsList.forEach(id => {
      if (!['globalToggle', 'customBg', 'accentColor', 'textColor', 'uiColor', 'uiLanguage'].includes(id)) {
        const el = document.getElementById(id);
        if (el) el.checked = data[id] || false;
      }
    });
  });
});

document.getElementById('uiLanguage').addEventListener('change', (e) => {
  translateUI(e.target.value);
});

document.getElementById('resetThemeBtn').addEventListener('click', () => {
  document.getElementById('customBg').value = defaultTheme.customBg;
  document.getElementById('accentColor').value = defaultTheme.accentColor;
  document.getElementById('textColor').value = defaultTheme.textColor;
  document.getElementById('uiColor').value = defaultTheme.uiColor;
  document.getElementById('glassEffect').checked = defaultTheme.glassEffect;
  document.getElementById('glowEffect').checked = defaultTheme.glowEffect;
});

document.getElementById('saveBtn').addEventListener('click', () => {
  // Проверяем, находимся ли мы на вкладке "Моя тема"
  const isThemeTab = document.getElementById('theme').classList.contains('active');

  const settings = {
    globalToggle: document.getElementById('globalToggle').checked,
    customBg: document.getElementById('customBg').value,
    accentColor: document.getElementById('accentColor').value,
    textColor: document.getElementById('textColor').value,
    uiColor: document.getElementById('uiColor').value,
    uiLanguage: document.getElementById('uiLanguage').value
  };

  settingsList.forEach(id => {
    if (!['globalToggle', 'customBg', 'accentColor', 'textColor', 'uiColor', 'uiLanguage'].includes(id)) {
      const el = document.getElementById(id);
      if (el) settings[id] = el.checked;
    }
  });

  chrome.storage.local.set(settings, () => {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs[0].url.includes('youtube.com')) {
        chrome.tabs.sendMessage(tabs[0].id, {action: "applySettings", settings: settings}, () => {
          // Перезагружаем страницу ТОЛЬКО если мы на вкладке "Моя тема"
          if (isThemeTab) {
            chrome.tabs.reload(tabs[0].id);
          }
        });
      }
    });
    
    const dict = translations[document.getElementById('uiLanguage').value] || translations['ru'];
    const btn = document.getElementById('saveBtn');
    btn.textContent = dict.translatedBtn || "Применено!";
    setTimeout(() => btn.textContent = dict.saveBtn || "Применить", 1500);
  });
});