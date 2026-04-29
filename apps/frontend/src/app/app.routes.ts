import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { AppLayoutComponent } from './core/layout/app-layout.component';

export const appRoutes: Routes = [
  {
    path: 'auth',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/auth-page.component').then((m) => m.AuthPageComponent)
  },
  {
    path: '',
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard-page.component').then((m) => m.DashboardPageComponent) },
      { path: 'weather', loadComponent: () => import('./features/weather/weather-page.component').then((m) => m.WeatherPageComponent) },
      { path: 'market', loadComponent: () => import('./features/market/market-page.component').then((m) => m.MarketPageComponent) },
      { path: 'supply-chain', loadComponent: () => import('./features/supply-chain/supply-chain-page.component').then((m) => m.SupplyChainPageComponent) },
      { path: 'farms', loadComponent: () => import('./features/farms/farms-page.component').then((m) => m.FarmsPageComponent) },
      { path: 'inventory', loadComponent: () => import('./features/inventory/inventory-page.component').then((m) => m.InventoryPageComponent) },
      { path: 'maps', loadComponent: () => import('./features/maps/maps-page.component').then((m) => m.MapsPageComponent) },
      { path: 'chatbot', loadComponent: () => import('./features/chatbot/chatbot-page.component').then((m) => m.ChatbotPageComponent) },
      { path: 'settings', loadComponent: () => import('./features/settings/settings-page.component').then((m) => m.SettingsPageComponent) }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
