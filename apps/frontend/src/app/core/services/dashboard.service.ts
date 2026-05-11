import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../http/api-endpoints';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private readonly http: HttpClient) {}

  getDashboard(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/dashboard`);
  }

  getWeather(lat = 20, lng = 73.8): Observable<any> {
    return this.http.get(`${API_BASE_URL}/weather?lat=${lat}&lng=${lng}`);
  }

  searchWeather(query: string): Observable<any> {
    return this.http.get(`${API_BASE_URL}/weather?q=${encodeURIComponent(query)}`);
  }

  getMarket(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/market`);
  }

  getFarms(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/farms`);
  }

  createFarm(payload: any): Observable<any> {
    return this.http.post(`${API_BASE_URL}/farms`, payload);
  }

  updateFarm(farmId: string, payload: any): Observable<any> {
    return this.http.patch(`${API_BASE_URL}/farms/${farmId}`, payload);
  }

  deleteFarm(farmId: string): Observable<any> {
    return this.http.delete(`${API_BASE_URL}/farms/${farmId}`);
  }

  getFarmAnalytics(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/farms/analytics`);
  }

  getSoilHealth(farmId: string): Observable<any> {
    return this.http.get(`${API_BASE_URL}/farms/${farmId}/soil-health`);
  }

  getMapData(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/farms/map/live`);
  }

  getInventory(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/inventory`);
  }

  createInventory(payload: any): Observable<any> {
    return this.http.post(`${API_BASE_URL}/inventory`, payload);
  }

  updateInventory(itemId: string, payload: any): Observable<any> {
    return this.http.patch(`${API_BASE_URL}/inventory/${itemId}`, payload);
  }

  deleteInventory(itemId: string): Observable<any> {
    return this.http.delete(`${API_BASE_URL}/inventory/${itemId}`);
  }

  getShipments(): Observable<any> {
    return this.http.get(`${API_BASE_URL}/supply-chain/shipments`);
  }

  createShipment(payload: any): Observable<any> {
    return this.http.post(`${API_BASE_URL}/supply-chain/shipments`, payload);
  }

  updateShipment(shipmentId: string, payload: any): Observable<any> {
    return this.http.patch(`${API_BASE_URL}/supply-chain/shipments/${shipmentId}`, payload);
  }

  deleteShipment(shipmentId: string): Observable<any> {
    return this.http.delete(`${API_BASE_URL}/supply-chain/shipments/${shipmentId}`);
  }

  askChatbot(question: string): Observable<{ answer: string }> {
    return this.http.post<{ answer: string }>(`${API_BASE_URL}/chatbot`, { question });
  }
}
