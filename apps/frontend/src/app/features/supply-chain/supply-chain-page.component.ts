import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-supply-chain-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">Supply Chain Tracker</h2>
        <p class="muted">Create shipments, update statuses, and keep transport operations current.</p>
      </div>

      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchQuery" placeholder="Search shipment, origin, destination" />
          <button class="btn btn-primary" (click)="submitShipment()">Create shipment</button>
        </div>
        <div class="panel-grid" style="margin-top: 1rem;">
          <input class="field" [(ngModel)]="newShipment.crop" placeholder="Crop" />
          <input class="field" [(ngModel)]="newShipment.from" placeholder="Origin" />
          <input class="field" [(ngModel)]="newShipment.to" placeholder="Destination" />
          <input class="field" [(ngModel)]="newShipment.vehicleId" placeholder="Vehicle ID" />
          <input class="field" [(ngModel)]="newShipment.farmerName" placeholder="Farmer name" />
          <input class="field" [(ngModel)]="newShipment.eta" type="datetime-local" />
        </div>
      </div>

      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">Active shipments</h3>
        <div class="grid" *ngIf="filteredShipments().length; else noShipments">
          <div class="list-card" *ngFor="let shipment of filteredShipments()">
            <div style="display:flex; justify-content:space-between; gap:1rem; align-items:start;">
              <div>
                <strong>{{ shipment.crop | titlecase }}</strong>
                <div class="muted">{{ shipment.from }} to {{ shipment.to }}</div>
              </div>
              <span class="pill" [ngClass]="shipment.status === 'Delivered' ? 'success' : shipment.status === 'Delayed' ? 'danger' : 'warning'">{{ shipment.status }}</span>
            </div>
            <div class="muted" style="margin-top:0.5rem;">ETA {{ shipment.eta | date:'medium' }} | Vehicle {{ shipment.vehicleId }}</div>
            <div class="muted">Progress {{ shipment.progress }}%</div>
            <div class="toolbar" style="margin-top: 0.75rem;">
              <button class="btn btn-secondary" (click)="setStatus(shipment, 'In Transit')">In transit</button>
              <button class="btn btn-secondary" (click)="setStatus(shipment, 'Delivered')">Delivered</button>
              <button class="btn btn-secondary" (click)="setStatus(shipment, 'Delayed')">Delayed</button>
              <button class="btn btn-ghost" (click)="removeShipment(shipment.id)">Delete</button>
            </div>
          </div>
        </div>
        <ng-template #noShipments><div class="muted">No shipments found.</div></ng-template>
      </section>
    </section>
  `
})
export class SupplyChainPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly shipments = signal<any[]>([]);
  searchQuery = '';
  newShipment = { crop: '', from: '', to: '', vehicleId: '', farmerName: '', eta: '' };

  constructor() {
    this.loadShipments();
  }

  loadShipments(): void {
    this.dashboard.getShipments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.shipments.set(response.shipments || []));
  }

  filteredShipments(): any[] {
    if (!this.searchQuery) return this.shipments();
    const query = this.searchQuery.toLowerCase();
    return this.shipments().filter((item) => `${item.crop} ${item.from} ${item.to} ${item.vehicleId}`.toLowerCase().includes(query));
  }

  submitShipment(): void {
    this.dashboard.createShipment(this.newShipment).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.newShipment = { crop: '', from: '', to: '', vehicleId: '', farmerName: '', eta: '' };
      this.loadShipments();
    });
  }

  setStatus(shipment: any, status: string): void {
    this.dashboard.updateShipment(shipment.id, { status }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadShipments());
  }

  removeShipment(shipmentId: string): void {
    this.dashboard.deleteShipment(shipmentId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadShipments());
  }
}
