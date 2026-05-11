import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-weather-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">{{ 'weather.heroTitle' | t }}</h2>
        <p class="muted">{{ 'weather.heroText' | t }}</p>
      </div>
      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchQuery" [placeholder]="('weather.searchPlaceholder' | t)" (keyup.enter)="searchLocation()" />
          <button class="btn btn-primary" (click)="searchLocation()" [disabled]="loading()">{{ 'common.search' | t }}</button>
          <button class="btn btn-ghost" (click)="loadDefaultWeather()">{{ 'weather.useFarmDefault' | t }}</button>
        </div>
        <div class="muted" *ngIf="error()" style="margin-top: 0.75rem; color: var(--danger);">{{ error() }}</div>
        <div class="muted" *ngIf="weather()?.lastUpdated" style="margin-top: 0.75rem;">{{ 'weather.lastUpdated' | t }} {{ weather()?.lastUpdated | date:'medium' }}</div>
        <div style="margin-top: 0.75rem; display: flex; gap: 0.5rem; flex-wrap: wrap;" *ngIf="recentSearches().length">
          <button class="btn btn-secondary" *ngFor="let item of recentSearches()" (click)="loadWeather(item)">{{ item }}</button>
        </div>
      </div>
      <section class="page-shell" *ngIf="weather(); else loadingTpl">
        <div class="stats-grid">
          <article class="card" style="padding: 1.2rem;"><div class="muted">{{ 'weather.location' | t }}</div><h3 class="section-title">{{ weather()?.location?.city }}</h3><div>{{ weather()?.condition }}</div></article>
          <article class="card" style="padding: 1.2rem;"><div class="muted">{{ 'weather.temperature' | t }}</div><h3 class="section-title">{{ weather()?.temperature }} C</h3><div>{{ displayHealth(weather()?.cropHealth) }}</div></article>
          <article class="card" style="padding: 1.2rem;"><div class="muted">{{ 'weather.humidity' | t }}</div><h3 class="section-title">{{ weather()?.humidity }}%</h3><div>{{ 'weather.pestRisk' | t }} {{ displayRisk(weather()?.risks?.pest) }}</div></article>
          <article class="card" style="padding: 1.2rem;"><div class="muted">{{ 'weather.rainfallNow' | t }}</div><h3 class="section-title">{{ weather()?.rainfall }} mm</h3><div>{{ 'weather.droughtRisk' | t }} {{ displayRisk(weather()?.risks?.drought) }}</div></article>
        </div>
        <div class="panel-grid">
          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">{{ 'weather.liveAdvisories' | t }}</h3>
            <div class="list-card"><strong>{{ 'weather.irrigation' | t }}</strong><div class="muted">{{ weather()?.recommendations?.irrigation }}</div></div>
            <div class="list-card"><strong>{{ 'weather.fertilizer' | t }}</strong><div class="muted">{{ weather()?.recommendations?.fertilizer }}</div></div>
            <div class="list-card"><strong>{{ 'weather.fieldWork' | t }}</strong><div class="muted">{{ weather()?.recommendations?.fieldwork }}</div></div>
            <div class="list-card"><strong>{{ 'weather.bestCropOptions' | t }}</strong><div class="muted">{{ weather()?.recommendations?.cropAdvice?.join(', ') }}</div></div>
          </section>
          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">{{ 'weather.activeAlerts' | t }}</h3>
            <div class="grid" *ngIf="weather()?.alerts?.length; else alertFree">
              <div class="list-card" *ngFor="let alert of weather()?.alerts">
                <div class="pill" [ngClass]="alert.level === 'high' ? 'danger' : 'warning'">{{ alertType(alert.type) }}</div>
                <div class="muted" style="margin-top: 0.5rem;">{{ alert.message }}</div>
              </div>
            </div>
            <ng-template #alertFree><div class="muted">{{ 'weather.noAlerts' | t }}</div></ng-template>
          </section>
        </div>
        <section class="card" style="padding: 1.4rem;">
          <div style="display:flex; justify-content:space-between; gap:1rem; align-items:center; flex-wrap:wrap;">
            <h3 class="section-title">{{ 'weather.outlookTitle' | t }}</h3>
            <div class="muted">{{ 'weather.outlookHint' | t }}</div>
          </div>
          <div class="panel-grid" style="margin-top: 1rem;">
            <div class="list-card" *ngFor="let item of weather()?.forecasts?.hourly">
              <strong>{{ item.time | date:'shortTime' }}</strong>
              <div>{{ item.temperature }} C</div>
              <div class="muted">{{ item.condition }}</div>
              <div class="muted">{{ 'weather.humidity' | t }} {{ item.humidity }}%</div>
              <div class="muted">{{ 'weather.rainChanceLine' | t }} {{ item.rainfall }} mm | {{ item.rainChance }}%</div>
            </div>
          </div>
        </section>
      </section>
      <ng-template #loadingTpl><div class="card" style="padding: 1.5rem;">{{ loading() ? ('weather.loading' | t) : ('weather.searchPrompt' | t) }}</div></ng-template>
    </section>
  `
})
export class WeatherPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TranslationService);
  readonly weather = signal<any | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly recentSearches = signal<string[]>([]);
  searchQuery = 'Nashik';
  constructor() { this.loadWeather(); }
  displayHealth(value?: string): string { return value ? this.i18n.t(`health.${value.toLowerCase()}`) : ''; }
  displayRisk(value?: string): string { return value ? this.i18n.t(`risk.${value.toLowerCase()}`) : ''; }
  alertType(type?: string): string { return type ? this.i18n.t(`alert.${type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`) : ''; }
  loadDefaultWeather(): void { this.searchQuery = ''; this.loadWeather(); }
  searchLocation(): void { const query = this.searchQuery.trim(); if (!query) { this.error.set(this.i18n.t('errors.enterLocation')); return; } this.recentSearches.set([query, ...this.recentSearches().filter((item) => item !== query)].slice(0, 5)); this.loadWeather(query); }
  loadWeather(query?: string): void { this.loading.set(true); this.error.set(''); const request = query ? this.dashboard.searchWeather(query) : this.dashboard.getWeather(); request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (response) => { this.weather.set(response); this.loading.set(false); }, error: (error) => { this.error.set(error.error?.message || this.i18n.t('errors.weatherLoadFailed')); this.loading.set(false); } }); }
}
