import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-settings-page',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="page-shell">
      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">{{ 'settings.title' | t }}</h3>
        <div class="grid">
          <div class="card" style="padding: 1rem;"><div class="muted">{{ 'settings.roleAccess' | t }}</div><h4 style="margin: 0.35rem 0;">{{ roleLabel() }}</h4></div>
          <div class="card" style="padding: 1rem;"><div class="muted">{{ 'settings.sessionSecurity' | t }}</div><h4 style="margin: 0.35rem 0;">{{ 'settings.jwtActive' | t }}</h4></div>
          <div class="card" style="padding: 1rem;"><div class="muted">{{ 'settings.localization' | t }}</div><h4 style="margin: 0.35rem 0;">{{ languageLabel() }}</h4></div>
        </div>
      </section>
    </section>
  `
})
export class SettingsPageComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);
  roleLabel(): string { const role = this.auth.user()?.role || 'farmer'; return this.i18n.t(`roles.${role}`); }
  languageLabel(): string { return this.i18n.language() === 'hi' ? this.i18n.t('language.hindi') : this.i18n.language() === 'mr' ? this.i18n.t('language.marathi') : this.i18n.t('language.english'); }
}
