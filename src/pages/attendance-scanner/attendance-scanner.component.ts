import { Component, ChangeDetectionStrategy, inject, signal, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, Student, AttendanceRecord } from '../../services/data.service';
import { GeminiService } from '../../services/gemini.service';
import { computed } from '@angular/core';

@Component({
  selector: 'app-attendance-scanner',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-scanner.component.html',
  styleUrls: ['./attendance-scanner.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceScannerComponent implements OnDestroy {
  dataService = inject(DataService);
  geminiService = inject(GeminiService);

  @ViewChild('videoElement') videoElement?: ElementRef<HTMLVideoElement>;

  cameraActive = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  selectedClass = signal('');
  period = signal(1);
  
  classes = computed(() => [...new Set(this.dataService.students().map(s => s.class))]);
  
  today = new Date().toISOString().split('T')[0];
  
  attendanceForPeriod = computed(() => {
    return this.dataService.getAttendanceByDateAndPeriod(this.today, this.period());
  });

  private stream: MediaStream | null = null;

  async startCamera() {
    this.errorMessage.set(null);
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (this.videoElement) {
        this.videoElement.nativeElement.srcObject = this.stream;
        this.cameraActive.set(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      this.errorMessage.set('Could not access camera. Please check permissions.');
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    this.cameraActive.set(false);
  }

  async scanFace() {
    if (!this.videoElement) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const video = this.videoElement.nativeElement;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];

    const studentsInClass = this.dataService.getStudentsByClass(this.selectedClass());
    const result = await this.geminiService.recognizeStudentFace(base64Image, studentsInClass);
    
    if (result.student) {
      const marked = this.dataService.markAttendance(result.student.id, this.selectedClass(), this.period());
      if (marked) {
        this.successMessage.set(`Attendance marked for ${result.student.name}.`);
      } else {
        this.errorMessage.set(`${result.student.name} has already been marked for this period.`);
      }
    } else {
      this.errorMessage.set(result.error || 'Failed to recognize student.');
    }

    this.isLoading.set(false);
    
    setTimeout(() => {
        this.successMessage.set(null);
        this.errorMessage.set(null);
    }, 4000);
  }

  ngOnDestroy() {
    this.stopCamera();
  }
}
