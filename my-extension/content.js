async function translateText(text, targetLang) {
  if (!text || text.trim() === '') return text;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    const data = await res.json();
    return data[0].map(item => item[0]).join('');
  } catch (e) {
    return text;
  }
}

async function translateYouTube(targetLang) {
  if (targetLang === 'ru') return; 

  const menuItems = document.querySelectorAll('#sections ytd-guide-entry-renderer #endpoint[title]');
  for (let item of menuItems) {
    const orig = item.getAttribute('title');
    if (orig && !item.hasAttribute('data-translated')) {
      item.textContent = await translateText(orig, targetLang);
      item.setAttribute('data-translated', 'true');
    }
  }

  const desc = document.querySelector('#description-inline-expander');
  if (desc && !desc.hasAttribute('data-translated')) {
    const text = desc.innerText;
    if (text.length > 0) {
      desc.innerText = await translateText(text.substring(0, 2000), targetLang);
      desc.setAttribute('data-translated', 'true');
    }
  }
}

function applySettings(settings) {
  const oldStyle = document.getElementById('tm-style');
  if (oldStyle) oldStyle.remove();
  
  const oldWatermark = document.getElementById('tm-watermark');
  if (oldWatermark) oldWatermark.remove();
  
  const oldStub = document.getElementById('tm-vpn-stub');
  if (oldStub) oldStub.remove();
  
  const oldTransBtn = document.getElementById('tm-translate-btn');
  if (oldTransBtn) oldTransBtn.remove();
  
  const oldTurboBadge = document.getElementById('tm-turbo-badge');
  if (oldTurboBadge) oldTurboBadge.remove();

  if (!settings.globalToggle) return;

  let css = '';

  // --- ТУРБО РЕЖИМ ---
  if (settings.turboMode) {
    css += `
      * {
        animation-duration: 0.001s !important;
        transition-duration: 0.001s !important;
        scroll-behavior: auto !important;
      }
      ytd-thumbnail img { image-rendering: -webkit-optimize-contrast !important; }
      #progress { transition: none !important; }
    `;
    const badge = document.createElement('div');
    badge.id = 'tm-turbo-badge';
    badge.innerText = '⚡ Ускорено';
    badge.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; background: rgba(0, 0, 0, 0.7);
      color: #00ffcc; padding: 6px 12px; border-radius: 20px; font-size: 12px;
      font-family: "Roboto", sans-serif; font-weight: bold; z-index: 99999;
      border: 1px solid #00ffcc; pointer-events: none; opacity: 0.7;
    `;
    document.body.appendChild(badge);
  }

  const hasCustomTheme = settings.customBg || settings.accentColor !== '#ff0000' || settings.textColor !== '#ffffff' || settings.uiColor !== '#212121';
  
  if (hasCustomTheme) {
    css += `
      ytd-app, #masthead-container, ytd-guide-renderer, ytd-watch-metadata, #secondary, #comments {
        background-color: ${settings.uiColor} !important;
        ${settings.customBg ? `background-image: url('${settings.customBg}') !important;` : ''}
        background-size: cover !important;
        background-attachment: fixed !important;
        background-position: center !important;
      }
      #content, ytd-watch-flexy, #columns, ytd-browse { background-color: transparent !important; }
      * { color: ${settings.textColor} !important; }
      :root {
        --yt-spec-static-brand-red: ${settings.accentColor} !important;
        --yt-spec-call-to-action: ${settings.accentColor} !important;
      }
      .ytp-play-progress, ytd-thumbnail-overlay-resume-playback-renderer #progress { background-color: ${settings.accentColor} !important; }
    `;
  }

  if (settings.glassEffect) {
    css += `#masthead-container, ytd-guide-renderer, #secondary, ytd-watch-metadata { backdrop-filter: blur(12px) !important; background-color: rgba(20, 20, 20, 0.6) !important; }`;
  }

  if (settings.glowEffect) {
    css += `ytd-rich-item-renderer:hover, ytd-video-renderer:hover { box-shadow: 0 0 15px ${settings.accentColor} !important; transition: box-shadow 0.3s ease !important; border-radius: 8px; }`;
  }

  if (settings.hideShorts) css += `ytd-guide-entry-renderer:has(a[title="Shorts"]), ytd-mini-guide-entry-renderer[aria-label="Shorts"], ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer { display: none !important; }`;
  if (settings.hideComments) css += `#comments { display: none !important; }`;
  if (settings.hideSidebar) css += `#secondary { display: none !important; } #primary { max-width: 100% !important; }`;
  if (settings.hideHome) css += `ytd-browse[page-subtype="home"] #contents { display: none !important; }`;
  
  if (settings.hideAccount) {
    css += `#avatar-btn, #avatar-link, ytd-topbar-menu-button-renderer:last-child, yt-img-shadow#avatar, .ytd-topbar-menu-button-renderer { display: none !important; }`;
    css += `#buttons ytd-topbar-menu-button-renderer:not(:first-child) { display: none !important; }`;
  }

  if (settings.cinemaFocus) {
    css += `
      ytd-app { background-color: #000 !important; }
      #masthead-container, ytd-guide-renderer, #secondary, #below, #comments { opacity: 0.1; transition: opacity 0.3s ease; }
      #masthead-container:hover, ytd-guide-renderer:hover, #secondary:hover, #below:hover { opacity: 1; }
    `;
  }

  const style = document.createElement('style');
  style.id = 'tm-style';
  style.textContent = css;
  document.head.appendChild(style);

  if (settings.showWatermark) createWatermark(settings.stealthWatermark);
  if (settings.vpnStub) createVpnStub();
  if (settings.showTranslateBtn) createTranslateButton(settings.uiLanguage || 'ru');
  setupContextMenu(settings);

  if (settings.uiLanguage && settings.uiLanguage !== 'ru') {
    translateYouTube(settings.uiLanguage);
  }
}

function createTranslateButton(targetLang) {
  const metadata = document.querySelector('#above-the-fold');
  if (!metadata || document.getElementById('tm-translate-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'tm-translate-btn';
  btn.textContent = '🌐 Translate / Перевести';
  btn.style.cssText = `margin: 10px 0; padding: 8px 16px; background: #272727; color: #fff; border: none; border-radius: 18px; cursor: pointer; font-size: 13px; font-weight: 500; transition: background 0.2s;`;
  
  btn.onmouseover = () => btn.style.background = '#3f3f3f';
  btn.onmouseout = () => btn.style.background = '#272727';

  btn.onclick = async () => {
    const desc = document.querySelector('#description-inline-expander') || document.querySelector('#description');
    if (!desc) return;

    btn.textContent = '⏳ Translating...';
    const originalText = desc.innerText;
    const lang = targetLang || 'ru';
    
    const translated = await translateText(originalText.substring(0, 3000), lang);
    desc.innerText = translated;
    btn.textContent = '✅ Done';
    setTimeout(() => btn.textContent = '🌐 Translate / Перевести', 3000);
  };

  metadata.parentNode.insertBefore(btn, metadata.nextSibling);
}

function createWatermark(isStealth) {
  const player = document.querySelector('#movie_player');
  if (player && !document.getElementById('tm-watermark')) {
    const wm = document.createElement('div');
    wm.id = 'tm-watermark';
    wm.innerText = 'TubeMaster';
    
    let baseOpacity = isStealth ? '0' : '0.2';
    
    wm.style.cssText = `
      position: absolute; bottom: 60px; right: 20px; font-size: 14px; font-weight: bold;
      color: rgba(255, 255, 255, ${baseOpacity}); text-shadow: 0 1px 3px rgba(0,0,0,0.5);
      pointer-events: none; z-index: 9999; font-family: sans-serif; letter-spacing: 1px; transition: color 0.3s ease;
    `;

    if (isStealth) {
      player.addEventListener('mousemove', () => { wm.style.color = 'rgba(255, 255, 255, 0.3)'; });
      player.addEventListener('mouseleave', () => { wm.style.color = 'rgba(255, 255, 255, 0)'; });
    }
    player.appendChild(wm);
  }
}

function createVpnStub() {
  if (!document.getElementById('tm-vpn-stub')) {
    const stub = document.createElement('div');
    stub.id = 'tm-vpn-stub';
    stub.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: #0f0f0f; color: #f1f1f1; z-index: 99999;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      font-family: "Roboto", "Arial", sans-serif; text-align: center;
    `;
    stub.innerHTML = `
      <div style="margin-bottom: 24px;">
        <svg width="90" height="90" viewBox="0 0 24 24" fill="none" stroke="#ff0000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
        </svg>
      </div>
      <h1 style="font-size: 24px; font-weight: 500; margin: 0 0 16px 0; color: #f1f1f1;">Произошла ошибка</h1>
      <p style="font-size: 16px; color: #aaaaaa; margin: 0 0 24px 0; max-width: 500px; line-height: 1.5;">
        Видео недоступно. Пожалуйста, проверьте ваше интернет-соединение или включите VPN.
      </p>
      <button id="tm-stub-close" style="padding: 10px 24px; background: #272727; color: #f1f1f1; border: none; border-radius: 18px; cursor: pointer; font-size: 14px; font-weight: 500; transition: background 0.2s;">
        Обновить страницу
      </button>
    `;
    document.body.appendChild(stub);
    
    const btn = document.getElementById('tm-stub-close');
    btn.onmouseover = () => btn.style.background = '#3f3f3f';
    btn.onmouseout = () => btn.style.background = '#272727';
    btn.onclick = () => stub.remove();
  }
}

function setupContextMenu(settings) {
  const oldMenu = document.getElementById('tm-context-menu');
  if (oldMenu) oldMenu.remove();

  const menu = document.createElement('div');
  menu.id = 'tm-context-menu';
  menu.style.cssText = `
    position: fixed; display: none; background: ${settings.uiColor || '#212121'};
    border: 1px solid #444; border-radius: 8px; padding: 12px; z-index: 100000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5); font-family: "Roboto", sans-serif;
    width: 250px; flex-direction: column; gap: 8px;
  `;
  
  menu.innerHTML = `
    <div style="color: ${settings.textColor || '#fff'}; font-size: 12px; font-weight: bold; margin-bottom: 4px;">Быстрый фон</div>
    <input type="text" id="tm-ctx-bg" placeholder="URL картинки..." style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 4px; border: 1px solid #555; background: #333; color: #fff; font-size: 12px;">
    <button id="tm-ctx-save" style="width: 100%; padding: 8px; background: ${settings.accentColor || '#ff0000'}; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">Применить</button>
    <button id="tm-ctx-reset" style="width: 100%; padding: 8px; background: transparent; color: #aaa; border: 1px solid #555; border-radius: 4px; cursor: pointer; font-size: 11px;">Сбросить фон</button>
  `;
  
  document.body.appendChild(menu);

  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('#movie_player') || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.closest('#tm-context-menu')) return;
    
    e.preventDefault();
    menu.style.display = 'flex';
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';
    
    document.getElementById('tm-ctx-bg').value = settings.customBg || '';
  });

  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) menu.style.display = 'none';
  });

  document.getElementById('tm-ctx-save').onclick = () => {
    const newBg = document.getElementById('tm-ctx-bg').value;
    chrome.storage.local.set({ customBg: newBg }, () => {
      settings.customBg = newBg;
      applySettings(settings);
      menu.style.display = 'none';
    });
  };

  document.getElementById('tm-ctx-reset').onclick = () => {
    chrome.storage.local.set({ customBg: '' }, () => {
      settings.customBg = '';
      applySettings(settings);
      menu.style.display = 'none';
    });
  };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "applySettings") applySettings(request.settings);
});

const settingsList = [
  'globalToggle', 'customBg', 'accentColor', 'textColor', 'uiColor', 'glassEffect', 'glowEffect',
  'uiLanguage', 'showTranslateBtn', 'turboMode', 'vpnStub', 'showWatermark', 'stealthWatermark', 'cinemaFocus',
  'hideShorts', 'hideComments', 'hideSidebar', 'hideHome', 'hideAccount'
];

chrome.storage.local.get(settingsList, (data) => {
  applySettings(data);
});

const observer = new MutationObserver(() => {
  if (!document.getElementById('tm-style')) {
    chrome.storage.local.get(settingsList, (data) => {
      applySettings(data);
    });
  } else {
    chrome.storage.local.get(['showWatermark', 'stealthWatermark', 'vpnStub', 'customBg', 'accentColor', 'textColor', 'uiColor', 'turboMode'], (data) => {
      if (data.showWatermark) createWatermark(data.stealthWatermark);
      if (data.vpnStub) createVpnStub();
      if (!document.getElementById('tm-context-menu')) setupContextMenu(data);
      if (data.turboMode && !document.getElementById('tm-turbo-badge')) {
        const badge = document.createElement('div');
        badge.id = 'tm-turbo-badge';
        badge.innerText = '⚡ Ускорено';
        badge.style.cssText = `position: fixed; bottom: 20px; right: 20px; background: rgba(0, 0, 0, 0.7); color: #00ffcc; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-family: "Roboto", sans-serif; font-weight: bold; z-index: 99999; border: 1px solid #00ffcc; pointer-events: none; opacity: 0.7;`;
        document.body.appendChild(badge);
      }
    });
  }
});

observer.observe(document.body, { childList: true, subtree: true });