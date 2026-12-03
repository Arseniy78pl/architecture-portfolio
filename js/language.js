(() => {
  'use strict';

  const choiceKey = 'portfolio.language';
  const countryLanguageKey = 'portfolio.countryLanguage';
  const russianCountries = new Set(['AM', 'AZ', 'BY', 'KG', 'KZ', 'MD', 'RU', 'TJ', 'TM', 'UZ']);
  let manuallySelected = false;

  function readLanguage(storage, key) {
    try {
      const value = window[storage].getItem(key);
      return value === 'en' || value === 'ru' ? value : null;
    } catch {
      return null;
    }
  }

  function saveLanguage(storage, key, language) {
    try {
      window[storage].setItem(key, language);
    } catch {
      // The language links also work when browser storage is blocked.
    }
  }

  function syncLanguageLinks() {
    for (const link of document.querySelectorAll('a[data-language]')) {
      link.hash = location.hash;
    }
  }

  document.addEventListener('DOMContentLoaded', syncLanguageLinks);
  window.addEventListener('hashchange', syncLanguageLinks);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-language]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    manuallySelected = true;
    saveLanguage('localStorage', choiceKey, link.dataset.language);
  });

  const currentUrl = new URL(location.href);
  if (document.documentElement.lang === 'en' || currentUrl.searchParams.get('lang') === 'ru'
      || !/^https?:$/.test(currentUrl.protocol)) return;

  function openEnglish() {
    if (manuallySelected) return;
    const englishUrl = new URL('en/', currentUrl);
    englishUrl.search = location.search;
    englishUrl.hash = location.hash;
    location.replace(englishUrl.href);
  }

  const knownLanguage = readLanguage('localStorage', choiceKey)
    || readLanguage('sessionStorage', countryLanguageKey);
  if (knownLanguage) {
    if (knownLanguage === 'en') openEnglish();
    return;
  }

  async function detectLanguage() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    let language = 'en';
    try {
      const response = await fetch('https://api.country.is/', {
        signal: controller.signal,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (response.ok) {
        const { country } = await response.json();
        if (typeof country === 'string' && /^[A-Z]{2}$/.test(country)) {
          language = russianCountries.has(country) ? 'ru' : 'en';
          saveLanguage('sessionStorage', countryLanguageKey, language);
        }
      }
    } catch {
      // English is the default when the country can't be determined.
    } finally {
      clearTimeout(timeout);
    }
    if (language === 'en') openEnglish();
  }

  detectLanguage();
})();
