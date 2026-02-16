import { Injectable, signal } from '@angular/core';

export interface Student {
  id: string;
  name: string;
  rollNumber: string;
  class: string;
  photoUrl: string;
}

export interface AttendanceRecord {
  studentId: string;
  studentName: string;
  class: string;
  date: string; // YYYY-MM-DD
  period: number;
  entryTime: Date;
  status: 'present' | 'absent';
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  students = signal<Student[]>([]);
  attendance = signal<AttendanceRecord[]>([]);

  constructor() {
    // Load mock data
    const mockStudents: Student[] = [
      { id: 's1', name: 'Alice Johnson', rollNumber: 'CS101', class: 'CS-A', photoUrl: 'https://picsum.photos/seed/s1/200' },
      { id: 's2', name: 'Bob Williams', rollNumber: 'CS102', class: 'CS-A', photoUrl: 'https://picsum.photos/seed/s2/200' },
      { id: 's3', name: 'Charlie Brown', rollNumber: 'ME201', class: 'ME-B', photoUrl: 'https://picsum.photos/seed/s3/200' },
      { id: 's4', name: 'Diana Miller', rollNumber: 'CS104', class: 'CS-A', photoUrl: 'https://picsum.photos/seed/s4/200' },
      { id: 's5', name: 'Ethan Davis', rollNumber: 'EE301', class: 'EE-C', photoUrl: 'https://picsum.photos/seed/s5/200' },
    ];
    this.students.set(mockStudents);
  }

  getStudentsByClass(className: string): Student[] {
    return this.students().filter(s => s.class === className);
  }

  // Helper for unique IDs
  private generateId(): string {
    return `s-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  addStudent(name: string, rollNumber: string, className: string, photo: File) {
    const photoUrl = URL.createObjectURL(photo); // In a real app, you'd upload this.
    const newStudent: Student = {
      id: this.generateId(),
      name,
      rollNumber,
      class: className,
      photoUrl
    };
    this.students.update(students => [...students, newStudent]);
  }

  updateStudent(id: string, name: string, rollNumber: string, className: string, photo?: File) {
    this.students.update(students => {
      return students.map(s => {
        if (s.id === id) {
          return {
            ...s,
            name,
            rollNumber,
            class: className,
            photoUrl: photo ? URL.createObjectURL(photo) : s.photoUrl
          };
        }
        return s;
      });
    });
  }

  deleteStudent(id: string) {
    this.students.update(students => students.filter(s => s.id !== id));
  }

  addStudentsFromCSV(csvData: string) {
    const lines = csvData.split('\n').slice(1); // Skip header
    const newStudents: Student[] = [];
    lines.forEach((line, index) => {
      const [name, rollNumber, className] = line.split(',');
      if (name && rollNumber && className) {
        newStudents.push({
          id: this.generateId() + index, // Ensure uniqueness even in bulk
          name: name.trim(),
          rollNumber: rollNumber.trim(),
          class: className.trim(),
          photoUrl: `https://picsum.photos/seed/csv${Date.now()}${index}/200`
        });
      }
    });
    this.students.update(students => [...students, ...newStudents]);
  }

  markAttendance(studentId: string, className: string, period: number): boolean {
    const student = this.students().find(s => s.id === studentId);
    if (!student) return false;

    const today = new Date().toISOString().split('T')[0];
    const existingRecord = this.attendance().find(
      r => r.studentId === studentId && r.date === today && r.period === period
    );

    if (existingRecord) {
      // Already marked
      return false;
    }

    const newRecord: AttendanceRecord = {
      studentId,
      studentName: student.name,
      class: className,
      date: today,
      period,
      entryTime: new Date(),
      status: 'present'
    };

    this.attendance.update(records => [...records, newRecord]);
    return true;
  }

  getAttendanceByDateAndPeriod(date: string, period: number): AttendanceRecord[] {
    return this.attendance().filter(r => r.date === date && r.period === period);
  }
  
  getAttendanceByDate(date: string): AttendanceRecord[] {
    return this.attendance().filter(r => r.date === date);
  }
}