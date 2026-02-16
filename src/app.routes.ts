import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';

const authGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (authService.currentUser()) {
    return true;
  }
  return router.parseUrl('/login');
};

const loginGuard = () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    if (!authService.currentUser()) {
        return true;
    }
    return router.parseUrl('/dashboard');
}

const principalGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (authService.currentUser()?.role === 'principal') {
    return true;
  }
  // Redirect to dashboard if not a principal
  return router.parseUrl('/dashboard');
};

export const APP_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [loginGuard],
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [loginGuard],
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    canActivate: [loginGuard],
    loadComponent: () => import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
  },
  {
    path: 'students',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/student-management/student-management.component').then(m => m.StudentManagementComponent),
  },
  {
    path: 'faculty',
    canActivate: [authGuard, principalGuard],
    loadComponent: () => import('./pages/faculty-management/faculty-management.component').then(m => m.FacultyManagementComponent),
  },
  {
    path: 'scan-attendance',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/attendance-scanner/attendance-scanner.component').then(m => m.AttendanceScannerComponent),
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/reports/reports.component').then(m => m.ReportsComponent),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent),
  },
  {
    path: 'about',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent),
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
