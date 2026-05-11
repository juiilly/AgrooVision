import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { LiveUpdatesService } from '../services/live-updates.service';
import { AppLanguage, TranslationService } from '../services/translation.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';

@Component({
  selector: 'agv-app-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  styles: [
    `
      .layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); min-height: 100vh; }
      aside { background: linear-gradient(180deg, #173f35, #102b24); color: white; padding: 1.5rem; position: sticky; top: 0; height: 100vh; border-right: 1px solid rgba(255,255,255,0.05); }
      .brand { margin-bottom: 1.6rem; }
      .brand h1 { margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 1.8rem; }
      .brand p { max-width: 14rem; }
      nav { display: grid; gap: 0.35rem; }
      nav a { padding: 0.95rem 1rem; border-radius: 14px; color: rgba(255, 255, 255, 0.76); transition: background 180ms ease, transform 180ms ease, color 180ms ease; }
      nav a:hover { background: rgba(255,255,255,0.08); color: white; transform: translateX(2px); }
      nav a.active { background: rgba(255, 255, 255, 0.12); color: white; }
      main { padding: 1.5rem; }
      header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; padding: 1rem 1.1rem; border-radius: 22px; background: rgba(255, 252, 247, 0.72); border: 1px solid rgba(29, 45, 37, 0.08); backdrop-filter: blur(14px); position: sticky; top: 1rem; z-index: 10; }
      .status { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; justify-content: flex-end; }
      .signal { padding: 0.65rem 0.9rem; border-radius: 999px; background: rgba(21, 56, 47, 0.08); max-width: 24rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .language-picker { display: flex; align-items: center; gap: 0.55rem; padding: 0.35rem 0.5rem 0.35rem 0.8rem; border-radius: 999px; border: 1px solid rgba(29,45,37,0.1); background: rgba(255,255,255,0.9); }
      .language-picker select { border: 0; background: transparent; color: var(--text); font-weight: 600; outline: none; }
      .welcome-title { margin: 0.2rem 0 0; }
      @media (max-width: 960px) {
        .layout { grid-template-columns: 1fr; }
        aside { position: relative; height: auto; }
        header { position: static; }
        .status { justify-content: flex-start; }
      }
    `
  ],
  template: `
    <div class="layout">
      <aside>
        <div class="brand">
          <h1>AgroVision</h1>
          <p class="muted">{{ 'layout.tagline' | t }}</p>
        </div>

        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">{{ 'nav.dashboard' | t }}</a>
          <a routerLink="/weather" routerLinkActive="active">{{ 'nav.weather' | t }}</a>
          <a routerLink="/market" routerLinkActive="active">{{ 'nav.market' | t }}</a>
          <a routerLink="/supply-chain" routerLinkActive="active">{{ 'nav.supplyChain' | t }}</a>
          <a routerLink="/farms" routerLinkActive="active">{{ 'nav.farms' | t }}</a>
          <a routerLink="/inventory" routerLinkActive="active">{{ 'nav.inventory' | t }}</a>
          <a routerLink="/maps" routerLinkActive="active">{{ 'nav.maps' | t }}</a>
          <a routerLink="/chatbot" routerLinkActive="active">{{ 'nav.assistant' | t }}</a>
          <a routerLink="/settings" routerLinkActive="active">{{ 'nav.settings' | t }}</a>
        </nav>
      </aside>

      <main>
        <header>
          <div>
            <div class="muted">{{ 'layout.signedInAs' | t }} {{ auth.user()?.name }}</div>
            <h2 class="welcome-title">{{ 'layout.welcomeBack' | t }}, {{ firstName() }}</h2>
          </div>

          <div class="status">
            <div class="signal">{{ 'layout.live' | t }} {{ live.latestMessage() }}</div>
            <label class="language-picker">
              <span class="muted">{{ 'layout.language' | t }}</span>
              <select [value]="i18n.language()" (change)="setLanguage($any($event.target).value)">
                <option value="en">English</option>
                <option value="hi">हिंदी</option>
                <option value="mr">मराठी</option>
              </select>
            </label>
            <button class="btn btn-primary" (click)="auth.logout()">{{ 'common.logout' | t }}</button>
          </div>
        </header>

        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class AppLayoutComponent {
  readonly auth = inject(AuthService);
  readonly live = inject(LiveUpdatesService);
  readonly i18n = inject(TranslationService);
  readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] || 'Operator');

  constructor() {
    this.live.connect();
  }

  setLanguage(language: string): void {
    if (language === 'en' || language === 'hi' || language === 'mr') {
      void this.i18n.use(language as AppLanguage);
    }
  }
}
