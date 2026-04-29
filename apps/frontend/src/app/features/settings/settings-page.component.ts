import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'agv-settings-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-shell">
      <section class="card" style="padding: 1.4rem;">
        <h3 class="section-title">Account and platform settings</h3>
        <div class="grid">
          <div class="card" style="padding: 1rem;">
            <div class="muted">Role-based access</div>
            <h4 style="margin: 0.35rem 0;">{{ auth.user()?.role | titlecase }}</h4>
          </div>
          <div class="card" style="padding: 1rem;">
            <div class="muted">Session security</div>
            <h4 style="margin: 0.35rem 0;">JWT-backed authentication active</h4>
          </div>
          <div class="card" style="padding: 1rem;">
            <div class="muted">Localization</div>
            <h4 style="margin: 0.35rem 0;">English, Hindi, Marathi ready</h4>
          </div>
        </div>
      </section>
    </section>
  `
})
export class SettingsPageComponent {
  readonly auth = inject(AuthService);
}
