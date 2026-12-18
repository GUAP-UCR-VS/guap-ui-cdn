// rev 2026-12-14

// Определяем базовый URL CDN автоматически по тегу <script src=".../site.min.js">
const currentScript = document.currentScript;
const CDN_BASE = currentScript
  ? new URL('.', currentScript.src).href
  : './';

const loadedAddons = new Map();

// Реестр ленивых аддонов: селектор -> имя бандла в папке addons/
const ADDON_REGISTRY = [
  {
    name: 'a11y',
    selector: '[data-a11y-toggle]',
    // Грузим сразу, если пользователь уже включал режим ранее
    eager: () => localStorage.getItem('guap-a11y-active') === '1',
    hasCss: true
  },
  {
    name: 'browser-check',
    classicScript: true, // Грузим как обычный скрипт для максимальной совместимости
    eager: () => {
      if (sessionStorage.getItem('guap-browser-warned') === '1') {
        return false;
      }
      // Тестовый режим для проверки модалки в современном браузере: ?test-old-browser=1
      if (location.search.indexOf('test-old-browser=1') !== -1) {
        return true;
      }
      // Проверка поддержки стандартов Bootstrap 5.3+ (отсекает IE11 и Chromium < 88 / Firefox < 78 / Safari < 15)
      const isSupported =
        typeof window.CSS !== 'undefined' &&
        typeof window.CSS.supports === 'function' &&
        window.CSS.supports('selector(:is(a, b))') &&
        window.CSS.supports('aspect-ratio', '1 / 1');
      return !isSupported;
    },
    hasCss: true
  },
  {
    name: 'cookie',
    selector: '[data-cookie-status]',
    eager: () => {
      const scope = document.documentElement.getAttribute('data-cookie-scope');
      const storageKey = scope ? `guap-cookie-consent-${scope}` : 'guap-cookie-consent';
      return !localStorage.getItem(storageKey);
    },
    hasCss: true
  },
  {
    name: 'swiper',
    selector: '[data-swiper]',
    hasCss: true
  },
  {
    name: 'gallery',
    selector: '[data-gallery]',
    hasCss: true
  },
  {
    name: 'prism',
    selector: 'pre code[class*="language-"]',
    hasCss: true
  },
  {
    name: 'select',
    selector: '[data-select]',
    hasCss: true
  },
  // {
  //   name: 'datepicker',
  //   selector: '[data-datepicker]',
  //   hasCss: true
  // },
  {
    name: 'dtp',
    selector: '[data-dtp]',
    hasCss: true
  },
  {
    name: 'editor',
    selector: '[data-editor]',
    hasCss: false
  }
];

function loadCss(href) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`link[href="${href}"]`)) {
      resolve();
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = resolve;
    link.onerror = reject;
    document.head.appendChild(link);
  });
}

function loadScript(src, isClassic = false) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    if (!isClassic) {
      script.type = 'module';
    }
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export function ensureAddon(addonName) {
  if (loadedAddons.has(addonName)) {
    return loadedAddons.get(addonName);
  }

  const config = ADDON_REGISTRY.find((item) => item.name === addonName);
  if (!config) return Promise.resolve();

  const tasks = [];
  if (config.hasCss) {
    tasks.push(loadCss(`${CDN_BASE}addons/${addonName}.min.css`));
  }
  tasks.push(loadScript(`${CDN_BASE}addons/${addonName}.min.js`, Boolean(config.classicScript)));

  const promise = Promise.all(tasks)
    .then(() => {
      // Сигнализируем загруженному аддону, что пора инициализировать новые узлы
      document.dispatchEvent(new CustomEvent(`guap:addon:${addonName}`));
    })
    .catch((err) => {
      console.error(`[GUAP CDN] Ошибка загрузки аддона "${addonName}":`, err);
      loadedAddons.delete(addonName);
    });

  loadedAddons.set(addonName, promise);
  return promise;
}

export function initAutoLoader() {
  const scan = () => {
    for (const addon of ADDON_REGISTRY) {
      const shouldLoad =
        (addon.eager && addon.eager()) ||
        Boolean(addon.selector && document.querySelector(addon.selector));
      if (shouldLoad) {
        ensureAddon(addon.name);
      }
    }
  };

  // Первичное сканирование при загрузке DOM
  scan();

  // Отслеживание динамически добавляемого контента (HTMX / partial views / JS)
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        scan();
        break;
      }
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
}
