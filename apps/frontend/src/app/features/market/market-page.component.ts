import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { switchMap, timer } from 'rxjs';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-market-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">India Mandi Market Intelligence</h2>
        <p class="muted">Live AGMARKNET mandi prices in rupees, with best-market discovery and sale planning.</p>
        <div class="muted" *ngIf="market()">Source: {{ market()?.sourceLabel }} | Latest mandi date: {{ market()?.freshestDate }}</div>
      </div>

      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchQuery" placeholder="Filter commodities" />
          <select class="field" style="max-width: 220px;" [(ngModel)]="selectedCrop">
            <option value="all">All commodities</option>
            <option *ngFor="let item of market()?.commodities" [value]="item.crop">{{ item.label }}</option>
          </select>
        </div>
      </div>

      <section *ngIf="market(); else loading" class="page-shell">
        <div class="stats-grid">
          <article class="card" style="padding: 1.2rem;" *ngFor="let item of filteredCommodities()">
            <div class="muted">{{ item.label }}</div>
            <h3 class="section-title">Rs {{ item.currentPrice | number:'1.0-0' }}</h3>
            <div class="muted">{{ item.unit }} | {{ item.sourceDateLabel }}</div>
            <div [style.color]="item.delta >= 0 ? 'var(--success)' : 'var(--danger)'">
              {{ item.delta >= 0 ? '+' : '' }}Rs {{ item.delta | number:'1.0-0' }}
              <span class="muted">vs previous available mandi date</span>
            </div>
            <div class="muted">Best mandi: {{ item.bestMarket.name }} ({{ item.bestMarket.state }}) at Rs {{ item.bestMarket.modalPrice | number:'1.0-0' }}</div>
            <button class="btn btn-secondary" style="margin-top: 0.75rem;" (click)="toggleWatch(item.crop)">{{ watchlist().includes(item.crop) ? 'Remove watch' : 'Watch commodity' }}</button>
          </article>
        </div>

        <div class="panel-grid">
          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">Selling advice</h3>
            <div class="list-card" *ngFor="let item of filteredCommodities()">
              <strong>{{ item.label }}</strong>
              <div class="muted">{{ item.recommendation }}</div>
              <div class="muted">Coverage: {{ item.marketCount }} markets on {{ item.sourceDateLabel }}</div>
            </div>
          </section>

          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">Revenue calculator</h3>
            <select class="field" [(ngModel)]="calculatorCrop">
              <option *ngFor="let item of market()?.commodities" [value]="item.crop">{{ item.label }}</option>
            </select>
            <input class="field" style="margin-top: 0.75rem;" type="number" [(ngModel)]="calculatorQuantity" placeholder="Quantity in quintals" />
            <div class="list-card" style="margin-top: 0.75rem;">
              <div class="muted">Estimated revenue at current mandi average</div>
              <h3 class="section-title">Rs {{ projectedRevenue() | number:'1.0-0' }}</h3>
            </div>
          </section>
        </div>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Top mandis for selected commodities</h3>
          <div class="list-card" *ngFor="let row of visibleMarkets()">
            <div style="display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
              <div>
                <strong>{{ row.market }}</strong>
                <div class="muted">{{ row.district }}, {{ row.state }} | {{ row.commodity }}</div>
                <div class="muted">Variety: {{ row.variety }} | Grade: {{ row.grade }}</div>
              </div>
              <div style="text-align: right;">
                <div><strong>Modal:</strong> Rs {{ row.modalPrice | number:'1.0-0' }}</div>
                <div class="muted">Min: Rs {{ row.minPrice | number:'1.0-0' }} | Max: Rs {{ row.maxPrice | number:'1.0-0' }}</div>
                <div class="muted">{{ row.arrivalDate }}</div>
              </div>
            </div>
          </div>
        </section>
      </section>

      <ng-template #loading>
        <div class="card" style="padding: 1.5rem;">Loading live mandi market data...</div>
      </ng-template>
    </section>
  `
})
export class MarketPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly market = signal<any | null>(null);
  readonly watchlist = signal<string[]>([]);
  searchQuery = '';
  selectedCrop = 'all';
  calculatorCrop = 'wheat';
  calculatorQuantity = 10;

  constructor() {
    timer(0, 300000)
      .pipe(switchMap(() => this.dashboard.getMarket()), takeUntilDestroyed(this.destroyRef))
      .subscribe((response) => {
        this.market.set(response);
        if (response.commodities?.length && !response.commodities.some((item: any) => item.crop === this.calculatorCrop)) {
          this.calculatorCrop = response.commodities[0].crop;
        }
      });
  }

  filteredCommodities(): any[] {
    const items = this.market()?.commodities || [];
    return items.filter((item: any) => {
      const matchesCrop = this.selectedCrop === 'all' || item.crop === this.selectedCrop;
      const query = this.searchQuery.toLowerCase();
      const matchesSearch = !query || item.crop.toLowerCase().includes(query) || item.label.toLowerCase().includes(query);
      return matchesCrop && matchesSearch;
    });
  }

  visibleMarkets(): any[] {
    return this.filteredCommodities().flatMap((item: any) =>
      (item.topMarkets || []).map((market: any) => ({
        ...market,
        commodity: item.label
      }))
    );
  }

  toggleWatch(crop: string): void {
    this.watchlist.set(
      this.watchlist().includes(crop)
        ? this.watchlist().filter((item) => item !== crop)
        : [...this.watchlist(), crop]
    );
  }

  projectedRevenue(): number {
    const commodity = this.market()?.commodities?.find((item: any) => item.crop === this.calculatorCrop);
    return commodity ? Number(commodity.currentPrice) * Number(this.calculatorQuantity || 0) : 0;
  }
}
