import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { switchMap, timer } from 'rxjs';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-dashboard-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-shell" *ngIf="data(); else loading">
      <div class="hero-card card">
        <span class="pill" [ngClass]="healthClass(data()?.weather?.cropHealth)">{{ data()?.weather?.cropHealth || 'No data' }}</span>
        <h1 style="font-family: 'Space Grotesk', sans-serif; font-size: 2.2rem; margin: 0.6rem 0 0.35rem;">Smart Farm Operations Center</h1>
        <p class="muted" style="max-width: 720px;">Live weather, live market movement, stock pressure, and shipment health in one control room.</p>
        <div class="muted" *ngIf="data()?.lastUpdated">Last refreshed {{ data()?.lastUpdated | date:'medium' }}</div>
      </div>

      <div class="stats-grid">
        <article class="card" style="padding: 1.2rem;" *ngIf="data()?.weather as weather">
          <div class="muted">Weather summary</div>
          <h3 class="section-title">{{ weather.temperature }} C</h3>
          <div>{{ weather.condition }}</div>
          <div class="muted">Humidity {{ weather.humidity }}%, rainfall {{ weather.rainfall }} mm</div>
        </article>
        <article class="card" style="padding: 1.2rem;" *ngIf="bestCommodity() as commodity">
          <div class="muted">Market pulse</div>
          <h3 class="section-title">{{ commodity.crop | titlecase }}</h3>
          <div>{{ commodity.currentPrice }} {{ commodity.unit }}</div>
          <div [style.color]="commodity.delta >= 0 ? 'var(--success)' : 'var(--danger)'">{{ commodity.delta >= 0 ? '+' : '' }}{{ commodity.delta }}</div>
        </article>
        <article class="card" style="padding: 1.2rem;">
          <div class="muted">Active shipments</div>
          <h3 class="section-title">{{ data()?.shipments?.length || 0 }}</h3>
          <div>{{ delayedCount() }} delayed</div>
        </article>
        <article class="card" style="padding: 1.2rem;">
          <div class="muted">Inventory stock</div>
          <h3 class="section-title">{{ totalInventory() | number:'1.1-1' }} tons</h3>
          <div>{{ lowStockCount() }} low-stock locations</div>
        </article>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Alerts</h3>
          <div class="grid" *ngIf="data()?.alerts?.length; else noAlerts">
            <div class="list-card" *ngFor="let alert of data()?.alerts">
              <div class="pill" [ngClass]="alert.severity === 'high' ? 'danger' : 'warning'">{{ alert.type }}</div>
              <h4 style="margin: 0.5rem 0 0.25rem;">{{ alert.title || alert.type }}</h4>
              <div class="muted">{{ alert.description || alert.message }}</div>
            </div>
          </div>
          <ng-template #noAlerts>
            <div class="muted">No active alerts right now.</div>
          </ng-template>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Quick actions</h3>
          <div class="grid">
            <button class="btn btn-secondary" *ngFor="let action of data()?.quickActions" (click)="goTo(action.route)">{{ action.label }}</button>
          </div>
        </section>
      </div>
    </section>

    <ng-template #loading>
      <div class="card" style="padding: 1.5rem;">Loading dashboard intelligence...</div>
    </ng-template>
  `
})
export class DashboardPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly data = signal<any | null>(null);

  constructor() {
    timer(0, 60000)
      .pipe(switchMap(() => this.dashboard.getDashboard()), takeUntilDestroyed(this.destroyRef))
      .subscribe((response) => this.data.set(response));
  }

  goTo(route: string): void {
    void this.router.navigateByUrl(route);
  }

  healthClass(health?: string): string {
    return health === 'Healthy' ? 'success' : health === 'Risk' ? 'warning' : 'danger';
  }

  bestCommodity(): any {
    return this.data()?.market?.forecast?.[0] || null;
  }

  delayedCount(): number {
    return this.data()?.shipments?.filter((item: any) => item.status === 'Delayed').length ?? 0;
  }

  totalInventory(): number {
    return this.data()?.inventory?.reduce((sum: number, item: any) => sum + Number(item.quantityTons || 0), 0) ?? 0;
  }

  lowStockCount(): number {
    return this.data()?.inventory?.filter((item: any) => Number(item.quantityTons || 0) < 5).length ?? 0;
  }
}
