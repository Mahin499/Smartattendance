import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, AttendanceRecord } from '../../services/data.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsComponent {
  dataService = inject(DataService);

  selectedDate = signal(new Date().toISOString().split('T')[0]);
  selectedPeriod = signal<number | 'all'>('all');

  filteredAttendance = computed(() => {
    const date = this.selectedDate();
    const period = this.selectedPeriod();
    const allForDate = this.dataService.getAttendanceByDate(date);
    if (period === 'all') {
      return allForDate;
    }
    return allForDate.filter(r => r.period === period);
  });

  downloadCsv(data: AttendanceRecord[], filename: string) {
    if (data.length === 0) {
      alert('No data to download.');
      return;
    }
    const header = 'Student Name,Class,Date,Period,Entry Time,Status\n';
    const csvRows = data.map(row => 
      [
        row.studentName,
        row.class,
        row.date,
        row.period,
        row.entryTime.toLocaleTimeString(),
        row.status
      ].join(',')
    );

    const csvContent = header + csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  downloadCurrentReport() {
    const date = this.selectedDate();
    const period = this.selectedPeriod();
    const filename = `attendance_report_${date}_${period === 'all' ? 'fullday' : 'period_' + period}.csv`;
    this.downloadCsv(this.filteredAttendance(), filename);
  }
}
