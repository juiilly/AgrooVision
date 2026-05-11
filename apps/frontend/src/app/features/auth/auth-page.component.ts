import { CommonModule } from '@angular/common';
import { Component, signal, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AppLanguage, TranslationService } from '../../core/services/translation.service';
import { TranslatePipe } from '../../shared/pipes/t.pipe';

@Component({
  selector: 'agv-auth-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslatePipe],
  styles: [
    `
      .auth-shell { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; }
      .auth-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(390px, 0.95fr); gap: 1rem; width: min(1120px, 100%); align-items: stretch; }
      .panel { padding: 2rem; }
      .hero {
        background: linear-gradient(145deg, rgba(21, 56, 47, 0.98), rgba(45, 106, 79, 0.92));
        color: white;
        position: relative;
        overflow: hidden;
        min-height: 580px;
        display: flex;
        align-items: center;
      }
      .hero::before {
        content: '';
        position: absolute;
        inset: auto -80px -100px auto;
        width: 320px;
        height: 320px;
        border-radius: 999px;
        background: radial-gradient(circle, rgba(202, 138, 4, 0.28), transparent 70%);
        z-index: 0;
      }
      .hero::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, rgba(12, 32, 27, 0.9) 0%, rgba(12, 32, 27, 0.72) 52%, rgba(12, 32, 27, 0.5) 100%);
        z-index: 0;
      }
      .hero-image {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center center;
        opacity: 0.42;
        transform: scale(1.04);
      }
      .hero-content { position: relative; z-index: 1; max-width: 35rem; padding-right: 1rem; }
      .hero-card-copy {
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.16);
        border-radius: 24px;
        padding: 1.35rem;
        backdrop-filter: blur(10px);
      }
      .language-chip { display: inline-flex; align-items: center; gap: 0.6rem; padding: 0.45rem 0.8rem; border-radius: 999px; background: rgba(255,255,255,0.14); margin-bottom: 1rem; }
      .language-chip select { background: transparent; border: 0; color: white; font-weight: 600; outline: none; }
      .language-chip option { color: #1d2d25; }
      .form-panel { display: flex; flex-direction: column; justify-content: center; }
      form { display: grid; gap: 0.9rem; }
      input, select { width: 100%; border-radius: 14px; border: 1px solid var(--border); padding: 0.95rem 1rem; background: white; }
      .toggle { background: none; border: 0; color: var(--primary); font-weight: 600; cursor: pointer; padding: 0; }
      @media (max-width: 920px) {
        .auth-grid { grid-template-columns: 1fr; }
        .hero { min-height: 380px; }
        .hero-content { max-width: 100%; padding-right: 0; }
      }
    `
  ],
  template: `
    <div class="auth-shell">
      <div class="auth-grid">
        <section class="card panel hero">
          <img class="hero-image" src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80" alt="Agricultural field landscape" />
          <div class="hero-content">
            <label class="language-chip">
              <span>{{ 'layout.language' | t }}</span>
              <select [value]="i18n.language()" (change)="setLanguage($any($event.target).value)">
                <option value="en">English</option>
                <option value="hi">?????</option>
                <option value="mr">?????</option>
              </select>
            </label>
            <div class="hero-card-copy">
              <span class="pill" style="background: rgba(255,255,255,0.12); color: white;">{{ 'auth.badge' | t }}</span>
              <h1 style="font-family: 'Space Grotesk', sans-serif; font-size: 3rem; margin: 0.8rem 0 0.5rem; line-height: 1;">AgroVision</h1>
              <p style="font-size: 1.08rem; line-height: 1.65; margin: 0; color: rgba(255,255,255,0.94);">{{ 'auth.heroText' | t }}</p>
            </div>
          </div>
        </section>

        <section class="card panel form-panel">
          <h2 class="section-title">{{ mode() === 'login' ? ('auth.signIn' | t) : ('auth.createAccount' | t) }}</h2>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <ng-container *ngIf="mode() === 'register'">
              <input type="text" formControlName="name" [placeholder]="('auth.fullName' | t)" required />
            </ng-container>
            <input type="email" formControlName="email" [placeholder]="('auth.email' | t)" required />
            <input type="password" formControlName="password" [placeholder]="('auth.password' | t)" />
            <ng-container *ngIf="mode() === 'register'">
              <select formControlName="role">
                <option value="farmer">{{ 'roles.farmer' | t }}</option>
                <option value="admin">{{ 'roles.admin' | t }}</option>
                <option value="supplier">{{ 'roles.supplier' | t }}</option>
              </select>
            </ng-container>
            <button class="btn btn-primary" type="submit" [disabled]="loading()">{{ loading() ? ('common.pleaseWait' | t) : mode() === 'login' ? ('auth.login' | t) : ('auth.register' | t) }}</button>
          </form>
          <p class="muted" style="margin-top: 1rem;">{{ mode() === 'login' ? ('auth.needAccount' | t) : ('auth.alreadyRegistered' | t) }} <button class="toggle" type="button" (click)="toggleMode()" [disabled]="loading()">{{ mode() === 'login' ? ('auth.createOne' | t) : ('auth.signInInstead' | t) }}</button></p>
          <p *ngIf="error()" style="color: var(--danger); margin: 1rem 0 0;">{{ error() }}</p>
          <p *ngIf="success()" style="color: var(--success); margin: 1rem 0 0;">{{ success() }}</p>
        </section>
      </div>
    </div>
  `
})
export class AuthPageComponent {
  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false); readonly error = signal(''); readonly success = signal(''); readonly i18n = inject(TranslationService);
  readonly form = this.fb.nonNullable.group({ name: ['', [Validators.minLength(2)]], email: ['', [Validators.required, Validators.email]], password: ['', [Validators.required, Validators.minLength(8)]], role: ['farmer'] });
  constructor(private readonly fb: FormBuilder, private readonly auth: AuthService, private readonly router: Router) {}
  setLanguage(language: string): void { if (language === 'en' || language === 'hi' || language === 'mr') { void this.i18n.use(language as AppLanguage); } }
  toggleMode(): void { this.mode.set(this.mode() === 'login' ? 'register' : 'login'); this.error.set(''); this.success.set(''); this.form.reset({ role: 'farmer' }); }
  submit(): void {
    if (this.mode() === 'login') { const email = this.form.get('email'); const password = this.form.get('password'); if (!email?.value || !email.valid || !password?.value || !password.valid) { this.error.set(this.i18n.t('errors.validEmailPassword')); return; } }
    else if (this.mode() === 'register') { if (!this.form.valid) { this.error.set(this.i18n.t('errors.fillRequiredFields')); return; } }
    this.loading.set(true); this.error.set(''); this.success.set('');
    if (this.mode() === 'login') { this.auth.login({ email: this.form.value.email!, password: this.form.value.password! }).subscribe({ next: () => { this.loading.set(false); void this.router.navigateByUrl('/dashboard'); }, error: (error) => { this.loading.set(false); this.error.set(error.error?.message || this.i18n.t('errors.invalidEmailPassword')); } }); return; }
    this.auth.register({ name: this.form.value.name!, email: this.form.value.email!, password: this.form.value.password!, role: this.form.value.role! }).subscribe({ next: () => { this.loading.set(false); this.success.set(this.i18n.t('auth.accountCreatedLoggingIn')); const email = this.form.value.email!; const password = this.form.value.password!; setTimeout(() => { void this.auth.login({ email, password }).subscribe({ next: () => void this.router.navigateByUrl('/dashboard'), error: () => { this.loading.set(false); this.mode.set('login'); this.form.reset({ role: 'farmer' }); this.success.set(this.i18n.t('auth.accountCreatedPleaseLogin')); } }); }, 500); }, error: (error) => { this.loading.set(false); this.error.set(error.error?.message || this.i18n.t('errors.registerFailed')); } });
  }
}
