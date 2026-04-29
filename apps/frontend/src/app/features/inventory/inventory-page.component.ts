import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-inventory-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">Inventory and Warehouse</h2>
        <p class="muted">Track stock levels, add new warehouse entries, and adjust quantities in real time.</p>
      </div>

      <div class="card" style="padding: 1.2rem;">
        <div class="toolbar">
          <input class="field" [(ngModel)]="searchTerm" placeholder="Search crop or warehouse" />
          <button class="btn btn-primary" (click)="submitItem()">Add stock</button>
        </div>
        <div class="panel-grid" style="margin-top: 1rem;">
          <input class="field" [(ngModel)]="newItem.crop" placeholder="Crop" />
          <input class="field" [(ngModel)]="newItem.quantityTons" type="number" placeholder="Quantity (tons)" />
          <input class="field" [(ngModel)]="newItem.warehouse" placeholder="Warehouse" />
          <input class="field" [(ngModel)]="newItem.quality" placeholder="Quality" />
        </div>
      </div>

      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">Current stock</h3>
        <table class="table" *ngIf="filteredInventory().length; else noItems">
          <thead>
            <tr><th>Crop</th><th>Warehouse</th><th>Quantity</th><th>Quality</th><th>Actions</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of filteredInventory()">
              <td>{{ item.crop }}</td>
              <td>{{ item.warehouse }}</td>
              <td>{{ item.quantityTons }} tons</td>
              <td>{{ item.quality }}</td>
              <td>
                <div class="toolbar">
                  <button class="btn btn-secondary" (click)="adjust(item, 1)">+1</button>
                  <button class="btn btn-secondary" (click)="adjust(item, -1)">-1</button>
                  <button class="btn btn-ghost" (click)="remove(item.id)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <ng-template #noItems><div class="muted">No inventory items found.</div></ng-template>
      </section>
    </section>
  `
})
export class InventoryPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly inventory = signal<any[]>([]);
  searchTerm = '';
  newItem = { crop: '', quantityTons: 1, warehouse: '', quality: 'A' };

  constructor() {
    this.loadInventory();
  }

  loadInventory(): void {
    this.dashboard.getInventory().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((response) => this.inventory.set(response.inventory || []));
  }

  filteredInventory(): any[] {
    if (!this.searchTerm) return this.inventory();
    const query = this.searchTerm.toLowerCase();
    return this.inventory().filter((item) => item.crop.toLowerCase().includes(query) || item.warehouse.toLowerCase().includes(query));
  }

  submitItem(): void {
    this.dashboard.createInventory(this.newItem).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.newItem = { crop: '', quantityTons: 1, warehouse: '', quality: 'A' };
      this.loadInventory();
    });
  }

  adjust(item: any, delta: number): void {
    const nextQuantity = Math.max(0, Number(item.quantityTons) + delta);
    this.dashboard.updateInventory(item.id, { quantityTons: nextQuantity }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadInventory());
  }

  remove(itemId: string): void {
    this.dashboard.deleteInventory(itemId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadInventory());
  }
}
