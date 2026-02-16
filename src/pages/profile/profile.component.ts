import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  authService = inject(AuthService);
  fb = inject(FormBuilder);
  
  user = this.authService.currentUser;
  
  isEditing = signal(false);
  linkStatus = signal('');
  updateMessage = signal<string | null>(null);
  
  selectedPhoto = signal<File | null>(null);
  photoPreview = signal<string | null>(null);

  profileForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    instituteName: [''],
    department: [''],
    subject: ['']
  });

  linkToAdmin() {
    this.linkStatus.set('Linking request sent to Principal/Admin for approval.');
    // Mock functionality
  }

  toggleEdit() {
    if (this.isEditing()) {
        this.isEditing.set(false);
        this.selectedPhoto.set(null);
        this.photoPreview.set(null);
    } else {
        // Populate form with current user data
        const u = this.user();
        if (u) {
            this.profileForm.patchValue({
                name: u.name,
                instituteName: u.instituteName || '',
                department: u.department || '',
                subject: u.subject || ''
            });
            this.photoPreview.set(u.photoUrl || null);
        }
        this.isEditing.set(true);
    }
  }

  onPhotoSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.selectedPhoto.set(file);
      const reader = new FileReader();
      reader.onload = () => this.photoPreview.set(reader.result as string);
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    if (this.profileForm.valid) {
        const formValues = this.profileForm.value;
        const u = this.user();
        if (!u) return;

        const updates: any = {
            name: formValues.name
        };

        if (u.role === 'principal') {
            updates.instituteName = formValues.instituteName;
        } else {
            updates.department = formValues.department;
            updates.subject = formValues.subject;
        }

        const success = this.authService.updateProfile(updates, this.selectedPhoto() || undefined);
        if (success) {
            this.updateMessage.set('Profile updated successfully!');
            this.isEditing.set(false);
            this.selectedPhoto.set(null);
            setTimeout(() => this.updateMessage.set(null), 3000);
        }
    }
  }
}
