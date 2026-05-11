import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, of, switchMap, timer } from 'rxjs';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-market-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">{{ 'market.heroTitle' | t }}</h2>
        <p class="muted">{{ 'market.heroText' | t }}</p>
        <div class="muted" *ngIf="market()">{{ 'market.sourceLine' | t }} {{ 'market.sourceLabel' | t }} | {{ 'market.latestMandiDate' | t }} {{ market()?.freshestDate }}</div>
        <div *ngIf="market()?.stale" style="margin-top:0.5rem; color: var(--warning);">{{ market()?.warning || 'Market page is showing the last successful snapshot while the live provider recovers.' }}</div>
        <div *ngIf="error()" style="margin-top:0.5rem; color: var(--danger);">{{ error() }}</div>
      </div>
      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchQuery" [placeholder]="('market.filterPlaceholder' | t)" />
          <select class="field" style="max-width: 220px;" [(ngModel)]="selectedCrop">
            <option value="all">{{ 'market.allCommodities' | t }}</option>
            <option *ngFor="let item of market()?.commodities" [value]="item.crop">{{ commodityLabel(item.crop) }}</option>
          </select>
        </div>
      </div>
      <section *ngIf="market(); else loading" class="page-shell">
        <div class="stats-grid">
          <article class="card" style="padding: 1.2rem;" *ngFor="let item of filteredCommodities()">
            <div class="muted">{{ commodityLabel(item.crop) }}</div>
            <h3 class="section-title">Rs {{ item.currentPrice | number:'1.0-0' }}</h3>
            <div class="muted">{{ item.unit }} | {{ item.sourceDateLabel }}</div>
            <div [style.color]="item.delta >= 0 ? 'var(--success)' : 'var(--danger)'">{{ item.delta >= 0 ? '+' : '' }}Rs {{ item.delta | number:'1.0-0' }} <span class="muted">{{ 'market.vsPreviousDate' | t }}</span></div>
            <div class="muted">{{ 'market.bestMandi' | t }} {{ item.bestMarket.name }} ({{ item.bestMarket.state }}) {{ 'market.atPrice' | t }} Rs {{ item.bestMarket.modalPrice | number:'1.0-0' }}</div>
            <button class="btn btn-secondary" style="margin-top: 0.75rem;" (click)="toggleWatch(item.crop)">{{ watchlist().includes(item.crop) ? ('market.removeWatch' | t) : ('market.watchCommodity' | t) }}</button>
          </article>
        </div>
        <div class="panel-grid">
          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">{{ 'market.sellingAdvice' | t }}</h3>
            <div class="list-card" *ngFor="let item of filteredCommodities()">
              <strong>{{ commodityLabel(item.crop) }}</strong>
              <div class="muted">{{ recommendationLabel(item.recommendation) }}</div>
              <div class="muted">{{ 'market.coverage' | t }} {{ item.marketCount }} {{ 'market.marketsOn' | t }} {{ item.sourceDateLabel }}</div>
            </div>
          </section>
          <section class="card" style="padding: 1.4rem;">
            <h3 class="section-title">{{ 'market.revenueCalculator' | t }}</h3>
            <select class="field" [(ngModel)]="calculatorCrop">
              <option *ngFor="let item of market()?.commodities" [value]="item.crop">{{ commodityLabel(item.crop) }}</option>
            </select>
            <input class="field" style="margin-top: 0.75rem;" type="number" [(ngModel)]="calculatorQuantity" [placeholder]="('market.quantityPlaceholder' | t)" />
            <div class="list-card" style="margin-top: 0.75rem;"><div class="muted">{{ 'market.estimatedRevenue' | t }}</div><h3 class="section-title">Rs {{ projectedRevenue() | number:'1.0-0' }}</h3></div>
          </section>
        </div>
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'market.topMandis' | t }}</h3>
          <div class="list-card" *ngFor="let row of visibleMarkets()">
            <div style="display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
              <div>
                <strong>{{ row.market }}</strong>
                <div class="muted">{{ row.district }}, {{ row.state }} | {{ commodityLabel(row.crop) }}</div>
                <div class="muted">{{ 'market.variety' | t }} {{ row.variety }} | {{ 'market.grade' | t }} {{ row.grade }}</div>
              </div>
              <div style="text-align: right;">
                <div><strong>{{ 'market.modal' | t }}</strong> Rs {{ row.modalPrice | number:'1.0-0' }}</div>
                <div class="muted">{{ 'market.min' | t }} Rs {{ row.minPrice | number:'1.0-0' }} | {{ 'market.max' | t }} Rs {{ row.maxPrice | number:'1.0-0' }}</div>
                <div class="muted">{{ row.arrivalDate }}</div>
              </div>
            </div>
          </div>
        </section>
      </section>
      <ng-template #loading><div class="card" style="padding: 1.5rem;">{{ 'market.loading' | t }}</div></ng-template>
    </section>
  `
})
export class MarketPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TranslationService);
  readonly market = signal<any | null>(null);
  readonly watchlist = signal<string[]>([]);
  readonly error = signal('');
  searchQuery = '';
  selectedCrop = 'all';
  calculatorCrop = 'wheat';
  calculatorQuantity = 10;

  constructor() {
    timer(0, 300000)
      .pipe(
        switchMap(() =>
          this.dashboard.getMarket().pipe(
            catchError((error) => {
              this.error.set(error?.error?.message || 'Unable to load live mandi data right now.');
              return of(null);
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        if (!response) {
          return;
        }
        this.error.set('');
        this.market.set(response);
        if (response.commodities?.length && !response.commodities.some((item: any) => item.crop === this.calculatorCrop)) {
          this.calculatorCrop = response.commodities[0].crop;
        }
      });
  }

  commodityLabel(crop?: string): string { return crop ? this.i18n.t(`commodity.${String(crop).toLowerCase()}`) : ''; }
  recommendationLabel(text?: string): string { const map: Record<string, string> = { 'Price dispersion is wide across mandis. Route stock to the strongest market before selling.': 'market.rec.dispersion', 'Average mandi prices are improving. Consider staggered selling over the next trading window.': 'market.rec.improving', 'Recent mandi averages are softer. Hold only if storage quality and cash flow allow it.': 'market.rec.softer', 'Market depth is thin right now. Check nearby mandis again before committing the full lot.': 'market.rec.thin', 'Prices are relatively steady across mandis. Sell based on logistics cost and storage pressure.': 'market.rec.steady' }; return text ? this.i18n.t(map[text] || '') || text : ''; }
  filteredCommodities(): any[] { const items = this.market()?.commodities || []; return items.filter((item: any) => { const matchesCrop = this.selectedCrop === 'all' || item.crop === this.selectedCrop; const query = this.searchQuery.toLowerCase(); const matchesSearch = !query || item.crop.toLowerCase().includes(query) || item.label.toLowerCase().includes(query); return matchesCrop && matchesSearch; }); }
  visibleMarkets(): any[] { return this.filteredCommodities().flatMap((item: any) => (item.topMarkets || []).map((market: any) => ({ ...market, crop: item.crop }))); }
  toggleWatch(crop: string): void { this.watchlist.set(this.watchlist().includes(crop) ? this.watchlist().filter((item) => item !== crop) : [...this.watchlist(), crop]); }
  projectedRevenue(): number { const commodity = this.market()?.commodities?.find((item: any) => item.crop === this.calculatorCrop); return commodity ? Number(commodity.currentPrice) * Number(this.calculatorQuantity || 0) : 0; }
}
