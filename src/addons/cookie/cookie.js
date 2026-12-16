import './cookie.scss';

const DEFAULT_POLICY_URL = 'https://guap.ru';

const I18N = {
    ru: {
        bannerText: 'Мы используем файлы cookie для корректной работы сервисов и анализа посещаемости сайта. Продолжая использовать сайт, вы соглашаетесь с ',
        linkText: 'Политикой обработки персональных данных',
        bannerEnd: '.',
        acceptBtn: 'Принять',
        statusAccepted: 'Вы приняли условия использования файлов cookie.',
        statusMeta: 'Дата согласия: {date}',
        statusRevoked: 'Согласие на использование файлов cookie не дано или было отозвано.',
        revokeBtn: 'Отозвать согласие'
    },
    en: {
        bannerText: 'We use cookies to ensure the proper functioning of our services and to analyze website traffic. By continuing to use this website, you agree to our ',
        linkText: 'Privacy & Cookie Policy',
        bannerEnd: '.',
        acceptBtn: 'Accept',
        statusAccepted: 'You have accepted the use of cookies.',
        statusMeta: 'Accepted on: {date}',
        statusRevoked: 'Cookie consent has not been granted or has been revoked.',
        revokeBtn: 'Revoke consent'
    }
};

function getStorageKey() {
    const scope = document.documentElement.getAttribute('data-cookie-scope');
    return scope ? `guap-cookie-consent-${scope}` : 'guap-cookie-consent';
}

function getLocale() {
    const rawLang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().trim();
    const shortLang = rawLang.split('-')[0];
    const baseDict = I18N[shortLang] || I18N.en;

    if (window.guapCookieI18n && typeof window.guapCookieI18n === 'object') {
        return { ...baseDict, ...window.guapCookieI18n };
    }

    return baseDict;
}

function getConsentData() {
    try {
        const raw = localStorage.getItem(getStorageKey());
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function grantConsent() {
    const now = new Date();
    const payload = {
        date: now.toLocaleDateString(document.documentElement.lang || 'ru-RU')
    };
    localStorage.setItem(getStorageKey(), JSON.stringify(payload));
    syncUI();
}

function revokeConsent() {
    localStorage.removeItem(getStorageKey());

    document.cookie.split(';').forEach((cookieStr) => {
        const name = cookieStr.split('=')[0].trim();
        if (/^(_ym_|_ga|_gid)/.test(name)) {
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.${location.hostname}`;
        }
    });

    syncUI();
}

function renderBanner(hasConsent) {
    const existingBanner = document.getElementById('guap-cookie-banner');

    if (hasConsent) {
        existingBanner?.remove();
        return;
    }

    if (existingBanner) return;

    const t = getLocale();
    const customPolicyUrl = document.documentElement.getAttribute('data-cookie-policy');
    const policyUrl = customPolicyUrl || DEFAULT_POLICY_URL;

    const banner = document.createElement('div');
    banner.id = 'guap-cookie-banner';
    banner.className = 'guap-cookie-banner d-print-none';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie notice');

    const policyHtml = customPolicyUrl === 'none'
        ? '.'
        : `<a href="${policyUrl}" target="_blank" rel="noopener noreferrer">${t.linkText}</a>${t.bannerEnd}`;

    banner.innerHTML = `
    <p class="guap-cookie-banner__text">${t.bannerText}${policyHtml}</p>
    <div class="guap-cookie-banner__actions">
      <button type="button" class="btn btn-sm btn-primary" data-cookie-accept>${t.acceptBtn}</button>
    </div>
  `;

    document.body.appendChild(banner);
    banner.querySelector('[data-cookie-accept]').addEventListener('click', grantConsent);
}

function renderStatusWidgets(consentData) {
    const containers = document.querySelectorAll('[data-cookie-status]');
    if (!containers.length) return;

    const t = getLocale();

    containers.forEach((container) => {
        if (consentData) {
            const metaText = t.statusMeta.replace('{date}', consentData.date || '');

            container.innerHTML = `
        <div class="guap-cookie-widget is-accepted d-print-none">
          <div class="guap-cookie-widget__info">
            <i class="bi bi-check-circle-fill text-success fs-5"></i>
            <div>
              <span>${t.statusAccepted}</span>
              <span class="guap-cookie-widget__meta">${metaText}</span>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-danger" data-cookie-revoke>${t.revokeBtn}</button>
        </div>
      `;

            container.querySelector('[data-cookie-revoke]').addEventListener('click', revokeConsent);
        } else {
            container.innerHTML = `
        <div class="guap-cookie-widget d-print-none">
          <div class="guap-cookie-widget__info">
            <i class="bi bi-info-circle-fill text-secondary fs-5"></i>
            <div>
              <span>${t.statusRevoked}</span>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-cookie-accept>${t.acceptBtn}</button>
        </div>
      `;

            container.querySelector('[data-cookie-accept]').addEventListener('click', grantConsent);
        }
    });
}

function syncUI() {
    const consentData = getConsentData();
    renderBanner(Boolean(consentData));
    renderStatusWidgets(consentData);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncUI);
} else {
    syncUI();
}
document.addEventListener('guap:addon:cookie', syncUI);
