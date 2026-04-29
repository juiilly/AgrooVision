import bcrypt from 'bcryptjs';

const passwordHash = bcrypt.hashSync('password123', 10);

export const users = [
  {
    id: 'usr_admin',
    name: 'Aarav Sharma',
    email: 'admin@agrovision.app',
    passwordHash,
    role: 'admin'
  },
  {
    id: 'usr_farmer',
    name: 'Meera Patil',
    email: 'farmer@agrovision.app',
    passwordHash,
    role: 'farmer'
  },
  {
    id: 'usr_supplier',
    name: 'Rohan Logistics',
    email: 'supplier@agrovision.app',
    passwordHash,
    role: 'supplier'
  }
];

export const farms = [
  {
    id: 'farm_001',
    ownerId: 'usr_farmer',
    name: 'Sunrise Fields',
    cropType: 'Wheat',
    soilType: 'Loamy',
    landSize: 18,
    location: { lat: 19.9975, lng: 73.7898, region: 'Nashik, Maharashtra' },
    historicalPerformance: [
      { season: 'Kharif 2024', yieldTons: 45, profit: 220000 },
      { season: 'Rabi 2025', yieldTons: 51, profit: 268000 }
    ]
  },
  {
    id: 'farm_002',
    ownerId: 'usr_farmer',
    name: 'Green Valley Plot',
    cropType: 'Tomato',
    soilType: 'Clay Loam',
    landSize: 9,
    location: { lat: 20.0021, lng: 73.8121, region: 'Nashik, Maharashtra' },
    historicalPerformance: [
      { season: 'Summer 2024', yieldTons: 22, profit: 182000 },
      { season: 'Winter 2025', yieldTons: 19, profit: 161000 }
    ]
  }
];

export const shipments = [
  {
    id: 'shp_001',
    crop: 'Wheat',
    from: 'Sunrise Fields',
    to: 'Nashik Warehouse',
    status: 'In Transit',
    eta: '2026-04-12T15:00:00Z',
    coordinates: [19.9975, 73.7898],
    vehicleId: 'MH15AX9081'
  },
  {
    id: 'shp_002',
    crop: 'Tomato',
    from: 'Green Valley Plot',
    to: 'Mumbai Market',
    status: 'Delayed',
    eta: '2026-04-13T10:30:00Z',
    coordinates: [19.4125, 72.8213],
    vehicleId: 'MH04CK2139'
  }
];

export const inventory = [
  { id: 'inv_001', crop: 'Wheat', quantityTons: 12.5, warehouse: 'Nashik Warehouse', quality: 'A' },
  { id: 'inv_002', crop: 'Tomato', quantityTons: 4.8, warehouse: 'Mumbai Cold Storage', quality: 'B+' }
];

export const alerts = [
  {
    id: 'alt_001',
    type: 'weather',
    severity: 'high',
    title: 'Heat stress risk rising',
    description: 'Expected daytime temperatures above 35 C may impact wheat flowering.'
  },
  {
    id: 'alt_002',
    type: 'market',
    severity: 'medium',
    title: 'Tomato prices softening',
    description: 'Regional wholesale prices dropped 4.1 percent in the last 48 hours.'
  }
];
