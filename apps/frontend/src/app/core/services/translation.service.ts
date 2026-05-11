import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type AppLanguage = 'en' | 'hi' | 'mr';

const STORAGE_KEY = 'agrovision.language';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly http = inject(HttpClient);
  readonly language = signal<AppLanguage>('en');
  readonly dictionary = signal<Record<string, string>>({});

  constructor() {
    const saved = this.readStoredLanguage();
    void this.use(saved);
  }

  async use(language: AppLanguage): Promise<void> {
    const translations = await firstValueFrom(
      this.http.get<Record<string, string>>(`/assets/i18n/${language}.json`)
    );
    this.dictionary.set(translations || {});
    this.language.set(language);
    this.persistLanguage(language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }

  t(key: string): string {
    return this.dictionary()[key] || key;
  }

  private readStoredLanguage(): AppLanguage {
    if (typeof localStorage === 'undefined') {
      return 'en';
    }

    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'hi' || saved === 'mr' ? saved : 'en';
  }

  private persistLanguage(language: AppLanguage): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, language);
    }
  }
}
