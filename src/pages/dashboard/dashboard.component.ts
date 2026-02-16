import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  dataService = inject(DataService);

  today = new Date().toISOString().split('T')[0];
  
  stats = computed(() => {
    const students = this.dataService.students();
    const attendance = this.dataService.attendance().filter(a => a.date === this.today);
    
    const totalStudents = students.length;
    const presentToday = new Set(attendance.map(a => a.studentId)).size;
    const absentToday = totalStudents - presentToday;

    const classNames = [...new Set(students.map(s => s.class))];
    const studentsPerClass = classNames.map(className => ({
        name: className,
        count: students.filter(s => s.class === className).length
    }));

    return {
        totalStudents,
        presentToday,
        absentToday,
        studentsPerClass
    };
  });
}
