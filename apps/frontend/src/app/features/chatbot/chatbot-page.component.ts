import { CommonModule } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../core/services/dashboard.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'agv-chatbot-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <section class="page-shell">
      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">{{ 'chatbot.title' | t }}</h3>
        <p class="muted">{{ 'chatbot.subtitle' | t }}</p>
        <div class="toolbar" style="margin: 1rem 0; flex-wrap:wrap;"><button class="btn btn-secondary" *ngFor="let prompt of quickPrompts()" (click)="quickAsk(prompt)">{{ prompt }}</button></div>
        <div class="panel-grid" style="align-items:start;"><div class="card" style="padding: 1rem; min-height: 220px; background: rgba(0,0,0,0.02); border-radius: 14px;"><div *ngFor="let msg of messages()" [ngClass]="msg.role" style="margin-bottom: 0.5rem;"><div [style.textAlign]="msg.role === 'user' ? 'right' : 'left'"><span style="display: inline-block; padding: 0.5rem 1rem; border-radius: 8px;" [style.background]="msg.role === 'user' ? 'var(--primary)' : '#ddd'" [style.color]="msg.role === 'user' ? 'white' : '#333'">{{ msg.text }}</span></div></div><div *ngIf="loading()" style="color: var(--muted); font-style: italic;">{{ 'chatbot.analyzing' | t }}</div></div><div class="list-card"><img src="https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?auto=format&fit=crop&w=900&q=80" alt="Farmer using technology" style="width:100%; height:160px; object-fit:cover; border-radius:14px; margin-bottom:1rem;" /><strong>{{ 'chatbot.tipTitle' | t }}</strong><div class="muted" style="margin-top:0.5rem;">{{ 'chatbot.tipText' | t }}</div></div></div>
        <div class="grid" style="grid-template-columns: 1fr auto; margin-top:1rem;"><input style="border-radius: 14px; border: 1px solid var(--border); padding: 0.95rem 1rem;" [(ngModel)]="draft" [placeholder]="('chatbot.placeholder' | t)" /><button class="btn btn-primary" (click)="ask()">{{ 'chatbot.ask' | t }}</button></div>
      </section>
    </section>
  `
})
export class ChatbotPageComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly i18n = inject(TranslationService);
  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal(false);
  draft = '';
  constructor() { effect(() => { const intro = this.i18n.t('chatbot.intro'); const msgs = this.messages(); if (!msgs.length) { this.messages.set([{ role: 'assistant', text: intro, timestamp: new Date() }]); } else if (msgs.length === 1 && msgs[0].role === 'assistant') { if (msgs[0].text !== intro) { this.messages.set([{ ...msgs[0], text: intro }]); } } }); }
  quickPrompts(): string[] { return [this.i18n.t('chatbot.prompt1'), this.i18n.t('chatbot.prompt2'), this.i18n.t('chatbot.prompt3'), this.i18n.t('chatbot.prompt4')]; }
  ask(): void { if (!this.draft.trim()) return; const userMessage: ChatMessage = { role: 'user', text: this.draft, timestamp: new Date() }; this.messages.update((msgs) => [...msgs, userMessage]); const question = this.draft; this.draft = ''; this.loading.set(true); this.dashboard.askChatbot(question).subscribe({ next: (response) => { this.loading.set(false); const assistantMessage: ChatMessage = { role: 'assistant', text: response.answer, timestamp: new Date() }; this.messages.update((msgs) => [...msgs, assistantMessage]); }, error: () => { this.loading.set(false); const errorMessage: ChatMessage = { role: 'assistant', text: this.i18n.t('chatbot.error'), timestamp: new Date() }; this.messages.update((msgs) => [...msgs, errorMessage]); } }); }
  quickAsk(question: string): void { this.draft = question; this.ask(); }
}
interface ChatMessage { role: 'user' | 'assistant'; text: string; timestamp: Date; }
