import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LiveUpdatesService {
  readonly latestMessage = signal<string>('Monitoring live advisories...');
  private socket?: WebSocket;

  connect(): void {
    if (this.socket) {
      return;
    }

    this.socket = new WebSocket('ws://localhost:4000/ws');
    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.latestMessage.set(data.payload?.description || data.payload?.message || 'New live update');
    };
  }
}
