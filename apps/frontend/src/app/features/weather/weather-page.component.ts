import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-weather-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">Weather Intelligence Hub</h2>
        <p class="muted">Search any city or village and get live weather, real forecast windows, and changing farm advisories.</p>
      </div>

      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchQuery" placeholder="Search city or village" (keyup.enter)="searchLocation()" />
          <button class="btn btn-primary" (click)="searchLocation()" [disabled]="loading()">Search</button>
          <button class="btn btn-ghost" (click)="loadDefaultWeather()">Use farm default</button>
        </div>
        <div class="muted" *ngIf="error()" style="margin-top: 0.75rem; color: var(--danger);">{{ error() }}</div>
        <div class="muted" *ngIf="weather()?.lastUpdated" style="margin-top: 0.75rem;">Last updated {{ weather()?.lastUpdated | date:'medium' }}</div>
        <div style="margin-top: 0.75rem; display: flex; gap: 0.5rem; flex-wrap: wrap;" *ngIf="recentSearches().length">
          <button class="btn btn-secondary" *ngFor="let item of recentSearches()" (click)="loadWeather(item)">{{ item }}</button>
        </div>
      </div>

      <section class="page-shell" *ngIf="weather(); else loadingTpl">
        <div class="stats-grid">
          <article class="card" style="padding: 1.2rem;"><div class="muted">Location</div><h3 class="section-title">{{ weather()?.location?.city }}</h3><div>{{ weather()?.condition }}</div></article>
          <article class="card" style="padding: 1.2rem;"><div class="muted">Temperature</div><h3 class="section-title">{{ weather()?.temperature }} C</h3><div>{{ weather()?.cropHealth }}</div></article>
          <article class="card" style="padding: 1.2rem;"><div class="muted">Humidity</div><h3 class="section-title">{{ weather()?.humidity }}%</h3><div>Pest risk {{ weather()?.risks?.pest }}</div></article>
          <article class="card" style="padding: 1.2rem;"><div class="muted">Rainfall now</div><h3 class="section-title">{{ weather()?.rainfall }} mm</h3><div>Drought risk {{ weather()?.risks?.drought }}</div></article>
        </div>

        <div class="panel-grid">
          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">Live advisories</h3>
            <div class="list-card"><strong>Irrigation</strong><div class="muted">{{ weather()?.recommendations?.irrigation }}</div></div>
            <div class="list-card"><strong>Fertilizer</strong><div class="muted">{{ weather()?.recommendations?.fertilizer }}</div></div>
            <div class="list-card"><strong>Field work</strong><div class="muted">{{ weather()?.recommendations?.fieldwork }}</div></div>
            <div class="list-card"><strong>Best crop options now</strong><div class="muted">{{ weather()?.recommendations?.cropAdvice?.join(', ') }}</div></div>
          </section>

          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">Active alerts</h3>
            <div class="grid" *ngIf="weather()?.alerts?.length; else alertFree">
              <div class="list-card" *ngFor="let alert of weather()?.alerts">
                <div class="pill" [ngClass]="alert.level === 'high' ? 'danger' : 'warning'">{{ alert.type }}</div>
                <div class="muted" style="margin-top: 0.5rem;">{{ alert.message }}</div>
              </div>
            </div>
            <ng-template #alertFree><div class="muted">No active weather alerts for this location.</div></ng-template>
          </section>
        </div>

        <section class="card" style="padding: 1.4rem;">
          <div style="display:flex; justify-content:space-between; gap:1rem; align-items:center; flex-wrap:wrap;">
            <h3 class="section-title">Real 12-hour outlook</h3>
            <div class="muted">Showing the next 12 forecast hours from now, not the start of the day.</div>
          </div>
          <div class="panel-grid" style="margin-top: 1rem;">
            <div class="list-card" *ngFor="let item of weather()?.forecasts?.hourly">
              <strong>{{ item.time | date:'shortTime' }}</strong>
              <div>{{ item.temperature }} C</div>
              <div class="muted">{{ item.condition }}</div>
              <div class="muted">Humidity {{ item.humidity }}%</div>
              <div class="muted">Rain {{ item.rainfall }} mm | Chance {{ item.rainChance }}%</div>
            </div>
          </div>
        </section>
      </section>

      <ng-template #loadingTpl>
        <div class="card" style="padding: 1.5rem;">{{ loading() ? 'Loading live weather...' : 'Search for a location to load weather.' }}</div>
      </ng-template>
    </section>
  `
})
export class WeatherPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly weather = signal<any | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly recentSearches = signal<string[]>([]);
  searchQuery = 'Nashik';

  constructor() {
    this.loadWeather();
  }

  loadDefaultWeather(): void {
    this.searchQuery = '';
    this.loadWeather();
  }

  searchLocation(): void {
    const query = this.searchQuery.trim();
    if (!query) {
      this.error.set('Enter a location to search.');
      return;
    }
    this.recentSearches.set([query, ...this.recentSearches().filter((item) => item !== query)].slice(0, 5));
    this.loadWeather(query);
  }

  loadWeather(query?: string): void {
    this.loading.set(true);
    this.error.set('');

    const request = query ? this.dashboard.searchWeather(query) : this.dashboard.getWeather();
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.weather.set(response);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(error.error?.message || 'Unable to load live weather data.');
        this.loading.set(false);
      }
    });
  }
}
