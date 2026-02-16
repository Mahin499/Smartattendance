import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './forgot-password.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPasswordComponent {
  authService = inject(AuthService);
  router = inject(Router);
  fb = inject(FormBuilder);

  successMessage = signal<string | null>(null);

  forgotPasswordForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  onSubmit() {
    this.successMessage.set(null);
    if (this.forgotPasswordForm.valid) {
      const { email } = this.forgotPasswordForm.value;
      if (this.authService.sendPasswordRecovery(email!)) {
        this.successMessage.set(`A recovery link has been sent to ${email}. Please check your inbox.`);
      }
    }
  }
}
