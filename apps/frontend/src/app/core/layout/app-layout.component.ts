import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { LiveUpdatesService } from '../services/live-updates.service';

@Component({
  selector: 'agv-app-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  styles: [
    `
      .layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); min-height: 100vh; }
      aside { background: linear-gradient(180deg, #173f35, #102b24); color: white; padding: 1.5rem; position: sticky; top: 0; height: 100vh; }
      .brand { margin-bottom: 1.6rem; }
      .brand h1 { margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 1.8rem; }
      nav { display: grid; gap: 0.35rem; }
      nav a { padding: 0.9rem 1rem; border-radius: 14px; color: rgba(255, 255, 255, 0.76); }
      nav a.active { background: rgba(255, 255, 255, 0.12); color: white; }
      main { padding: 1.5rem; }
      header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; }
      .status { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
      .signal { padding: 0.65rem 0.9rem; border-radius: 999px; background: rgba(21, 56, 47, 0.08); }
      @media (max-width: 960px) {
        .layout { grid-template-columns: 1fr; }
        aside { position: relative; height: auto; }
      }
    `
  ],
  template: `
    <div class="layout">
      <aside>
        <div class="brand">
          <h1>AgroVision</h1>
          <p class="muted">Precision farming command center</p>
        </div>

        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/weather" routerLinkActive="active">Weather</a>
          <a routerLink="/market" routerLinkActive="active">Market</a>
          <a routerLink="/supply-chain" routerLinkActive="active">Supply Chain</a>
          <a routerLink="/farms" routerLinkActive="active">Farms</a>
          <a routerLink="/inventory" routerLinkActive="active">Inventory</a>
          <a routerLink="/maps" routerLinkActive="active">Smart Map</a>
          <a routerLink="/chatbot" routerLinkActive="active">AI Assistant</a>
          <a routerLink="/settings" routerLinkActive="active">Settings</a>
        </nav>
      </aside>

      <main>
        <header>
          <div>
            <div class="muted">Signed in as {{ auth.user()?.name }}</div>
            <h2 style="margin: 0.2rem 0 0">Welcome back, {{ firstName() }}</h2>
          </div>

          <div class="status">
            <div class="signal">Live: {{ live.latestMessage() }}</div>
            <button class="btn btn-primary" (click)="auth.logout()">Logout</button>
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
  readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] || 'Operator');

  constructor() {
    this.live.connect();
  }
}
