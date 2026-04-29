import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, firstValueFrom, tap } from 'rxjs';
import { API_BASE_URL } from '../http/api-endpoints';
import { StorageService } from './storage.service';
import { User } from '../../shared/models/app.models';

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  sessionId: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(this.storage.get<User>('agv_user'));
  readonly token = signal<string | null>(this.storage.get<string>('agv_access_token'));
  readonly refreshToken = signal<string | null>(this.storage.get<string>('agv_refresh_token'));

  constructor(
    private readonly http: HttpClient,
    private readonly storage: StorageService,
    private readonly router: Router
  ) {}

  login(payload: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE_URL}/auth/login`, payload).pipe(
      tap((response) => this.persistSession(response))
    );
  }

  register(payload: { name: string; email: string; password: string; role: string }): Observable<unknown> {
    return this.http.post(`${API_BASE_URL}/auth/register`, payload);
  }

  async restoreSession(): Promise<void> {
    if (this.token()) {
      return;
    }

    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      return;
    }

    try {
      const response = await firstValueFrom(
        this.http.post<AuthResponse>(`${API_BASE_URL}/auth/refresh`, { refreshToken })
      );
      this.persistSession(response);
    } catch (error) {
      this.clearSession();
    }
  }

  async refreshAccessToken(): Promise<string | null> {
    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      this.clearSession();
      return null;
    }

    try {
      const response = await firstValueFrom(
        this.http.post<AuthResponse>(`${API_BASE_URL}/auth/refresh`, { refreshToken })
      );
      this.persistSession(response);
      return response.accessToken;
    } catch (error) {
      this.clearSession();
      return null;
    }
  }

  logout(): void {
    const accessToken = this.token();
    if (accessToken) {
      this.http.post(`${API_BASE_URL}/auth/logout`, {}).subscribe({ error: () => undefined });
    }
    this.clearSession();
  }

  clearSession(): void {
    this.storage.remove('agv_access_token');
    this.storage.remove('agv_refresh_token');
    this.storage.remove('agv_user');
    this.token.set(null);
    this.refreshToken.set(null);
    this.user.set(null);
    void this.router.navigateByUrl('/auth');
  }

  isAuthenticated(): boolean {
    return !!this.token() || !!this.refreshToken();
  }

  private persistSession(response: AuthResponse): void {
    this.token.set(response.accessToken);
    this.refreshToken.set(response.refreshToken);
    this.user.set(response.user);
    this.storage.set('agv_access_token', response.accessToken);
    this.storage.set('agv_refresh_token', response.refreshToken);
    this.storage.set('agv_user', response.user);
  }
}
