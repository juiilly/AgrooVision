import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { switchMap, timer } from 'rxjs';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-dashboard-page',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="page-shell" *ngIf="data(); else stateBlock">
      <div class="hero-card card">
        <div class="toolbar" style="justify-content:space-between; align-items:flex-start;">
          <div>
            <span class="pill" [ngClass]="healthClass(data()?.weather?.cropHealth)">{{ displayHealth(data()?.weather?.cropHealth) || ('common.noData' | t) }}</span>
            <h1 style="font-family: 'Space Grotesk', sans-serif; font-size: 2.2rem; margin: 0.6rem 0 0.35rem;">{{ 'dashboard.heroTitle' | t }}</h1>
            <p class="muted" style="max-width: 720px; margin: 0;">{{ 'dashboard.heroText' | t }}</p>
            <div class="muted" *ngIf="data()?.lastUpdated" style="margin-top:0.75rem;">{{ 'common.lastRefreshed' | t }} {{ data()?.lastUpdated | date:'medium' }}</div>
          </div>
          <div class="toolbar" style="justify-content:flex-end;">
            <span class="pill" [ngClass]="data()?.integrations?.weatherLive ? 'success' : 'warning'">Weather {{ data()?.integrations?.weatherLive ? 'live' : 'retrying' }}</span>
            <span class="pill" [ngClass]="data()?.integrations?.marketLive ? 'success' : 'warning'">Market {{ data()?.integrations?.marketLive ? 'live' : 'waiting on provider' }}</span>
          </div>
        </div>
      </div>

      <div class="stats-grid">
        <article class="card" style="padding: 1.2rem;" *ngIf="data()?.weather as weather; else noWeatherCard">
          <div class="muted">{{ 'dashboard.weatherSummary' | t }}</div>
          <h3 class="section-title">{{ weather.temperature }} C</h3>
          <div>{{ weather.condition }}</div>
          <div class="muted">{{ 'dashboard.humidityRainfall' | t:{humidity: weather.humidity, rainfall: weather.rainfall} }}</div>
        </article>
        <ng-template #noWeatherCard>
          <article class="card" style="padding: 1.2rem;">
            <div class="muted">{{ 'dashboard.weatherSummary' | t }}</div>
            <h3 class="section-title">{{ 'common.noData' | t }}</h3>
            <div class="muted">Live farm weather is being refreshed.</div>
          </article>
        </ng-template>

        <article class="card" style="padding: 1.2rem;" *ngIf="bestCommodity() as commodity; else noMarketCard">
          <div class="muted">{{ 'dashboard.marketPulse' | t }}</div>
          <h3 class="section-title">{{ commodityLabel(commodity.crop) || commodity.crop }}</h3>
          <div>{{ commodity.currentPrice }} {{ commodity.unit }}</div>
          <div [style.color]="commodity.delta >= 0 ? 'var(--success)' : 'var(--danger)'">{{ commodity.delta >= 0 ? '+' : '' }}{{ commodity.delta }}</div>
        </article>
        <ng-template #noMarketCard>
          <article class="card" style="padding: 1.2rem;">
            <div class="muted">{{ 'dashboard.marketPulse' | t }}</div>
            <h3 class="section-title">Live mandi feed unavailable</h3>
            <div class="muted">The dashboard is still showing your weather, farm, stock, and shipment data.</div>
          </article>
        </ng-template>

        <article class="card" style="padding: 1.2rem;">
          <div class="muted">{{ 'dashboard.activeShipments' | t }}</div>
          <h3 class="section-title">{{ data()?.shipments?.length || 0 }}</h3>
          <div>{{ delayedCount() }} {{ 'dashboard.delayed' | t }}</div>
        </article>

        <article class="card" style="padding: 1.2rem;">
          <div class="muted">{{ 'dashboard.inventoryStock' | t }}</div>
          <h3 class="section-title">{{ totalInventory() | number:'1.1-1' }} {{ 'dashboard.tons' | t }}</h3>
          <div>{{ lowStockCount() }} {{ 'dashboard.lowStockLocations' | t }}</div>
        </article>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'dashboard.alerts' | t }}</h3>
          <div class="grid" *ngIf="data()?.alerts?.length; else noAlerts">
            <div class="list-card" *ngFor="let alert of data()?.alerts">
              <div class="pill" [ngClass]="alert.severity === 'high' ? 'danger' : 'warning'">{{ alertType(alert.type) || alert.type }}</div>
              <h4 style="margin: 0.5rem 0 0.25rem;">{{ alert.title || alertType(alert.type) }}</h4>
              <div class="muted">{{ alert.description || alert.message }}</div>
            </div>
          </div>
          <ng-template #noAlerts><div class="muted">{{ 'dashboard.noAlerts' | t }}</div></ng-template>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'dashboard.quickActions' | t }}</h3>
          <div class="grid">
            <button class="btn btn-secondary" *ngFor="let action of localizedActions()" (click)="goTo(action.route)">{{ action.label | t }}</button>
          </div>
        </section>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'dashboard.marketPulse' | t }}</h3>
          <div class="grid" *ngIf="data()?.market?.forecast?.length; else noMarketForecast">
            <div class="list-card" *ngFor="let item of marketHighlights()">
              <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
                <strong>{{ commodityLabel(item.crop) || item.crop }}</strong>
                <span [style.color]="item.delta >= 0 ? 'var(--success)' : 'var(--danger)'">{{ item.delta >= 0 ? '+' : '' }}{{ item.delta }}</span>
              </div>
              <div class="muted">{{ item.currentPrice }} {{ item.unit }}</div>
              <div class="muted">{{ item.recommendation }}</div>
            </div>
          </div>
          <ng-template #noMarketForecast><div class="muted">Live mandi pricing is temporarily unavailable.</div></ng-template>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'farms.yourFarms' | t }}</h3>
          <div class="grid" *ngIf="data()?.farms?.length; else noFarms">
            <div class="list-card" *ngFor="let farm of visibleFarms()">
              <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
                <strong>{{ farm.name }}</strong>
                <span class="pill warning">{{ farm.soilType }}</span>
              </div>
              <div class="muted">{{ farm.location?.region || farm.region }} | {{ farm.cropType }}</div>
              <div class="muted">{{ farm.landSize || farm.landSizeAcres }} {{ 'farms.acres' | t }}</div>
            </div>
          </div>
          <ng-template #noFarms><div class="muted">{{ 'common.noData' | t }}</div></ng-template>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'supply.activeShipments' | t }}</h3>
          <div class="grid" *ngIf="data()?.shipments?.length; else noShipments">
            <div class="list-card" *ngFor="let shipment of recentShipments()">
              <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
                <strong>{{ shipment.crop }}</strong>
                <span class="pill" [ngClass]="shipment.status === 'Delivered' ? 'success' : shipment.status === 'Delayed' ? 'danger' : 'warning'">{{ shipment.status }}</span>
              </div>
              <div class="muted">{{ shipment.from }} to {{ shipment.to }}</div>
              <div class="muted">{{ shipmentProgress(shipment) }}% progress</div>
            </div>
          </div>
          <ng-template #noShipments><div class="muted">{{ 'supply.noShipments' | t }}</div></ng-template>
        </section>
      </div>

      <div class="panel-grid" *ngIf="data()?.analytics as analytics">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'dashboard.yieldTrend' | t }}</h3>
          <div class="chart-bars">
            <div class="chart-bar" *ngFor="let point of analytics.yieldTrend">
              <div [style.height.%]="barHeight(point.yield, maxYield())"></div>
              <div class="chart-label">{{ point.month }}</div>
            </div>
          </div>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'dashboard.profitTrend' | t }}</h3>
          <div class="chart-bars">
            <div class="chart-bar" *ngFor="let point of analytics.profitTrend">
              <div [style.height.%]="barHeight(point.profit, maxProfit())"></div>
              <div class="chart-label">{{ point.month }}</div>
            </div>
          </div>
        </section>
      </div>

      <section class="card" style="padding: 1.4rem;" *ngIf="data()?.analytics as analytics">
        <div class="panel-grid">
          <div>
            <h3 class="section-title">{{ 'dashboard.weatherImpactTitle' | t }}</h3>
            <div class="grid">
              <div class="list-card" *ngFor="let item of analytics.weatherImpact">
                <div style="display:flex; justify-content:space-between; gap:1rem;"><strong>{{ item.factor }}</strong><span>{{ item.impact }}%</span></div>
                <div style="height:10px; background:rgba(29,45,37,0.08); border-radius:999px; overflow:hidden; margin-top:0.6rem;"><div style="height:100%; background:linear-gradient(90deg,var(--secondary),var(--primary));" [style.width.%]="item.impact"></div></div>
              </div>
            </div>
          </div>
          <div>
            <h3 class="section-title">{{ 'dashboard.performanceSnapshot' | t }}</h3>
            <div class="stats-grid">
              <div class="list-card"><strong>{{ analytics.totalYield }}</strong><div class="muted">{{ 'dashboard.totalYield' | t }}</div></div>
              <div class="list-card"><strong>{{ analytics.totalProfit | number:'1.0-0' }}</strong><div class="muted">{{ 'dashboard.totalProfit' | t }}</div></div>
              <div class="list-card"><strong>{{ data()?.farms?.length || 0 }}</strong><div class="muted">{{ 'dashboard.registeredFarms' | t }}</div></div>
              <div class="list-card"><strong>{{ data()?.soil?.score || 0 }}/100</strong><div class="muted">{{ 'dashboard.soilReadiness' | t }}</div></div>
            </div>
          </div>
        </div>
      </section>
    </section>

    <ng-template #stateBlock>
      <div class="card" style="padding: 1.5rem;" *ngIf="error(); else loading">
        <h3 class="section-title">Dashboard temporarily unavailable</h3>
        <div class="muted">{{ error() }}</div>
      </div>
      <ng-template #loading>
        <div class="card" style="padding: 1.5rem;">{{ 'dashboard.loading' | t }}</div>
      </ng-template>
    </ng-template>
  `
})
export class DashboardPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TranslationService);
  readonly data = signal<any | null>(null);
  readonly error = signal('');

  constructor() {
    timer(0, 60000)
      .pipe(switchMap(() => this.dashboard.getDashboard()), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.data.set(response);
          this.error.set('');
        },
        error: (error) => {
          this.data.set(null);
          this.error.set(error?.error?.message || 'Unable to load dashboard data right now.');
        }
      });
  }

  goTo(route: string): void { void this.router.navigateByUrl(route); }
  healthClass(health?: string): string { return health === 'Healthy' ? 'success' : health === 'Risk' ? 'warning' : health ? 'danger' : 'warning'; }
  displayHealth(health?: string): string { return health ? this.i18n.t(`health.${health.toLowerCase()}`) : ''; }
  commodityLabel(crop?: string): string { return crop ? this.i18n.t(`commodity.${crop.toLowerCase()}`) : ''; }
  alertType(type?: string): string { return type ? this.i18n.t(`alert.${type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`) : ''; }
  bestCommodity(): any { return this.data()?.market?.forecast?.[0] || null; }
  marketHighlights(): any[] { return this.data()?.market?.forecast?.slice(0, 3) || []; }
  visibleFarms(): any[] { return this.data()?.farms?.slice(0, 3) || []; }
  recentShipments(): any[] { return this.data()?.shipments?.slice(0, 3) || []; }
  shipmentProgress(shipment: any): number { if (shipment?.progress !== undefined && shipment?.progress !== null) return Number(shipment.progress); return shipment?.status === 'Delivered' ? 100 : shipment?.status === 'Delayed' ? 55 : 72; }
  delayedCount(): number { return this.data()?.shipments?.filter((item: any) => item.status === 'Delayed').length ?? 0; }
  totalInventory(): number { return this.data()?.inventory?.reduce((sum: number, item: any) => sum + Number(item.quantityTons || 0), 0) ?? 0; }
  lowStockCount(): number { return this.data()?.inventory?.filter((item: any) => Number(item.quantityTons || 0) < 5).length ?? 0; }
  maxYield(): number { return Math.max(1, ...(this.data()?.analytics?.yieldTrend?.map((p: any) => Number(p.yield || 0)) || [1])); }
  maxProfit(): number { return Math.max(1, ...(this.data()?.analytics?.profitTrend?.map((p: any) => Number(p.profit || 0)) || [1])); }
  barHeight(value: number, max: number): number { return Math.max(8, Math.round((Number(value || 0) / Math.max(max, 1)) * 100)); }
  localizedActions(): any[] {
    const labels: Record<string, string> = {
      '/weather': 'dashboard.action.reviewWeather',
      '/inventory': 'dashboard.action.manageInventory',
      '/supply-chain': 'dashboard.action.trackShipments',
      '/market': 'dashboard.action.reviewMarket',
      '/farms': 'farms.addFarm'
    };
    return (this.data()?.quickActions || []).map((action: any) => ({ ...action, label: labels[action.route] || action.label }));
  }
}
