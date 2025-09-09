import translations from '../translations';
import type { Language } from './LanguageContext';

export class LanguageProviderClass {
  private static instance: LanguageProviderClass;
  private _language: Language;
  private _listeners: ((lang: Language) => void)[] = [];

  private constructor() {
    this._language = (localStorage.getItem('language') as Language) || 'it';
  }

  static getInstance() {
    if (!LanguageProviderClass.instance) {
      LanguageProviderClass.instance = new LanguageProviderClass();
    }
    return LanguageProviderClass.instance;
  }

  get language() {
    return this._language;
  }

  setLanguage(lang: Language) {
    this._language = lang;
    localStorage.setItem('language', lang);
    this._listeners.forEach(listener => listener(lang));
  }

  t(key: string) {
    return translations[this._language][key] || key;
  }

  subscribe(listener: (lang: Language) => void) {
    this._listeners.push(listener);
    return () => {
      this._listeners = this._listeners.filter(l => l !== listener);
    };
  }
}

