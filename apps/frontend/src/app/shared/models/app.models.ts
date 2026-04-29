export interface User {
  id: string;
  name: string;
  email: string;
  role: 'farmer' | 'admin' | 'supplier';
}

export interface WeatherSummary {
  temperature: number;
  humidity: number;
  rainfall: number;
  windSpeed: number;
  condition: string;
  cropHealth: 'Healthy' | 'Risk' | 'Critical';
  alerts: Array<{ type: string; level: string; message: string }>;
}
