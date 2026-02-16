import { Component, ChangeDetectionStrategy, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  authService = inject(AuthService);
  router = inject(Router);
  fb = inject(FormBuilder);
  
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  
  // Use a signal to track the selected role for UI updates
  selectedRole = signal<'principal' | 'faculty'>('faculty');

  registerForm = this.fb.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['faculty' as 'principal' | 'faculty', Validators.required],
    adminCode: ['']
  });

  constructor() {
      // Update signal when form changes
      this.registerForm.get('role')?.valueChanges.subscribe(val => {
          this.selectedRole.set(val as 'principal' | 'faculty');
      });
  }

  onSubmit() {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const { name, email, password, role, adminCode } = this.registerForm.value;

    if (role === 'faculty') {
        if (!adminCode) {
            this.errorMessage.set('Admin Code is required for Faculty registration.');
            return;
        }
        if (!this.authService.validateAdminCode(adminCode)) {
            this.errorMessage.set('Invalid Admin Code. Please check with your Principal.');
            return;
        }
    }

    if (this.registerForm.valid) {
      // Now passing the password to the service
      const success = this.authService.register(name!, email!, password!, role!, adminCode || undefined);
      if(success) {
          this.successMessage.set('Registration successful! Redirecting...');
          setTimeout(() => this.router.navigate(['/dashboard']), 2000);
      } else {
          this.errorMessage.set('Registration failed. An account with this email may already exist.');
      }
    } else {
        this.errorMessage.set('Please fill in all required fields.');
    }
  }
}
