import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'agv-auth-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  styles: [
    `
      .auth-shell { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; }
      .auth-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 1rem; width: min(1120px, 100%); }
      .panel { padding: 2rem; }
      .hero { background: linear-gradient(140deg, rgba(21, 56, 47, 0.96), rgba(45, 106, 79, 0.9)); color: white; }
      form { display: grid; gap: 0.9rem; }
      input, select { width: 100%; border-radius: 14px; border: 1px solid var(--border); padding: 0.95rem 1rem; background: white; }
      .toggle { background: none; border: 0; color: var(--primary); font-weight: 600; cursor: pointer; padding: 0; }
      @media (max-width: 920px) { .auth-grid { grid-template-columns: 1fr; } }
    `
  ],
  template: `
    <div class="auth-shell">
      <div class="auth-grid">
        <section class="card panel hero">
          <span class="pill" style="background: rgba(255,255,255,0.12); color: white;">Production-ready SaaS</span>
          <h1 style="font-family: 'Space Grotesk', sans-serif; font-size: 3rem; margin-bottom: 0.5rem;">AgroVision</h1>
          <p style="font-size: 1.1rem; line-height: 1.6;">
            Weather intelligence, market forecasting, smart maps, and supply chain visibility for modern agriculture teams.
          </p>
        </section>

        <section class="card panel">
          <h2 class="section-title">{{ mode() === 'login' ? 'Sign in' : 'Create account' }}</h2>

          <form [formGroup]="form" (ngSubmit)="submit()">
            <ng-container *ngIf="mode() === 'register'">
              <input type="text" formControlName="name" placeholder="Full name" required />
            </ng-container>
            <input type="email" formControlName="email" placeholder="Email address" required />
            <input type="password" formControlName="password" placeholder="Password (min 8 characters)" />
            <ng-container *ngIf="mode() === 'register'">
              <select formControlName="role">
                <option value="farmer">Farmer</option>
                <option value="admin">Admin</option>
                <option value="supplier">Supplier</option>
              </select>
            </ng-container>
            <button class="btn btn-primary" type="submit" [disabled]="loading()">
              {{ loading() ? 'Please wait...' : mode() === 'login' ? 'Login' : 'Register' }}
            </button>
          </form>

          <p class="muted" style="margin-top: 1rem;">
            {{ mode() === 'login' ? 'Need an account?' : 'Already registered?' }}
            <button class="toggle" type="button" (click)="toggleMode()" [disabled]="loading()">
              {{ mode() === 'login' ? 'Create one' : 'Sign in instead' }}
            </button>
          </p>

          <p *ngIf="error()" style="color: var(--danger); margin: 1rem 0 0;">{{ error() }}</p>
          <p *ngIf="success()" style="color: var(--success); margin: 1rem 0 0;">{{ success() }}</p>
        </section>
      </div>
    </div>
  `
})
export class AuthPageComponent {
  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['farmer']
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  toggleMode(): void {
    this.mode.set(this.mode() === 'login' ? 'register' : 'login');
    this.error.set('');
    this.success.set('');
    this.form.reset({ role: 'farmer' });
  }

  submit(): void {
    // Validate required fields for current mode
    if (this.mode() === 'login') {
      const email = this.form.get('email');
      const password = this.form.get('password');
      if (!email?.value || !email.valid || !password?.value || !password.valid) {
        this.error.set('Please enter valid email and password');
        return;
      }
    } else if (this.mode() === 'register') {
      if (!this.form.valid) {
        this.error.set('Please fill in all required fields correctly');
        return;
      }
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    if (this.mode() === 'login') {
      this.auth.login({ email: this.form.value.email!, password: this.form.value.password! }).subscribe({
        next: () => {
          this.loading.set(false);
          void this.router.navigateByUrl('/dashboard');
        },
        error: (error) => {
          this.loading.set(false);
          this.error.set(error.error?.message || 'Invalid email or password');
          console.error('Login error:', error);
        }
      });
      return;
    }

    this.auth
      .register({
        name: this.form.value.name!,
        email: this.form.value.email!,
        password: this.form.value.password!,
        role: this.form.value.role!
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.success.set('Account created! Logging you in...');
          // Save email and password before clearing form
          const email = this.form.value.email!;
          const password = this.form.value.password!;
          setTimeout(() => {
            void this.auth.login({
              email,
              password
            }).subscribe({
              next: () => void this.router.navigateByUrl('/dashboard'),
              error: () => {
                this.loading.set(false);
                this.mode.set('login');
                this.form.reset({ role: 'farmer' });
                this.success.set('Account created! Please login with your password.');
              }
            });
          }, 500);
        },
        error: (error) => {
          this.loading.set(false);
          this.error.set(error.error?.message || 'Unable to register. Email might already exist.');
          console.error('Register error:', error);
        }
      });
  }
}
