import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-farms-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">{{ 'farms.heroTitle' | t }}</h2>
        <p class="muted">{{ 'farms.heroText' | t }}</p>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.2rem;">
          <div class="toolbar" style="justify-content:space-between; align-items:flex-start; margin-bottom: 1rem;">
            <div>
              <h3 class="section-title">{{ editingFarmId() ? ('farms.editTitle' | t) : ('farms.formTitle' | t) }}</h3>
              <p class="muted" style="margin: 0;">{{ editingFarmId() ? ('farms.editHint' | t) : ('farms.formHint' | t) }}</p>
            </div>
            <span class="pill" [ngClass]="editingFarmId() ? 'warning' : 'success'">{{ editingFarmId() ? ('farms.editMode' | t) : ('farms.createMode' | t) }}</span>
          </div>

          <div class="panel-grid">
            <input class="field" [(ngModel)]="farmForm.name" [placeholder]="('farms.farmName' | t)" />
            <input class="field" [(ngModel)]="farmForm.cropType" [placeholder]="('farms.cropType' | t)" />
            <input class="field" [(ngModel)]="farmForm.soilType" [placeholder]="('farms.soilType' | t)" />
            <input class="field" [(ngModel)]="farmForm.landSize" type="number" min="0.1" step="0.1" [placeholder]="('farms.landSize' | t)" />
            <input class="field" [(ngModel)]="farmForm.region" [placeholder]="('farms.region' | t)" />
            <input class="field" [(ngModel)]="farmForm.lat" type="number" step="0.0001" [placeholder]="('farms.latitude' | t)" />
            <input class="field" [(ngModel)]="farmForm.lng" type="number" step="0.0001" [placeholder]="('farms.longitude' | t)" />
          </div>

          <div class="toolbar" style="margin-top: 1rem;">
            <button class="btn btn-primary" (click)="submitFarm()" [disabled]="saving() || farmInvalid()">{{ saving() ? ('common.saving' | t) : editingFarmId() ? ('farms.saveChanges' | t) : ('farms.saveFarm' | t) }}</button>
            <button class="btn btn-ghost" (click)="resetForm()">{{ editingFarmId() ? ('common.cancelEdit' | t) : ('common.clearForm' | t) }}</button>
          </div>

          <div class="muted" *ngIf="helperMessage()" style="margin-top: 0.75rem;">{{ helperMessage() }}</div>
          <div *ngIf="success()" style="margin-top: 0.75rem; color: var(--success);">{{ success() }}</div>
          <div *ngIf="error()" style="margin-top: 0.75rem; color: var(--danger);">{{ error() }}</div>
        </section>

        <section class="card" style="padding: 1.2rem; overflow:hidden;">
          <div class="toolbar" style="margin-bottom: 1rem;">
            <input class="field" [(ngModel)]="searchTerm" [placeholder]="('farms.searchPlaceholder' | t)" />
            <select class="field" style="max-width: 220px;" [(ngModel)]="sortKey">
              <option value="name">{{ 'farms.sortByName' | t }}</option>
              <option value="acres">{{ 'farms.sortByAcres' | t }}</option>
              <option value="crop">{{ 'farms.sortByCrop' | t }}</option>
            </select>
            <button class="btn btn-secondary" (click)="exportCsv()">{{ 'common.exportCsv' | t }}</button>
          </div>
          <div class="toolbar" style="margin-bottom: 1rem;">
            <button class="btn" [ngClass]="activeCropFilter() === 'all' ? 'btn-primary' : 'btn-ghost'" (click)="activeCropFilter.set('all')">{{ 'common.all' | t }}</button>
            <button class="btn" *ngFor="let crop of cropFilters()" [ngClass]="activeCropFilter() === crop ? 'btn-primary' : 'btn-ghost'" (click)="activeCropFilter.set(crop)">{{ crop }}</button>
          </div>
          <h3 class="section-title">{{ 'farms.reportTitle' | t }}</h3>
          <div class="stats-grid">
            <div class="list-card"><strong>{{ filteredSortedFarms().length }}</strong><div class="muted">{{ 'farms.totalFarms' | t }}</div></div>
            <div class="list-card"><strong>{{ totalAcres() | number:'1.0-1' }}</strong><div class="muted">{{ 'farms.totalAcres' | t }}</div></div>
            <div class="list-card"><strong>{{ averageAcres() | number:'1.0-1' }}</strong><div class="muted">{{ 'farms.avgAcres' | t }}</div></div>
            <div class="list-card"><strong>{{ uniqueCrops() }}</strong><div class="muted">{{ 'farms.activeCrops' | t }}</div></div>
            <div class="list-card"><strong>{{ largestFarm()?.name || '-' }}</strong><div class="muted">{{ 'farms.largestFarm' | t }}</div></div>
            <div class="list-card"><strong>{{ dominantSoil() }}</strong><div class="muted">{{ 'farms.dominantSoil' | t }}</div></div>
          </div>
        </section>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'farms.yourFarms' | t }}</h3>
          <div class="grid" *ngIf="filteredSortedFarms().length; else noFarmMatches">
            <div class="list-card" *ngFor="let farm of filteredSortedFarms()">
              <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
                <div>
                  <strong>{{ farm.name }}</strong>
                  <div class="muted">{{ farm.location.region }}</div>
                </div>
                <div class="toolbar">
                  <button class="btn btn-secondary" (click)="startEdit(farm)">{{ 'common.edit' | t }}</button>
                  <button class="btn btn-ghost" (click)="removeFarm(farm.id)">{{ 'common.delete' | t }}</button>
                </div>
              </div>
              <div class="muted" style="margin-top:0.5rem;">{{ farm.cropType }} | {{ farm.landSize }} {{ 'farms.acres' | t }} | {{ farm.soilType }}</div>
              <div class="muted">{{ 'farms.totalYieldLabel' | t }} {{ farmYield(farm) | number:'1.0-1' }} t | {{ 'farms.totalProfitLabel' | t }} {{ farmProfit(farm) | number:'1.0-0' }}</div>
              <div class="toolbar" style="margin-top: 0.75rem;">
                <button class="btn btn-secondary" (click)="inspectSoil(farm.id)">{{ 'farms.analyzeSoil' | t }}</button>
              </div>
            </div>
          </div>
          <ng-template #noFarmMatches><div class="muted">{{ 'farms.noMatches' | t }}</div></ng-template>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">{{ 'farms.soilAnalysis' | t }}</h3>
          <div *ngIf="soil(); else noSoil" class="grid">
            <div class="list-card"><strong>{{ 'farms.score' | t }}</strong><div class="muted">{{ soil()?.score }}/100</div></div>
            <div class="list-card"><strong>{{ 'farms.fertilizer' | t }}</strong><div class="muted">{{ soil()?.fertilizer }}</div></div>
            <div class="list-card"><strong>{{ 'farms.irrigationWindow' | t }}</strong><div class="muted">{{ soil()?.irrigationWindow }}</div></div>
            <div class="list-card"><strong>{{ 'farms.suggestedCrops' | t }}</strong><div class="muted">{{ soil()?.suggestedCrops?.join(', ') }}</div></div>
          </div>
          <ng-template #noSoil><div class="muted">{{ 'farms.noSoil' | t }}</div></ng-template>
        </section>
      </div>
    </section>
  `
})
export class FarmsPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TranslationService);
  readonly farms = signal<any[]>([]);
  readonly soil = signal<any | null>(null);
  readonly editingFarmId = signal<string | null>(null);
  readonly activeCropFilter = signal<string>('all');
  readonly error = signal('');
  readonly success = signal('');
  readonly saving = signal(false);
  searchTerm = '';
  sortKey: 'name' | 'acres' | 'crop' = 'name';
  farmForm = this.createEmptyForm();

  constructor() {
    this.loadFarms();
  }

  createEmptyForm() {
    return { name: '', cropType: '', soilType: '', landSize: 1, region: '', lat: 20, lng: 73.8 };
  }

  loadFarms(): void {
    this.dashboard.getFarms().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.farms.set(response.farms || []));
  }

  cropFilters(): string[] {
    const counts = new Map<string, number>();
    this.farms().forEach((farm) => counts.set(farm.cropType, (counts.get(farm.cropType) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([crop]) => crop);
  }

  filteredSortedFarms(): any[] {
    const query = this.searchTerm.toLowerCase();
    const cropFilter = this.activeCropFilter();
    const filtered = this.farms().filter((farm) => {
      const matchesSearch = !query || `${farm.name} ${farm.location.region} ${farm.cropType} ${farm.soilType}`.toLowerCase().includes(query);
      const matchesCrop = cropFilter === 'all' || farm.cropType === cropFilter;
      return matchesSearch && matchesCrop;
    });

    return [...filtered].sort((a, b) => {
      if (this.sortKey === 'acres') return Number(b.landSize || 0) - Number(a.landSize || 0);
      if (this.sortKey === 'crop') return String(a.cropType).localeCompare(String(b.cropType));
      return String(a.name).localeCompare(String(b.name));
    });
  }

  totalAcres(): number {
    return this.filteredSortedFarms().reduce((sum, farm) => sum + Number(farm.landSize || 0), 0);
  }

  averageAcres(): number {
    return this.filteredSortedFarms().length ? this.totalAcres() / this.filteredSortedFarms().length : 0;
  }

  uniqueCrops(): number {
    return new Set(this.filteredSortedFarms().map((farm) => farm.cropType)).size;
  }

  largestFarm(): any | null {
    return [...this.filteredSortedFarms()].sort((a, b) => Number(b.landSize || 0) - Number(a.landSize || 0))[0] || null;
  }

  dominantSoil(): string {
    const grouped = new Map<string, number>();
    this.filteredSortedFarms().forEach((farm) => grouped.set(farm.soilType, (grouped.get(farm.soilType) || 0) + 1));
    const [soil] = [...grouped.entries()].sort((a, b) => b[1] - a[1])[0] || ['-'];
    return soil;
  }

  farmYield(farm: any): number {
    return (farm.historicalPerformance || []).reduce((sum: number, season: any) => sum + Number(season.yieldTons || 0), 0);
  }

  farmProfit(farm: any): number {
    return (farm.historicalPerformance || []).reduce((sum: number, season: any) => sum + Number(season.profit || 0), 0);
  }

  farmInvalid(): boolean {
    return !this.farmForm.name.trim() || !this.farmForm.cropType.trim() || !this.farmForm.soilType.trim() || !this.farmForm.region.trim() || Number(this.farmForm.landSize) <= 0 || !Number.isFinite(Number(this.farmForm.lat)) || !Number.isFinite(Number(this.farmForm.lng));
  }

  helperMessage(): string {
    return this.farmInvalid() ? this.i18n.t('farms.fillRequired') : '';
  }

  startEdit(farm: any): void {
    this.editingFarmId.set(farm.id);
    this.farmForm = {
      name: farm.name,
      cropType: farm.cropType,
      soilType: farm.soilType,
      landSize: Number(farm.landSize || 1),
      region: farm.location?.region || '',
      lat: Number(farm.location?.lat || 20),
      lng: Number(farm.location?.lng || 73.8)
    };
    this.error.set('');
    this.success.set('');
  }

  resetForm(): void {
    this.farmForm = this.createEmptyForm();
    this.editingFarmId.set(null);
    this.error.set('');
    this.success.set('');
  }

  exportCsv(): void {
    const rows = this.filteredSortedFarms().map((farm) => [farm.name, farm.cropType, farm.soilType, farm.landSize, farm.location?.region, farm.location?.lat, farm.location?.lng, this.farmYield(farm), this.farmProfit(farm)]);
    this.downloadCsv(['Name', 'Crop Type', 'Soil Type', 'Land Size', 'Region', 'Latitude', 'Longitude', 'Total Yield', 'Total Profit'], rows, 'agrovision-farms.csv');
  }

  downloadCsv(headers: string[], rows: any[][], fileName: string): void {
    const escapeCell = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(escapeCell).join(','), ...rows.map((row) => row.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  submitFarm(): void {
    this.error.set('');
    this.success.set('');
    if (this.farmInvalid()) {
      this.error.set(this.i18n.t('farms.fillRequired'));
      return;
    }

    this.saving.set(true);
    const request = this.editingFarmId()
      ? this.dashboard.updateFarm(this.editingFarmId()!, this.farmForm)
      : this.dashboard.createFarm(this.farmForm);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        const message = this.editingFarmId() ? this.i18n.t('farms.farmUpdated') : this.i18n.t('farms.farmSaved');
        this.resetForm();
        this.success.set(message);
        this.loadFarms();
      },
      error: (error) => {
        this.saving.set(false);
        this.error.set(error.error?.message || this.i18n.t('errors.addFarmFailed'));
      }
    });
  }

  inspectSoil(farmId: string): void {
    this.dashboard.getSoilHealth(farmId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.soil.set(response));
  }

  removeFarm(farmId: string): void {
    this.dashboard.deleteFarm(farmId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.soil()?.farmId === farmId) {
        this.soil.set(null);
      }
      if (this.editingFarmId() === farmId) {
        this.resetForm();
      }
      this.success.set(this.i18n.t('farms.farmRemoved'));
      this.loadFarms();
    });
  }
}
