import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserRole } from '../../../core/models/user.model';
import { IconComponent } from '../../../shared/icons/icon.component';
import { AxiomAuthShellComponent } from '../shared/axiom-auth-shell.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IconComponent, AxiomAuthShellComponent],
  template: `
    <app-axiom-auth-shell activeTab="register" [compact]="true">
      <!-- Dark Ruby Registration Error Alert -->
      <div
        *ngIf="authService.lastAuthError() || localError"
        class="mb-3.5 p-3 rounded-xl bg-rose-950/60 border border-rose-500/35 text-rose-200 text-xs flex items-start gap-2.5 animate-fade-in-up"
        role="alert"
      >
        <app-icon name="alert-triangle" [size]="16" customClass="text-rose-400 shrink-0 mt-0.5"></app-icon>
        <div class="space-y-0.5 flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-rose-100">Registration Notice</span>
            <button
              type="button"
              (click)="clearErrors()"
              class="text-rose-300 hover:text-white text-xs font-bold cursor-pointer"
              aria-label="Dismiss error"
            >
              ✕
            </button>
          </div>
          <p class="text-rose-200/90 leading-relaxed text-[11px] break-words">
            {{ localError || authService.lastAuthError() }}
          </p>
        </div>
      </div>

      <form (submit)="onSubmit($event)" class="space-y-3">
        <!-- Compact Role Selector Pill Row (Strictly Student, Recruiter, Alumni — No Admin) -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-300 shrink-0">
            I am a
          </span>
          <div class="grid grid-cols-3 gap-1.5 flex-1 min-w-[210px]">
            <button
              type="button"
              (click)="selectedRole = 'student'"
              [attr.aria-pressed]="selectedRole === 'student'"
              class="py-1.5 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1"
              [ngClass]="
                selectedRole === 'student'
                  ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-blue-600/35 text-white shadow-[0_0_16px_rgba(6,182,212,0.28)]'
                  : 'border-white/10 bg-slate-900/55 text-slate-300 hover:border-white/25 hover:text-white'
              "
            >
              <span>Student</span>
            </button>

            <button
              type="button"
              (click)="selectedRole = 'recruiter'"
              [attr.aria-pressed]="selectedRole === 'recruiter'"
              class="py-1.5 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1"
              [ngClass]="
                selectedRole === 'recruiter'
                  ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-blue-600/35 text-white shadow-[0_0_16px_rgba(6,182,212,0.28)]'
                  : 'border-white/10 bg-slate-900/55 text-slate-300 hover:border-white/25 hover:text-white'
              "
            >
              <span>Recruiter</span>
            </button>

            <button
              type="button"
              (click)="selectedRole = 'alumni'"
              [attr.aria-pressed]="selectedRole === 'alumni'"
              class="py-1.5 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1"
              [ngClass]="
                selectedRole === 'alumni'
                  ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-blue-600/35 text-white shadow-[0_0_16px_rgba(6,182,212,0.28)]'
                  : 'border-white/10 bg-slate-900/55 text-slate-300 hover:border-white/25 hover:text-white'
              "
            >
              <span>Alumni</span>
            </button>
          </div>
        </div>

        <!-- Full Name & Username (2-column grid on sm+) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="reg-fullname" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
              Full Name
            </label>
            <div class="axiom-input-group">
              <app-icon
                name="user"
                [size]="15"
                class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
              ></app-icon>
              <input
                id="reg-fullname"
                type="text"
                [(ngModel)]="fullName"
                name="fullName"
                required
                placeholder="e.g. Rahul Sharma"
                autocomplete="name"
                class="axiom-auth-input"
              />
            </div>
          </div>

          <div>
            <label for="reg-username" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
              Username
            </label>
            <div class="axiom-input-group">
              <app-icon
                name="user"
                [size]="15"
                class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
              ></app-icon>
              <input
                id="reg-username"
                type="text"
                [(ngModel)]="username"
                name="username"
                required
                placeholder="e.g. rahul_sharma"
                autocomplete="username"
                class="axiom-auth-input"
              />
            </div>
          </div>
        </div>

        <!-- Email Address -->
        <div>
          <label for="reg-email" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
            Email Address
          </label>
          <div class="axiom-input-group">
            <app-icon
              name="mail"
              [size]="15"
              class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
            ></app-icon>
            <input
              id="reg-email"
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              placeholder="name@example.com or name@university.edu"
              autocomplete="email"
              class="axiom-auth-input"
            />
          </div>
        </div>

        <!-- Conditional Role-Specific Fields -->
        <div *ngIf="selectedRole === 'student'" class="animate-fade-in-up">
          <label for="reg-department" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
            Department / Branch
          </label>
          <div class="axiom-input-group">
            <app-icon
              name="graduation-cap"
              [size]="15"
              class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
            ></app-icon>
            <select
              id="reg-department"
              [(ngModel)]="department"
              name="department"
              class="axiom-auth-input cursor-pointer"
            >
              <option value="Computer Science & Engineering">Computer Science & Engineering</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Artificial Intelligence & Data Science">Artificial Intelligence & Data Science</option>
              <option value="Electronics & Communication">Electronics & Communication</option>
              <option value="Electrical & Electronics">Electrical & Electronics</option>
              <option value="Mechanical Engineering">Mechanical Engineering</option>
            </select>
          </div>
        </div>

        <div *ngIf="selectedRole === 'alumni'" class="animate-fade-in-up">
          <label for="reg-alumni-company" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
            Current Company &amp; Designation
          </label>
          <div class="axiom-input-group">
            <app-icon
              name="briefcase"
              [size]="15"
              class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
            ></app-icon>
            <input
              id="reg-alumni-company"
              type="text"
              [(ngModel)]="company"
              name="company"
              placeholder="e.g. Senior Software Engineer @ Microsoft"
              class="axiom-auth-input"
            />
          </div>
        </div>

        <div *ngIf="selectedRole === 'recruiter'" class="animate-fade-in-up">
          <label for="reg-recruiter-company" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
            Company / Organization Name
          </label>
          <div class="axiom-input-group">
            <app-icon
              name="building"
              [size]="15"
              class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
            ></app-icon>
            <input
              id="reg-recruiter-company"
              type="text"
              [(ngModel)]="company"
              name="company"
              required
              placeholder="e.g. Google India Pvt Ltd"
              class="axiom-auth-input"
            />
          </div>
        </div>

        <!-- Password & Confirm Password -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="reg-password" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
              Password
            </label>
            <div class="axiom-input-group">
              <app-icon
                name="lock"
                [size]="15"
                class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
              ></app-icon>
              <input
                id="reg-password"
                [type]="showPassword ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="Min 8 characters"
                autocomplete="new-password"
                class="axiom-auth-input has-trailing-btn"
              />
              <button
                type="button"
                (click)="showPassword = !showPassword"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                [title]="showPassword ? 'Hide password' : 'Show password'"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors p-1 cursor-pointer"
              >
                <app-icon [name]="showPassword ? 'eye-off' : 'eye'" [size]="16"></app-icon>
              </button>
            </div>
          </div>

          <div>
            <label for="reg-confirm-password" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
              Confirm Password
            </label>
            <div class="axiom-input-group">
              <app-icon
                name="lock"
                [size]="15"
                class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
              ></app-icon>
              <input
                id="reg-confirm-password"
                [type]="showConfirmPassword ? 'text' : 'password'"
                [(ngModel)]="confirmPassword"
                name="confirmPassword"
                required
                placeholder="Repeat password"
                autocomplete="new-password"
                class="axiom-auth-input has-trailing-btn"
              />
              <button
                type="button"
                (click)="showConfirmPassword = !showConfirmPassword"
                [attr.aria-label]="showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'"
                [title]="showConfirmPassword ? 'Hide password' : 'Show password'"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors p-1 cursor-pointer"
              >
                <app-icon [name]="showConfirmPassword ? 'eye-off' : 'eye'" [size]="16"></app-icon>
              </button>
            </div>
          </div>
        </div>

        <!-- 4-Segment Animated Password Strength Bar -->
        <div *ngIf="password.length > 0" class="space-y-1 pt-0.5 animate-fade-in-up">
          <div class="grid grid-cols-4 gap-1.5">
            <span
              *ngFor="let seg of [1, 2, 3, 4]"
              class="h-1 rounded-full transition-all duration-300"
              [ngClass]="passwordStrengthScore >= seg ? passwordStrengthBarClass : 'bg-slate-800'"
            ></span>
          </div>
          <div class="flex items-center justify-between text-[10.5px]">
            <span class="text-slate-400">Use 8+ chars with upper, lower, number &amp; symbol</span>
            <span class="font-semibold" [ngClass]="passwordStrengthTextClass">{{ passwordStrengthLabel }}</span>
          </div>
        </div>

        <!-- Inline Password Mismatch Notice -->
        <p
          *ngIf="password && confirmPassword && password !== confirmPassword"
          class="text-xs text-rose-400 font-semibold flex items-center gap-1.5 animate-fade-in-up"
        >
          <app-icon name="alert-triangle" [size]="14" customClass="text-rose-400 shrink-0"></app-icon>
          <span>Passwords do not match</span>
        </p>

        <!-- Primary CTA -->
        <button
          type="submit"
          [disabled]="authService.isLoading() || isSubmitting"
          class="axiom-auth-btn mt-1"
        >
          <span
            *ngIf="authService.isLoading() || isSubmitting"
            class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
          ></span>
          <span>
            {{ (authService.isLoading() || isSubmitting) ? 'Creating account...' : 'Create AXIOM Account' }}
          </span>
        </button>
      </form>

      <!-- Quiet Login Footer Link -->
      <div class="mt-4 pt-3.5 border-t border-white/10 text-center text-xs text-slate-400">
        Already have an account?
        <a routerLink="/login" class="text-cyan-400 hover:text-cyan-300 font-semibold ml-1 transition-colors">
          Sign In
        </a>
      </div>
    </app-axiom-auth-shell>
  `
})
export class RegisterComponent {
  authService = inject(AuthService);
  toast = inject(ToastService);

  fullName = '';
  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  department = 'Computer Science & Engineering';
  company = '';
  selectedRole: UserRole = 'student';

  showPassword = false;
  showConfirmPassword = false;
  isSubmitting = false;
  localError = '';

  get passwordStrengthScore(): number {
    const pwd = this.password || '';
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return Math.max(1, score);
  }

  get passwordStrengthLabel(): string {
    switch (this.passwordStrengthScore) {
      case 4:
        return 'Strong';
      case 3:
        return 'Good';
      case 2:
        return 'Fair';
      default:
        return 'Weak';
    }
  }

  get passwordStrengthBarClass(): string {
    switch (this.passwordStrengthScore) {
      case 4:
        return 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]';
      case 3:
        return 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.45)]';
      case 2:
        return 'bg-amber-400';
      default:
        return 'bg-rose-500';
    }
  }

  get passwordStrengthTextClass(): string {
    switch (this.passwordStrengthScore) {
      case 4:
        return 'text-emerald-400';
      case 3:
        return 'text-cyan-400';
      case 2:
        return 'text-amber-300';
      default:
        return 'text-rose-400';
    }
  }

  clearErrors() {
    this.localError = '';
    this.authService.lastAuthError.set('');
  }

  async onSubmit(event: Event) {
    event.preventDefault();
    this.clearErrors();

    const name = (this.fullName || '').trim();
    const uname = (this.username || '').trim();
    const mail = (this.email || '').trim().toLowerCase();
    const pwd = this.password || '';
    const confirmPwd = this.confirmPassword || '';

    if (!name) {
      this.localError = 'Please enter your full name.';
      this.toast.error('Validation Error', this.localError);
      return;
    }

    if (!uname) {
      this.localError = 'Please choose a username.';
      this.toast.error('Validation Error', this.localError);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!mail || !emailRegex.test(mail)) {
      this.localError = 'Please provide a valid email address (e.g. name@example.com).';
      this.toast.error('Validation Error', this.localError);
      return;
    }

    if (this.selectedRole === 'recruiter' && !this.company?.trim()) {
      this.localError = 'Please enter your company or organization name.';
      this.toast.error('Validation Error', this.localError);
      return;
    }

    if (!pwd || pwd.length < 8) {
      this.localError = 'Password must be at least 8 characters in length.';
      this.toast.error('Weak Password', this.localError);
      return;
    }

    if (pwd !== confirmPwd) {
      this.localError = 'Passwords do not match. Please verify your passwords.';
      this.toast.error('Validation Error', this.localError);
      return;
    }

    // Role cannot be admin
    if (this.selectedRole === 'admin') {
      this.localError = 'Cannot self-register as administrator.';
      this.toast.error('Forbidden', this.localError);
      return;
    }

    this.isSubmitting = true;
    try {
      const success = await this.authService.register({
        fullName: name,
        username: uname,
        email: mail,
        password: pwd,
        role: this.selectedRole,
        department: this.selectedRole === 'student' ? this.department : undefined,
        company: this.selectedRole !== 'student' ? this.company : undefined
      });

      if (!success) {
        this.localError = this.authService.lastAuthError() || 'Registration could not be completed. Please check your details and try again.';
      }
    } catch (err: any) {
      const msg = this.authService.formatAuthError(
        err,
        'An unexpected error occurred during registration. Please try again.'
      );
      this.localError = msg;
      this.authService.lastAuthError.set(msg);
      this.toast.error('Registration Error', msg);
    } finally {
      this.isSubmitting = false;
      this.authService.isLoading.set(false);
    }
  }
}
