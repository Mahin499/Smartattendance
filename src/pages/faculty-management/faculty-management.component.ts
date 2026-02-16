import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-faculty-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './faculty-management.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FacultyManagementComponent {
  authService = inject(AuthService);
  fb = inject(FormBuilder);

  showAddForm = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  managedFaculty = this.authService.managedFaculty;

  facultyForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    department: ['', Validators.required],
    subject: ['', Validators.required],
  });

  addFaculty() {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    if (this.facultyForm.valid) {
      const { name, email, department, subject } = this.facultyForm.value;
      const success = this.authService.createFacultyAccount(name!, email!, department!, subject!);
      if (success) {
        this.successMessage.set(`Faculty account for '${name}' created successfully.`);
        this.facultyForm.reset();
        this.showAddForm.set(false);
         setTimeout(() => this.successMessage.set(null), 4000);
      } else {
        this.errorMessage.set('An account with this email already exists.');
      }
    } else {
        this.errorMessage.set('Please fill out all fields.');
    }
  }

  deleteFaculty(id: string) {
    if (confirm('Are you sure you want to delete this faculty account?')) {
        const success = this.authService.deleteUser(id);
        if (success) {
            this.successMessage.set('Faculty account deleted successfully.');
            setTimeout(() => this.successMessage.set(null), 4000);
        } else {
            this.errorMessage.set('Failed to delete account.');
        }
    }
  }
}
