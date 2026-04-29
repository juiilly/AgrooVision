import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'agv-chatbot-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-shell">
      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">AI Agricultural Assistant</h3>
        <p class="muted">Ask about crops, irrigation, fertilizer, weather, and market prices. Powered by Gemini API.</p>
        <div class="card" style="padding: 1rem; margin: 1rem 0; min-height: 140px; background: rgba(0,0,0,0.02); border-radius: 14px;">
          <div *ngFor="let msg of messages()" [ngClass]="msg.role" style="margin-bottom: 0.5rem;">
            <div [style.textAlign]="msg.role === 'user' ? 'right' : 'left'">
              <span style="display: inline-block; padding: 0.5rem 1rem; border-radius: 8px;" [style.background]="msg.role === 'user' ? 'var(--primary)' : '#ddd'" [style.color]="msg.role === 'user' ? 'white' : '#333'">
                {{ msg.text }}
              </span>
            </div>
          </div>
          <div *ngIf="loading()" style="color: var(--muted); font-style: italic;">Analyzing...</div>
        </div>
        <div class="grid" style="grid-template-columns: 1fr auto;">
          <input
            style="border-radius: 14px; border: 1px solid var(--border); padding: 0.95rem 1rem;"
            [(ngModel)]="draft"
            placeholder="Ask about crop timing, irrigation, or fertilizer"
          />
          <button class="btn btn-primary" (click)="ask()">Ask</button>
        </div>
      </section>
    </section>
  `
})
export class ChatbotPageComponent {
  private readonly dashboard = inject(DashboardService);
  readonly messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! I\'m your AI agricultural assistant. Ask me anything about crops, irrigation, fertilizer, weather impacts, market trends, or farming best practices.',
      timestamp: new Date()
    }
  ]);
  readonly loading = signal(false);
  draft = '';

  ask(): void {
    if (!this.draft.trim()) return;

    const userMessage: ChatMessage = {
      role: 'user',
      text: this.draft,
      timestamp: new Date()
    };

    this.messages.update((msgs) => [...msgs, userMessage]);
    const question = this.draft;
    this.draft = '';
    this.loading.set(true);

    this.dashboard.askChatbot(question).subscribe({
      next: (response) => {
        this.loading.set(false);
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          text: response.answer,
          timestamp: new Date()
        };
        this.messages.update((msgs) => [...msgs, assistantMessage]);
      },
      error: (error) => {
        this.loading.set(false);
        const errorMessage: ChatMessage = {
          role: 'assistant',
          text: 'Sorry, I encountered an error. Please check that your Gemini API key is set in .env.',
          timestamp: new Date()
        };
        this.messages.update((msgs) => [...msgs, errorMessage]);
      }
    });
  }

  quickAsk(question: string): void {
    this.draft = question;
    this.ask();
  }
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}
