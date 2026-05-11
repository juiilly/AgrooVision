import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-supply-chain-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  styles: [
    `
      .flow-visual {
        position: relative;
        overflow: hidden;
        border-radius: 20px;
        padding: 1.1rem;
        margin-bottom: 1rem;
        background:
          radial-gradient(circle at top right, rgba(202, 138, 4, 0.28), transparent 34%),
          linear-gradient(145deg, rgba(24, 63, 53, 0.98), rgba(49, 111, 83, 0.94));
        color: white;
      }
      .flow-visual::after {
        content: '';
        position: absolute;
        inset: auto -40px -55px auto;
        width: 180px;
        height: 180px;
        border-radius: 999px;
        background: rgba(255,255,255,0.08);
      }
      .flow-track {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.8rem;
        position: relative;
        z-index: 1;
      }
      .flow-step {
        padding: 0.95rem;
        border-radius: 16px;
        background: rgba(255,255,255,0.1);
        border: 1px solid rgba(255,255,255,0.12);
        min-height: 92px;
      }
      .flow-step strong { display: block; margin-bottom: 0.3rem; }
      @media (max-width: 760px) { .flow-track { grid-template-columns: 1fr; } }
    `
  ],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">{{ 'supply.heroTitle' | t }}</h2>
        <p class="muted">{{ 'supply.heroText' | t }}</p>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.2rem;">
          <div class="toolbar" style="justify-content:space-between; align-items:flex-start; margin-bottom: 1rem;">
            <div>
              <h3 class="section-title">{{ editingShipmentId() ? ('supply.editTitle' | t) : ('supply.formTitle' | t) }}</h3>
              <p class="muted" style="margin: 0;">{{ editingShipmentId() ? ('supply.editHint' | t) : ('supply.formHint' | t) }}</p>
            </div>
            <span class="pill" [ngClass]="editingShipmentId() ? 'warning' : 'success'">{{ editingShipmentId() ? ('supply.editMode' | t) : ('supply.createMode' | t) }}</span>
          </div>

          <div class="panel-grid">
            <input class="field" [(ngModel)]="shipmentForm.crop" [placeholder]="('supply.crop' | t)" />
            <input class="field" [(ngModel)]="shipmentForm.from" [placeholder]="('supply.origin' | t)" />
            <input class="field" [(ngModel)]="shipmentForm.to" [placeholder]="('supply.destination' | t)" />
            <input class="field" [(ngModel)]="shipmentForm.vehicleId" [placeholder]="('supply.vehicleId' | t)" />
            <input class="field" [(ngModel)]="shipmentForm.farmerName" [placeholder]="('supply.farmerName' | t)" />
            <input class="field" [(ngModel)]="shipmentForm.eta" type="datetime-local" />
            <select class="field" [(ngModel)]="shipmentForm.status">
              <option value="Scheduled">{{ 'supply.scheduled' | t }}</option>
              <option value="In Transit">{{ 'supply.inTransit' | t }}</option>
              <option value="Delivered">{{ 'supply.delivered' | t }}</option>
              <option value="Delayed">{{ 'supply.delayed' | t }}</option>
            </select>
            <input class="field" [(ngModel)]="shipmentForm.weight" [placeholder]="('supply.weight' | t)" />
            <input class="field" [(ngModel)]="shipmentForm.distance" [placeholder]="('supply.distance' | t)" />
          </div>

          <div class="toolbar" style="margin-top: 1rem;">
            <button class="btn btn-primary" (click)="submitShipment()" [disabled]="saving() || shipmentInvalid()">{{ saving() ? ('common.saving' | t) : editingShipmentId() ? ('supply.saveChanges' | t) : ('supply.saveShipment' | t) }}</button>
            <button class="btn btn-ghost" (click)="resetForm()">{{ editingShipmentId() ? ('common.cancelEdit' | t) : ('common.clearForm' | t) }}</button>
          </div>

          <div class="muted" *ngIf="helperMessage()" style="margin-top: 0.75rem;">{{ helperMessage() }}</div>
          <div *ngIf="success()" style="margin-top: 0.75rem; color: var(--success);">{{ success() }}</div>
          <div *ngIf="error()" style="margin-top: 0.75rem; color: var(--danger);">{{ error() }}</div>
        </section>

        <section class="card" style="padding: 1.2rem; overflow:hidden;">
          <div class="toolbar" style="margin-bottom: 1rem;">
            <input class="field" [(ngModel)]="searchQuery" [placeholder]="('supply.searchPlaceholder' | t)" />
            <select class="field" style="max-width: 220px;" [(ngModel)]="sortKey">
              <option value="eta">{{ 'supply.sortByEta' | t }}</option>
              <option value="status">{{ 'supply.sortByStatus' | t }}</option>
              <option value="progress">{{ 'supply.sortByProgress' | t }}</option>
            </select>
            <button class="btn btn-secondary" (click)="exportCsv()">{{ 'common.exportCsv' | t }}</button>
          </div>
          <div class="toolbar" style="margin-bottom: 1rem;">
            <button class="btn" [ngClass]="statusFilter() === 'all' ? 'btn-primary' : 'btn-ghost'" (click)="statusFilter.set('all')">{{ 'common.all' | t }}</button>
            <button class="btn" [ngClass]="statusFilter() === 'Scheduled' ? 'btn-primary' : 'btn-ghost'" (click)="statusFilter.set('Scheduled')">{{ 'supply.scheduled' | t }}</button>
            <button class="btn" [ngClass]="statusFilter() === 'In Transit' ? 'btn-primary' : 'btn-ghost'" (click)="statusFilter.set('In Transit')">{{ 'supply.inTransit' | t }}</button>
            <button class="btn" [ngClass]="statusFilter() === 'Delivered' ? 'btn-primary' : 'btn-ghost'" (click)="statusFilter.set('Delivered')">{{ 'supply.delivered' | t }}</button>
            <button class="btn" [ngClass]="statusFilter() === 'Delayed' ? 'btn-primary' : 'btn-ghost'" (click)="statusFilter.set('Delayed')">{{ 'supply.delayed' | t }}</button>
          </div>
          <div class="flow-visual">
            <div class="flow-track">
              <div class="flow-step">
                <strong>{{ 'supply.origin' | t }}</strong>
                <div style="opacity:0.88;">Farm pickup scheduling and dispatch readiness.</div>
              </div>
              <div class="flow-step">
                <strong>{{ 'supply.inTransit' | t }}</strong>
                <div style="opacity:0.88;">Vehicle monitoring, ETA updates, and route progress.</div>
              </div>
              <div class="flow-step">
                <strong>{{ 'supply.destination' | t }}</strong>
                <div style="opacity:0.88;">Warehouse or mandi handoff with delivery confirmation.</div>
              </div>
            </div>
          </div>
          <h3 class="section-title">{{ 'supply.reportTitle' | t }}</h3>
          <div class="stats-grid">
            <div class="list-card"><strong>{{ filteredSortedShipments().length }}</strong><div class="muted">{{ 'supply.totalShipments' | t }}</div></div>
            <div class="list-card"><strong>{{ delayedCount() }}</strong><div class="muted">{{ 'supply.delayed' | t }}</div></div>
            <div class="list-card"><strong>{{ scheduledCount() }}</strong><div class="muted">{{ 'supply.scheduled' | t }}</div></div>
            <div class="list-card"><strong>{{ deliveredCount() }}</strong><div class="muted">{{ 'supply.delivered' | t }}</div></div>
            <div class="list-card"><strong>{{ onTimeRate() }}%</strong><div class="muted">{{ 'supply.onTimeRate' | t }}</div></div>
            <div class="list-card"><strong>{{ averageProgress() }}%</strong><div class="muted">{{ 'supply.avgProgress' | t }}</div></div>
          </div>
        </section>
      </div>

      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">{{ 'supply.activeShipments' | t }}</h3>
        <div class="grid" *ngIf="filteredSortedShipments().length; else noShipments">
          <div class="list-card" *ngFor="let shipment of filteredSortedShipments()">
            <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
              <div>
                <strong>{{ shipment.crop | titlecase }}</strong>
                <div class="muted">{{ shipment.from }} {{ 'supply.to' | t }} {{ shipment.to }}</div>
              </div>
              <span class="pill" [ngClass]="shipment.status === 'Delivered' ? 'success' : shipment.status === 'Delayed' ? 'danger' : 'warning'">{{ displayStatus(shipment.status) }}</span>
            </div>
            <div class="muted" style="margin-top:0.5rem;">{{ 'supply.eta' | t }} {{ shipment.eta | date:'medium' }} | {{ 'supply.vehicleShort' | t }} {{ shipment.vehicleId }}</div>
            <div class="muted">{{ 'supply.progress' | t }} {{ shipmentProgress(shipment) }}% | {{ 'supply.weight' | t }} {{ shipment.weight || '-' }} | {{ 'supply.distance' | t }} {{ shipment.distance || '-' }}</div>
            <div class="toolbar" style="margin-top: 0.75rem;">
              <button class="btn btn-secondary" (click)="startEdit(shipment)">{{ 'common.edit' | t }}</button>
              <button class="btn btn-secondary" (click)="setStatus(shipment, 'In Transit')">{{ 'supply.inTransit' | t }}</button>
              <button class="btn btn-secondary" (click)="setStatus(shipment, 'Delivered')">{{ 'supply.delivered' | t }}</button>
              <button class="btn btn-secondary" (click)="setStatus(shipment, 'Delayed')">{{ 'supply.delayed' | t }}</button>
              <button class="btn btn-ghost" (click)="removeShipment(shipment.id)">{{ 'common.delete' | t }}</button>
            </div>
          </div>
        </div>
        <ng-template #noShipments><div class="muted">{{ 'supply.noMatches' | t }}</div></ng-template>
      </section>
    </section>
  `
})
export class SupplyChainPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TranslationService);
  readonly shipments = signal<any[]>([]);
  readonly editingShipmentId = signal<string | null>(null);
  readonly statusFilter = signal<string>('all');
  readonly saving = signal(false);
  readonly success = signal('');
  readonly error = signal('');
  searchQuery = '';
  sortKey: 'eta' | 'status' | 'progress' = 'eta';
  shipmentForm = this.createEmptyForm();

  constructor() {
    this.loadShipments();
  }

  createEmptyForm() {
    return { crop: '', from: '', to: '', vehicleId: '', farmerName: '', eta: '', status: 'Scheduled', weight: '5 tons', distance: '120 km' };
  }

  displayStatus(status?: string): string {
    if (!status) return '';
    const key = status.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return this.i18n.t(`status.${key}`);
  }

  loadShipments(): void {
    this.dashboard.getShipments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.shipments.set(response.shipments || []));
  }

  filteredSortedShipments(): any[] {
    const query = this.searchQuery.toLowerCase();
    const status = this.statusFilter();
    const filtered = this.shipments().filter((item) => {
      const matchesSearch = !query || `${item.crop} ${item.from} ${item.to} ${item.vehicleId} ${item.status}`.toLowerCase().includes(query);
      const matchesStatus = status === 'all' || item.status === status;
      return matchesSearch && matchesStatus;
    });

    return [...filtered].sort((a, b) => {
      if (this.sortKey === 'status') return String(a.status).localeCompare(String(b.status));
      if (this.sortKey === 'progress') return this.shipmentProgress(b) - this.shipmentProgress(a);
      return new Date(a.eta).getTime() - new Date(b.eta).getTime();
    });
  }

  delayedCount(): number {
    return this.filteredSortedShipments().filter((item) => item.status === 'Delayed').length;
  }

  scheduledCount(): number {
    return this.filteredSortedShipments().filter((item) => item.status === 'Scheduled').length;
  }

  deliveredCount(): number {
    return this.filteredSortedShipments().filter((item) => item.status === 'Delivered').length;
  }

  onTimeRate(): number {
    const total = this.filteredSortedShipments().length;
    if (!total) return 0;
    const onTime = this.filteredSortedShipments().filter((item) => item.status !== 'Delayed').length;
    return Math.round((onTime / total) * 100);
  }

  averageProgress(): number {
    return this.filteredSortedShipments().length ? Math.round(this.filteredSortedShipments().reduce((sum, item) => sum + this.shipmentProgress(item), 0) / this.filteredSortedShipments().length) : 0;
  }

  shipmentInvalid(): boolean {
    return !this.shipmentForm.crop.trim() || !this.shipmentForm.from.trim() || !this.shipmentForm.to.trim() || !this.shipmentForm.vehicleId.trim() || !this.shipmentForm.eta;
  }

  helperMessage(): string {
    return this.shipmentInvalid() ? this.i18n.t('supply.fillRequired') : '';
  }

  startEdit(shipment: any): void {
    this.editingShipmentId.set(shipment.id);
    this.shipmentForm = {
      crop: shipment.crop,
      from: shipment.from,
      to: shipment.to,
      vehicleId: shipment.vehicleId,
      farmerName: shipment.farmerName || '',
      eta: this.toLocalDateTime(shipment.eta),
      status: shipment.status || 'Scheduled',
      weight: shipment.weight || '5 tons',
      distance: shipment.distance || '120 km'
    };
    this.success.set('');
    this.error.set('');
  }

  toLocalDateTime(value: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    const pad = (part: number) => String(part).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  resetForm(): void {
    this.shipmentForm = this.createEmptyForm();
    this.editingShipmentId.set(null);
    this.success.set('');
    this.error.set('');
  }

  shipmentProgress(shipment: any): number {
    if (shipment?.progress !== undefined && shipment?.progress !== null) {
      return Number(shipment.progress);
    }
    return shipment?.status === 'Delivered' ? 100 : shipment?.status === 'Delayed' ? 55 : shipment?.status === 'Scheduled' ? 18 : 72;
  }

  exportCsv(): void {
    const rows = this.filteredSortedShipments().map((shipment) => [shipment.crop, shipment.from, shipment.to, shipment.status, shipment.eta, shipment.vehicleId, shipment.farmerName, shipment.weight, shipment.distance, this.shipmentProgress(shipment)]);
    this.downloadCsv(['Crop', 'Origin', 'Destination', 'Status', 'ETA', 'Vehicle', 'Farmer', 'Weight', 'Distance', 'Progress'], rows, 'agrovision-shipments.csv');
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

  submitShipment(): void {
    this.success.set('');
    this.error.set('');
    if (this.shipmentInvalid()) {
      this.error.set(this.i18n.t('supply.fillRequired'));
      return;
    }

    this.saving.set(true);
    const request = this.editingShipmentId()
      ? this.dashboard.updateShipment(this.editingShipmentId()!, this.shipmentForm)
      : this.dashboard.createShipment(this.shipmentForm);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        const message = this.editingShipmentId() ? this.i18n.t('supply.shipmentUpdated') : this.i18n.t('supply.shipmentSaved');
        this.resetForm();
        this.success.set(message);
        this.loadShipments();
      },
      error: (error) => {
        this.saving.set(false);
        this.error.set(error.error?.message || this.i18n.t('supply.fillRequired'));
      }
    });
  }

  setStatus(shipment: any, status: string): void {
    this.dashboard.updateShipment(shipment.id, { status }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.success.set(this.i18n.t('supply.shipmentUpdated'));
      this.loadShipments();
    });
  }

  removeShipment(shipmentId: string): void {
    this.dashboard.deleteShipment(shipmentId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.editingShipmentId() === shipmentId) {
        this.resetForm();
      }
      this.success.set(this.i18n.t('supply.shipmentRemoved'));
      this.loadShipments();
    });
  }
}
