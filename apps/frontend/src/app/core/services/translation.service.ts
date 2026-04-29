import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  readonly language = signal<'en' | 'hi' | 'mr'>('en');
  readonly dictionary = signal<Record<string, string>>({});

  constructor(private readonly http: HttpClient) {
    void this.use('en');
  }

  async use(language: 'en' | 'hi' | 'mr'): Promise<void> {
    const translations = await firstValueFrom(
      this.http.get<Record<string, string>>(`/assets/i18n/${language}.json`)
    );
    this.dictionary.set(translations || {});
    this.language.set(language);
  }

  t(key: string): string {
    return this.dictionary()[key] || key;
  }
}
