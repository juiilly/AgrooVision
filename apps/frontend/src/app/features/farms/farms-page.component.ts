import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-farms-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">Farm Management</h2>
        <p class="muted">Register farms, monitor soil health, and keep your field base current.</p>
      </div>

      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchTerm" placeholder="Search farms by name or region" />
          <button class="btn btn-primary" (click)="submitFarm()">Add farm</button>
        </div>
        <div class="panel-grid" style="margin-top: 1rem;">
          <input class="field" [(ngModel)]="newFarm.name" placeholder="Farm name" />
          <input class="field" [(ngModel)]="newFarm.cropType" placeholder="Crop type" />
          <input class="field" [(ngModel)]="newFarm.soilType" placeholder="Soil type" />
          <input class="field" [(ngModel)]="newFarm.landSize" type="number" placeholder="Land size (acres)" />
          <input class="field" [(ngModel)]="newFarm.region" placeholder="Region" />
          <input class="field" [(ngModel)]="newFarm.lat" type="number" placeholder="Latitude" />
          <input class="field" [(ngModel)]="newFarm.lng" type="number" placeholder="Longitude" />
        </div>
        <div class="muted" *ngIf="error()" style="margin-top: 0.75rem; color: var(--danger);">{{ error() }}</div>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Your farms</h3>
          <div class="grid">
            <div class="list-card" *ngFor="let farm of filteredFarms()">
              <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
                <div>
                  <strong>{{ farm.name }}</strong>
                  <div class="muted">{{ farm.location.region }}</div>
                </div>
                <button class="btn btn-ghost" (click)="removeFarm(farm.id)">Delete</button>
              </div>
              <div class="muted" style="margin-top:0.5rem;">{{ farm.cropType }} on {{ farm.landSize }} acres, {{ farm.soilType }} soil</div>
              <div class="toolbar" style="margin-top: 0.75rem;">
                <button class="btn btn-secondary" (click)="inspectSoil(farm.id)">Analyze soil</button>
              </div>
            </div>
          </div>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Selected soil analysis</h3>
          <div *ngIf="soil(); else noSoil" class="grid">
            <div class="list-card"><strong>Score</strong><div class="muted">{{ soil()?.score }}/100</div></div>
            <div class="list-card"><strong>Fertilizer</strong><div class="muted">{{ soil()?.fertilizer }}</div></div>
            <div class="list-card"><strong>Irrigation</strong><div class="muted">{{ soil()?.irrigationWindow }}</div></div>
            <div class="list-card"><strong>Suggested crops</strong><div class="muted">{{ soil()?.suggestedCrops?.join(', ') }}</div></div>
          </div>
          <ng-template #noSoil><div class="muted">Select a farm to load its soil analysis.</div></ng-template>
        </section>
      </div>
    </section>
  `
})
export class FarmsPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly farms = signal<any[]>([]);
  readonly soil = signal<any | null>(null);
  readonly error = signal('');
  searchTerm = '';
  newFarm = { name: '', cropType: '', soilType: '', landSize: 1, region: '', lat: 20, lng: 73.8 };

  constructor() {
    this.loadFarms();
  }

  loadFarms(): void {
    this.dashboard.getFarms().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.farms.set(response.farms || []));
  }

  filteredFarms(): any[] {
    if (!this.searchTerm) return this.farms();
    const query = this.searchTerm.toLowerCase();
    return this.farms().filter((farm) => farm.name.toLowerCase().includes(query) || farm.location.region.toLowerCase().includes(query));
  }

  submitFarm(): void {
    this.error.set('');
    this.dashboard.createFarm(this.newFarm).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.newFarm = { name: '', cropType: '', soilType: '', landSize: 1, region: '', lat: 20, lng: 73.8 };
        this.loadFarms();
      },
      error: (error) => this.error.set(error.error?.message || 'Unable to add farm.')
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
      this.loadFarms();
    });
  }
}
