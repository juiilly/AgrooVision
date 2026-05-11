import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-inventory-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">{{ 'inventory.heroTitle' | t }}</h2>
        <p class="muted">{{ 'inventory.heroText' | t }}</p>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.2rem;">
          <div class="toolbar" style="justify-content:space-between; align-items:flex-start; margin-bottom: 1rem;">
            <div>
              <h3 class="section-title">{{ editingItemId() ? ('inventory.editTitle' | t) : ('inventory.formTitle' | t) }}</h3>
              <p class="muted" style="margin: 0;">{{ editingItemId() ? ('inventory.editHint' | t) : ('inventory.formHint' | t) }}</p>
            </div>
            <span class="pill" [ngClass]="editingItemId() ? 'warning' : 'success'">{{ editingItemId() ? ('inventory.editMode' | t) : ('inventory.createMode' | t) }}</span>
          </div>

          <div class="panel-grid">
            <input class="field" [(ngModel)]="itemForm.crop" [placeholder]="('inventory.crop' | t)" />
            <input class="field" [(ngModel)]="itemForm.quantityTons" type="number" min="0" step="0.1" [placeholder]="('inventory.quantity' | t)" />
            <input class="field" [(ngModel)]="itemForm.warehouse" [placeholder]="('inventory.warehouse' | t)" />
            <input class="field" [(ngModel)]="itemForm.quality" [placeholder]="('inventory.quality' | t)" />
          </div>

          <div class="toolbar" style="margin-top: 1rem;">
            <button class="btn btn-primary" (click)="submitItem()" [disabled]="saving() || itemInvalid()">{{ saving() ? ('common.saving' | t) : editingItemId() ? ('inventory.saveChanges' | t) : ('inventory.saveItem' | t) }}</button>
            <button class="btn btn-ghost" (click)="resetForm()">{{ editingItemId() ? ('common.cancelEdit' | t) : ('common.clearForm' | t) }}</button>
          </div>

          <div class="muted" *ngIf="helperMessage()" style="margin-top: 0.75rem;">{{ helperMessage() }}</div>
          <div *ngIf="success()" style="margin-top: 0.75rem; color: var(--success);">{{ success() }}</div>
          <div *ngIf="error()" style="margin-top: 0.75rem; color: var(--danger);">{{ error() }}</div>
        </section>

        <section class="card" style="padding: 1.2rem;">
          <div class="toolbar" style="margin-bottom: 1rem;">
            <input class="field" [(ngModel)]="searchTerm" [placeholder]="('inventory.searchPlaceholder' | t)" />
            <select class="field" style="max-width: 220px;" [(ngModel)]="sortKey">
              <option value="crop">{{ 'inventory.sortByCrop' | t }}</option>
              <option value="quantity">{{ 'inventory.sortByQuantity' | t }}</option>
              <option value="warehouse">{{ 'inventory.sortByWarehouse' | t }}</option>
            </select>
            <button class="btn btn-secondary" (click)="exportCsv()">{{ 'common.exportCsv' | t }}</button>
          </div>
          <div class="toolbar" style="margin-bottom: 1rem;">
            <button class="btn" [ngClass]="filterMode() === 'all' ? 'btn-primary' : 'btn-ghost'" (click)="filterMode.set('all')">{{ 'common.all' | t }}</button>
            <button class="btn" [ngClass]="filterMode() === 'low' ? 'btn-primary' : 'btn-ghost'" (click)="filterMode.set('low')">{{ 'inventory.lowStock' | t }}</button>
            <button class="btn" [ngClass]="filterMode() === 'quality-a' ? 'btn-primary' : 'btn-ghost'" (click)="filterMode.set('quality-a')">Quality A</button>
          </div>
          <h3 class="section-title">{{ 'inventory.reportTitle' | t }}</h3>
          <div class="stats-grid">
            <div class="list-card"><strong>{{ filteredSortedInventory().length }}</strong><div class="muted">{{ 'inventory.totalRows' | t }}</div></div>
            <div class="list-card"><strong>{{ totalTons() | number:'1.0-1' }}</strong><div class="muted">{{ 'inventory.totalTons' | t }}</div></div>
            <div class="list-card"><strong>{{ lowStockCount() }}</strong><div class="muted">{{ 'inventory.lowStock' | t }}</div></div>
            <div class="list-card"><strong>{{ warehouseCount() }}</strong><div class="muted">{{ 'inventory.warehouses' | t }}</div></div>
            <div class="list-card"><strong>{{ averageWarehouseLoad() | number:'1.0-1' }}</strong><div class="muted">{{ 'inventory.avgWarehouseLoad' | t }}</div></div>
            <div class="list-card"><strong>{{ atRiskTons() | number:'1.0-1' }}</strong><div class="muted">{{ 'inventory.atRiskTons' | t }}</div></div>
          </div>
        </section>
      </div>

      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">{{ 'inventory.currentStock' | t }}</h3>
        <table class="table" *ngIf="filteredSortedInventory().length; else noItems">
          <thead>
            <tr><th>{{ 'inventory.crop' | t }}</th><th>{{ 'inventory.warehouse' | t }}</th><th>{{ 'inventory.quantityLabel' | t }}</th><th>{{ 'inventory.quality' | t }}</th><th>{{ 'inventory.lastUpdated' | t }}</th><th>{{ 'inventory.actions' | t }}</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of filteredSortedInventory()">
              <td>{{ item.crop }}</td>
              <td>{{ item.warehouse }}</td>
              <td>{{ item.quantityTons }} {{ 'inventory.tons' | t }}</td>
              <td>{{ item.quality }}</td>
              <td>{{ item.updatedAt | date:'short' }}</td>
              <td>
                <div class="toolbar">
                  <button class="btn btn-secondary" (click)="startEdit(item)">{{ 'common.edit' | t }}</button>
                  <button class="btn btn-secondary" (click)="adjust(item, 1)">+1</button>
                  <button class="btn btn-secondary" (click)="adjust(item, -1)">-1</button>
                  <button class="btn btn-ghost" (click)="remove(item.id)">{{ 'common.delete' | t }}</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #noItems><div class="muted">{{ 'inventory.noMatches' | t }}</div></ng-template>
      </section>
    </section>
  `
})
export class InventoryPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TranslationService);
  readonly inventory = signal<any[]>([]);
  readonly editingItemId = signal<string | null>(null);
  readonly filterMode = signal<'all' | 'low' | 'quality-a'>('all');
  readonly saving = signal(false);
  readonly success = signal('');
  readonly error = signal('');
  searchTerm = '';
  sortKey: 'crop' | 'quantity' | 'warehouse' = 'crop';
  itemForm = this.createEmptyForm();

  constructor() {
    this.loadInventory();
  }

  createEmptyForm() {
    return { crop: '', quantityTons: 1, warehouse: '', quality: 'A' };
  }

  loadInventory(): void {
    this.dashboard.getInventory().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.inventory.set(response.inventory || []));
  }

  filteredSortedInventory(): any[] {
    const query = this.searchTerm.toLowerCase();
    const mode = this.filterMode();
    const filtered = this.inventory().filter((item) => {
      const matchesSearch = !query || `${item.crop} ${item.warehouse} ${item.quality}`.toLowerCase().includes(query);
      const matchesMode = mode === 'all' || (mode === 'low' && Number(item.quantityTons || 0) < 5) || (mode === 'quality-a' && String(item.quality).toUpperCase().startsWith('A'));
      return matchesSearch && matchesMode;
    });

    return [...filtered].sort((a, b) => {
      if (this.sortKey === 'quantity') return Number(b.quantityTons || 0) - Number(a.quantityTons || 0);
      if (this.sortKey === 'warehouse') return String(a.warehouse).localeCompare(String(b.warehouse));
      return String(a.crop).localeCompare(String(b.crop));
    });
  }

  totalTons(): number {
    return this.filteredSortedInventory().reduce((sum, item) => sum + Number(item.quantityTons || 0), 0);
  }

  lowStockCount(): number {
    return this.filteredSortedInventory().filter((item) => Number(item.quantityTons || 0) < 5).length;
  }

  warehouseCount(): number {
    return new Set(this.filteredSortedInventory().map((item) => item.warehouse)).size;
  }

  averageWarehouseLoad(): number {
    return this.warehouseCount() ? this.totalTons() / this.warehouseCount() : 0;
  }

  atRiskTons(): number {
    return this.filteredSortedInventory().filter((item) => Number(item.quantityTons || 0) < 5).reduce((sum, item) => sum + Number(item.quantityTons || 0), 0);
  }

  itemInvalid(): boolean {
    return !this.itemForm.crop.trim() || !this.itemForm.warehouse.trim() || !this.itemForm.quality.trim() || Number(this.itemForm.quantityTons) < 0;
  }

  helperMessage(): string {
    return this.itemInvalid() ? this.i18n.t('inventory.fillRequired') : '';
  }

  startEdit(item: any): void {
    this.editingItemId.set(item.id);
    this.itemForm = {
      crop: item.crop,
      quantityTons: Number(item.quantityTons || 0),
      warehouse: item.warehouse,
      quality: item.quality
    };
    this.success.set('');
    this.error.set('');
  }

  resetForm(): void {
    this.itemForm = this.createEmptyForm();
    this.editingItemId.set(null);
    this.success.set('');
    this.error.set('');
  }

  exportCsv(): void {
    const rows = this.filteredSortedInventory().map((item) => [item.crop, item.warehouse, item.quantityTons, item.quality, item.updatedAt]);
    this.downloadCsv(['Crop', 'Warehouse', 'Quantity Tons', 'Quality', 'Updated At'], rows, 'agrovision-inventory.csv');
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

  submitItem(): void {
    this.success.set('');
    this.error.set('');
    if (this.itemInvalid()) {
      this.error.set(this.i18n.t('inventory.fillRequired'));
      return;
    }

    this.saving.set(true);
    const request = this.editingItemId()
      ? this.dashboard.updateInventory(this.editingItemId()!, this.itemForm)
      : this.dashboard.createInventory(this.itemForm);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        const message = this.editingItemId() ? this.i18n.t('inventory.itemUpdated') : this.i18n.t('inventory.itemSaved');
        this.resetForm();
        this.success.set(message);
        this.loadInventory();
      },
      error: (error) => {
        this.saving.set(false);
        this.error.set(error.error?.message || this.i18n.t('inventory.fillRequired'));
      }
    });
  }

  adjust(item: any, delta: number): void {
    const nextQuantity = Math.max(0, Number(item.quantityTons) + delta);
    this.dashboard.updateInventory(item.id, { quantityTons: nextQuantity }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.success.set(this.i18n.t('inventory.itemUpdated'));
      this.loadInventory();
    });
  }

  remove(itemId: string): void {
    this.dashboard.deleteInventory(itemId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.editingItemId() === itemId) {
        this.resetForm();
      }
      this.success.set(this.i18n.t('inventory.itemRemoved'));
      this.loadInventory();
    });
  }
}
