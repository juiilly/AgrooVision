import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-maps-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [
    `
      .map-shell {
        padding: 1rem;
      }

      .map-toolbar {
        display: flex;
        gap: 0.8rem;
        flex-wrap: wrap;
        align-items: center;
      }

      .map-host {
        height: 620px;
        min-height: 620px;
        width: 100%;
        display: block;
        border-radius: 24px;
        overflow: hidden;
        border: 1px solid var(--border);
        background: linear-gradient(180deg, rgba(45, 106, 79, 0.08), rgba(202, 138, 4, 0.08));
      }

      :host ::ng-deep .leaflet-container {
        height: 100%;
        width: 100%;
        font: inherit;
        background: #dbe7d8;
      }

      .legend {
        display: flex;
        gap: 0.8rem;
        flex-wrap: wrap;
        margin-top: 0.9rem;
      }

      .legend-item {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 0.8rem;
        border: 1px solid var(--border);
        border-radius: 999px;
        background: rgba(255,255,255,0.75);
      }

      .legend-dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
      }

      .stat-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 0.8rem;
      }

      .stat-card {
        padding: 0.9rem 1rem;
        border-radius: 16px;
        border: 1px solid var(--border);
        background: rgba(255,255,255,0.75);
      }

      @media (max-width: 900px) {
        .map-host {
          height: 440px;
          min-height: 440px;
        }
      }
    `
  ],
  template: `
    <section class="page-shell">
      <div class="hero-card card">
        <h2 style="margin: 0 0 0.4rem; font-family: 'Space Grotesk', sans-serif;">Smart Map</h2>
        <p class="muted">Live farm weather, shipment movement, and operational markers in one view.</p>
      </div>

      <div class="card" style="padding: 1.2rem;">
        <div class="map-toolbar">
          <input class="field" [(ngModel)]="searchQuery" placeholder="Filter farms, regions, or shipment crops" />
          <select class="field" style="max-width: 220px;" [(ngModel)]="activeLayer" (change)="renderMap()">
            <option value="all">All markers</option>
            <option value="weather">Farm weather</option>
            <option value="crop">Crop health</option>
            <option value="shipment">Shipments</option>
          </select>
          <button class="btn btn-secondary" (click)="renderMap()">Refresh markers</button>
          <button class="btn btn-secondary" (click)="fitAllMarkers()">Fit all</button>
          <button class="btn btn-ghost" (click)="focusFarmsOnly()">Focus farms</button>
          <button class="btn btn-ghost" (click)="focusShipmentsOnly()">Focus shipments</button>
        </div>
        <div class="muted" *ngIf="error()" style="margin-top: 0.8rem; color: var(--danger);">{{ error() }}</div>
        <div class="legend">
          <span class="legend-item"><span class="legend-dot" style="background:#2563eb"></span> Farm weather marker</span>
          <span class="legend-item"><span class="legend-dot" style="background:#15803d"></span> Healthy farm</span>
          <span class="legend-item"><span class="legend-dot" style="background:#d97706"></span> Risk farm</span>
          <span class="legend-item"><span class="legend-dot" style="background:#b91c1c"></span> Critical farm</span>
          <span class="legend-item"><span class="legend-dot" style="background:#7c3aed"></span> Shipment marker</span>
          <span class="legend-item"><span class="legend-dot" style="background:#ca8a04"></span> Destination marker</span>
        </div>
      </div>

      <div class="card map-shell">
        <div #mapHost class="map-host"></div>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Map analytics</h3>
          <div class="stat-grid">
            <div class="stat-card">
              <div class="muted">Visible farms</div>
              <strong>{{ filteredFarms().length }}</strong>
            </div>
            <div class="stat-card">
              <div class="muted">Active shipments</div>
              <strong>{{ filteredShipments().length }}</strong>
            </div>
            <div class="stat-card">
              <div class="muted">Critical farms</div>
              <strong>{{ criticalFarmCount() }}</strong>
            </div>
            <div class="stat-card">
              <div class="muted">Delayed shipments</div>
              <strong>{{ delayedShipmentCount() }}</strong>
            </div>
          </div>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Selected details</h3>
          <div *ngIf="selectedItem(); else noSelection" class="grid">
            <div class="list-card"><strong>{{ selectedItem().title }}</strong><div class="muted">{{ selectedItem().subtitle }}</div></div>
            <div class="list-card" *ngIf="selectedItem().meta1"><strong>{{ selectedItem().meta1.label }}</strong><div class="muted">{{ selectedItem().meta1.value }}</div></div>
            <div class="list-card" *ngIf="selectedItem().meta2"><strong>{{ selectedItem().meta2.label }}</strong><div class="muted">{{ selectedItem().meta2.value }}</div></div>
            <div class="list-card" *ngIf="selectedItem().meta3"><strong>{{ selectedItem().meta3.label }}</strong><div class="muted">{{ selectedItem().meta3.value }}</div></div>
          </div>
          <ng-template #noSelection><div class="muted">Click any marker to inspect it.</div></ng-template>
        </section>
      </div>

      <div class="panel-grid">
        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Farm markers</h3>
          <div class="grid">
            <button class="list-card" style="text-align:left; cursor:pointer;" *ngFor="let farm of filteredFarms()" (click)="focusFarm(farm)">
              <strong>{{ farm.name }}</strong>
              <div class="muted">{{ farm.location.region }}</div>
              <div>{{ farm.weather.temperature }} C, {{ farm.weather.condition }}</div>
            </button>
          </div>
        </section>

        <section class="card" style="padding: 1.4rem;">
          <h3 class="section-title">Shipment markers</h3>
          <div class="grid">
            <button class="list-card" style="text-align:left; cursor:pointer;" *ngFor="let shipment of filteredShipments()" (click)="focusShipment(shipment)">
              <strong>{{ shipment.crop }}</strong>
              <div class="muted">{{ shipment.from }} to {{ shipment.to }}</div>
              <div>Status {{ shipment.status }}</div>
            </button>
          </div>
        </section>
      </div>
    </section>
  `
})
export class MapsPageComponent implements AfterViewInit, OnDestroy {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  readonly farms = signal<any[]>([]);
  readonly shipments = signal<any[]>([]);
  readonly selectedItem = signal<any | null>(null);
  readonly error = signal('');
  searchQuery = '';
  activeLayer: 'all' | 'weather' | 'crop' | 'shipment' = 'all';
  @ViewChild('mapHost', { static: true }) mapHost?: ElementRef<HTMLDivElement>;

  private map: any;
  private markerLayer: any;
  private allMarkerBounds: any = L.latLngBounds([]);

  ngAfterViewInit(): void {
    this.initMap();
    this.loadData();
    window.addEventListener('resize', this.onResize);
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResize);
    this.map?.remove();
  }

  private readonly onResize = () => {
    this.invalidateMapSize();
  };

  private initMap(): void {
    if (!this.mapHost?.nativeElement || this.map) {
      return;
    }

    this.map = L.map(this.mapHost.nativeElement, {
      zoomControl: true,
      scrollWheelZoom: true,
      preferCanvas: true
    }).setView([20.0, 73.8], 7);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.map);

    this.markerLayer = L.layerGroup().addTo(this.map);

    setTimeout(() => this.invalidateMapSize(), 100);
  }

  private loadData(): void {
    this.error.set('');

    this.dashboard.getMapData().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.farms.set(response.farms || []);
        this.renderMap();
      },
      error: (error) => {
        this.error.set(error.error?.message || 'Unable to load farm map data.');
      }
    });

    this.dashboard.getShipments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.shipments.set(response.shipments || []);
        this.renderMap();
      },
      error: (error) => {
        this.error.set(error.error?.message || 'Unable to load shipment map data.');
      }
    });
  }

  filteredFarms(): any[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) return this.farms();
    return this.farms().filter((farm) =>
      farm.name.toLowerCase().includes(query) ||
      farm.location.region.toLowerCase().includes(query) ||
      farm.cropType.toLowerCase().includes(query)
    );
  }

  filteredShipments(): any[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) return this.shipments();
    return this.shipments().filter((shipment) =>
      shipment.crop.toLowerCase().includes(query) ||
      shipment.from.toLowerCase().includes(query) ||
      shipment.to.toLowerCase().includes(query) ||
      shipment.status.toLowerCase().includes(query)
    );
  }

  renderMap(): void {
    if (!this.map || !this.markerLayer) {
      return;
    }

    this.markerLayer.clearLayers();
    this.allMarkerBounds = L.latLngBounds([]);

    if (this.activeLayer !== 'shipment') {
      this.filteredFarms().forEach((farm) => {
        const healthColor = farm.weather.cropHealth === 'Healthy'
          ? '#15803d'
          : farm.weather.cropHealth === 'Risk'
            ? '#d97706'
            : '#b91c1c';
        const color = this.activeLayer === 'crop' ? healthColor : '#2563eb';

        const marker = L.circleMarker([farm.location.lat, farm.location.lng], {
          radius: 10,
          color,
          fillColor: color,
          fillOpacity: 0.85,
          weight: 2
        }).bindPopup(`
          <strong>${farm.name}</strong><br>
          ${farm.location.region}<br>
          ${farm.cropType} | ${farm.weather.temperature} C<br>
          Health: ${farm.weather.cropHealth}
        `);

        marker.on('click', () => {
          this.selectedItem.set({
            title: farm.name,
            subtitle: farm.location.region,
            meta1: { label: 'Weather', value: `${farm.weather.temperature} C, ${farm.weather.condition}` },
            meta2: { label: 'Crop health', value: farm.weather.cropHealth },
            meta3: { label: 'Irrigation', value: farm.weather.recommendations.irrigation }
          });
        });

        marker.addTo(this.markerLayer!);
        this.allMarkerBounds.extend(marker.getLatLng());
      });
    }

    if (this.activeLayer === 'all' || this.activeLayer === 'shipment') {
      this.filteredShipments().forEach((shipment) => {
        const shipmentMarker = L.circleMarker([shipment.coordinates?.[0] || 20.0, shipment.coordinates?.[1] || 73.8], {
          radius: 8,
          color: '#7c3aed',
          fillColor: '#7c3aed',
          fillOpacity: 0.85,
          weight: 2
        }).bindPopup(`
          <strong>${shipment.crop}</strong><br>
          ${shipment.from} to ${shipment.to}<br>
          Status: ${shipment.status}
        `);

        shipmentMarker.on('click', () => {
          this.selectedItem.set({
            title: `${shipment.crop} shipment`,
            subtitle: `${shipment.from} to ${shipment.to}`,
            meta1: { label: 'Status', value: shipment.status },
            meta2: { label: 'Vehicle', value: shipment.vehicleId },
            meta3: { label: 'ETA', value: shipment.eta }
          });
        });

        shipmentMarker.addTo(this.markerLayer!);
        this.allMarkerBounds.extend(shipmentMarker.getLatLng());

        const destinationMarker = L.circleMarker([shipment.coordinates?.[0] || 20.0, (shipment.coordinates?.[1] || 73.8) + 0.12], {
          radius: 7,
          color: '#ca8a04',
          fillColor: '#ca8a04',
          fillOpacity: 0.75,
          weight: 2,
          dashArray: '3,3'
        }).bindPopup(`<strong>${shipment.to}</strong><br>Destination market/warehouse`);

        destinationMarker.addTo(this.markerLayer!);
        this.allMarkerBounds.extend(destinationMarker.getLatLng());

        L.polyline(
          [
            [shipment.coordinates?.[0] || 20.0, shipment.coordinates?.[1] || 73.8],
            [shipment.coordinates?.[0] || 20.0, (shipment.coordinates?.[1] || 73.8) + 0.12]
          ],
          { color: '#7c3aed', weight: 3, opacity: 0.6, dashArray: '8,8' }
        ).addTo(this.markerLayer!);
      });
    }

    this.invalidateMapSize();
    this.fitAllMarkers();
  }

  fitAllMarkers(): void {
    if (!this.map) return;
    if (this.allMarkerBounds.isValid()) {
      this.map.fitBounds(this.allMarkerBounds, { padding: [32, 32] });
    } else {
      this.map.setView([20.0, 73.8], 7);
    }
    this.invalidateMapSize();
  }

  focusFarmsOnly(): void {
    this.activeLayer = 'weather';
    this.renderMap();
  }

  focusShipmentsOnly(): void {
    this.activeLayer = 'shipment';
    this.renderMap();
  }

  focusFarm(farm: any): void {
    this.selectedItem.set({
      title: farm.name,
      subtitle: farm.location.region,
      meta1: { label: 'Weather', value: `${farm.weather.temperature} C, ${farm.weather.condition}` },
      meta2: { label: 'Crop health', value: farm.weather.cropHealth },
      meta3: { label: 'Irrigation', value: farm.weather.recommendations.irrigation }
    });
    this.map?.setView([farm.location.lat, farm.location.lng], 11);
    this.invalidateMapSize();
  }

  focusShipment(shipment: any): void {
    this.selectedItem.set({
      title: `${shipment.crop} shipment`,
      subtitle: `${shipment.from} to ${shipment.to}`,
      meta1: { label: 'Status', value: shipment.status },
      meta2: { label: 'Vehicle', value: shipment.vehicleId },
      meta3: { label: 'ETA', value: shipment.eta }
    });
    this.map?.setView([shipment.coordinates?.[0] || 20.0, shipment.coordinates?.[1] || 73.8], 10);
    this.invalidateMapSize();
  }

  criticalFarmCount(): number {
    return this.filteredFarms().filter((farm) => farm.weather.cropHealth === 'Critical').length;
  }

  delayedShipmentCount(): number {
    return this.filteredShipments().filter((shipment) => shipment.status === 'Delayed').length;
  }

  private invalidateMapSize(): void {
    setTimeout(() => this.map?.invalidateSize(), 120);
  }
}
