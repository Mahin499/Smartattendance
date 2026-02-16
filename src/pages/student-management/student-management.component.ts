import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DataService, Student } from '../../services/data.service';

@Component({
  selector: 'app-student-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './student-management.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentManagementComponent {
  dataService = inject(DataService);
  fb = inject(FormBuilder);

  students = this.dataService.students;
  showAddForm = signal(false);
  editingStudentId = signal<string | null>(null);
  
  csvFile = signal<File | null>(null);
  csvError = signal<string | null>(null);
  csvSuccess = signal<string | null>(null);
  formError = signal<string | null>(null);
  formSuccess = signal<string | null>(null);
  selectedPhoto = signal<File | null>(null);
  photoPreview = signal<string | ArrayBuffer | null>(null);

  studentForm = this.fb.group({
    name: ['', Validators.required],
    rollNumber: ['', Validators.required],
    className: ['', Validators.required],
    photo: [null as File | null, Validators.required]
  });

  toggleForm() {
    if (this.showAddForm()) {
      this.resetForm();
    } else {
      this.showAddForm.set(true);
    }
  }

  resetForm() {
    this.studentForm.reset();
    this.editingStudentId.set(null);
    this.photoPreview.set(null);
    this.selectedPhoto.set(null);
    this.showAddForm.set(false);
    this.formError.set(null);
    this.formSuccess.set(null);
    
    // Reset validators for new student
    this.studentForm.get('photo')?.setValidators(Validators.required);
    this.studentForm.get('photo')?.updateValueAndValidity();
  }

  onPhotoSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.selectedPhoto.set(file);
      const reader = new FileReader();
      reader.onload = () => this.photoPreview.set(reader.result);
      reader.readAsDataURL(file);
    }
  }

  editStudent(student: Student) {
    this.editingStudentId.set(student.id);
    this.studentForm.patchValue({
      name: student.name,
      rollNumber: student.rollNumber,
      className: student.class
    });
    this.photoPreview.set(student.photoUrl);
    
    // Photo is not required for editing (can keep existing)
    this.studentForm.get('photo')?.clearValidators();
    this.studentForm.get('photo')?.updateValueAndValidity();
    
    this.showAddForm.set(true);
    this.formError.set(null);
    this.formSuccess.set(null);
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  saveStudent() {
    this.formError.set(null);
    this.formSuccess.set(null);
    
    if (this.studentForm.invalid) {
        this.formError.set('Please fill all required fields.');
        return;
    }

    const { name, rollNumber, className } = this.studentForm.value;

    if (this.editingStudentId()) {
        // Update
        this.dataService.updateStudent(
            this.editingStudentId()!,
            name!,
            rollNumber!,
            className!,
            this.selectedPhoto() || undefined
        );
        this.formSuccess.set(`Student '${name}' updated successfully.`);
        setTimeout(() => this.resetForm(), 1500);
    } else {
        // Add
        if (!this.selectedPhoto()) {
             this.formError.set('Photo is required for new students.');
             return;
        }
        this.dataService.addStudent(name!, rollNumber!, className!, this.selectedPhoto()!);
        this.formSuccess.set(`Student '${name}' added successfully.`);
        this.studentForm.reset();
        this.photoPreview.set(null);
        this.selectedPhoto.set(null);
        setTimeout(() => this.formSuccess.set(null), 3000);
    }
  }

  deleteStudent(id: string) {
    if (confirm('Are you sure you want to delete this student?')) {
      this.dataService.deleteStudent(id);
    }
  }

  onCsvFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.csvFile.set(file || null);
  }

  uploadCsv() {
    this.csvError.set(null);
    this.csvSuccess.set(null);
    const file = this.csvFile();
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        try {
            this.dataService.addStudentsFromCSV(text);
            this.csvSuccess.set('Students uploaded successfully from CSV.');
            this.csvFile.set(null);
            // reset file input
            const fileInput = document.getElementById('csv-upload') as HTMLInputElement;
            if(fileInput) fileInput.value = '';

        } catch(err) {
            this.csvError.set('Failed to parse CSV file. Please check the format.');
        }
      };
      reader.readAsText(file);
    } else {
        this.csvError.set('Please select a CSV file to upload.');
    }
  }
}
