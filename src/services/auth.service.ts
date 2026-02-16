import { Injectable, signal, computed } from '@angular/core';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'principal' | 'faculty';
  department?: string;
  subject?: string;
  instituteName?: string; // New field for Principals
  photoUrl?: string; // Profile photo
  createdBy?: string; // principal's ID
  lastLogin?: string; // ISO date string
  adminCode?: string; // Unique code for principals to invite faculty
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private allUsers = signal<User[]>([]);
  currentUser = signal<User | null>(null);
  
  managedFaculty = computed(() => {
    const currentUserId = this.currentUser()?.id;
    if (this.currentUser()?.role === 'principal' && currentUserId) {
      return this.allUsers().filter(user => user.role === 'faculty' && user.createdBy === currentUserId);
    }
    return [];
  });

  constructor() {
    // Check local storage for all users first
    const storedUsers = localStorage.getItem('allUsers');
    if (storedUsers) {
      this.allUsers.set(JSON.parse(storedUsers));
    } else {
      // If no users, create mock data with passwords
      const mockPrincipal: User = {
          id: 'principal1',
          name: 'Dr. Alan Grant',
          email: 'principal@university.edu',
          password: 'password123',
          role: 'principal',
          instituteName: 'Jurassic Institute of Tech',
          photoUrl: 'https://picsum.photos/seed/principal1/200',
          adminCode: 'ADMIN123', // Mock code
          lastLogin: new Date().toISOString()
      };
      const mockFaculty1: User = {
          id: 'faculty1',
          name: 'Dr. Evelyn Reed',
          email: 'e.reed@university.edu',
          password: 'password123',
          role: 'faculty',
          department: 'Computer Science',
          subject: 'Artificial Intelligence',
          photoUrl: 'https://picsum.photos/seed/faculty1/200',
          createdBy: 'principal1',
          lastLogin: new Date().toISOString()
      };
      this.allUsers.set([mockPrincipal, mockFaculty1]);
      this.persistUsers();
    }
    
    // Check local storage for a logged in user
    const user = localStorage.getItem('currentUser');
    if (user) {
        this.currentUser.set(JSON.parse(user));
    }
  }

  private persistUsers() {
    localStorage.setItem('allUsers', JSON.stringify(this.allUsers()));
  }

  login(email: string, password: string): boolean {
    if (!password) return false;
    
    const users = this.allUsers();
    const index = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (index !== -1) {
      const user = users[index];
      
      // Verify password
      if (user.password && user.password !== password) {
        return false;
      }

      // Update last login
      const updatedUser = { ...user, lastLogin: new Date().toISOString() };
      
      const newUsers = [...users];
      newUsers[index] = updatedUser;
      this.allUsers.set(newUsers);
      this.persistUsers();

      this.currentUser.set(updatedUser);
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));
      return true;
    }
    return false;
  }
  
  validateAdminCode(code: string): boolean {
    return this.allUsers().some(u => u.role === 'principal' && u.adminCode === code);
  }

  register(name: string, email: string, password: string, role: 'principal' | 'faculty', adminCode?: string): boolean {
    const existingUser = this.allUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
        return false; // Email already exists
    }

    let newUser: User;
    const defaultPhoto = `https://picsum.photos/seed/${email}/200`;

    if (role === 'principal') {
        // Generate a random 6-character code
        const code = 'ADM' + Math.floor(100000 + Math.random() * 900000).toString().substring(0, 5);
        newUser = {
            id: `principal-${Date.now()}`,
            name,
            email,
            password,
            role,
            photoUrl: defaultPhoto,
            adminCode: code,
            lastLogin: new Date().toISOString()
        };
    } else {
        // Faculty Registration
        if (!adminCode) return false;
        
        const principal = this.allUsers().find(u => u.role === 'principal' && u.adminCode === adminCode);
        if (!principal) return false; // Invalid code (double check)

        newUser = {
            id: `faculty-${Date.now()}`,
            name,
            email,
            password,
            role,
            photoUrl: defaultPhoto,
            createdBy: principal.id,
            lastLogin: new Date().toISOString()
        };
    }

    this.allUsers.update(users => [...users, newUser]);
    this.persistUsers();
    this.currentUser.set(newUser);
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    return true;
  }

  updateProfile(updatedData: Partial<User>, photoFile?: File): boolean {
    const currentUser = this.currentUser();
    if (!currentUser) return false;

    // Handle Photo upload simulation
    let newPhotoUrl = currentUser.photoUrl;
    if (photoFile) {
        newPhotoUrl = URL.createObjectURL(photoFile);
    }

    // Merge updates
    const updatedUser = { 
        ...currentUser, 
        ...updatedData,
        photoUrl: newPhotoUrl 
    };
    
    // Update in allUsers array
    this.allUsers.update(users => 
        users.map(u => u.id === currentUser.id ? updatedUser : u)
    );
    
    // Update current user signal and local storage
    this.currentUser.set(updatedUser);
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
    this.persistUsers();
    
    return true;
  }

  createFacultyAccount(name: string, email: string, department: string, subject: string): boolean {
    const principal = this.currentUser();
    if (!principal || principal.role !== 'principal') {
        return false; // Only principals can create faculty
    }
    const existingUser = this.allUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
        return false; // Email already exists
    }
    const newFaculty: User = {
        id: `faculty-${Date.now()}`,
        name,
        email,
        password: 'password123', // Default password for admin-created accounts
        role: 'faculty',
        department,
        subject,
        photoUrl: `https://picsum.photos/seed/${email}/200`,
        createdBy: principal.id
    };
    this.allUsers.update(users => [...users, newFaculty]);
    this.persistUsers();
    return true;
  }

  deleteUser(userId: string): boolean {
    const principal = this.currentUser();
    if (!principal || principal.role !== 'principal') return false;

    const initialLength = this.allUsers().length;
    const newUsers = this.allUsers().filter(u => u.id !== userId);
    
    if (newUsers.length < initialLength) {
        this.allUsers.set(newUsers);
        this.persistUsers();
        return true;
    }
    return false;
  }

  logout() {
    this.currentUser.set(null);
    localStorage.removeItem('currentUser');
  }

  sendPasswordRecovery(email: string): boolean {
    console.log(`Password recovery link sent to ${email}`);
    // always return true for mock
    return true;
  }
}