import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/icons/icon.component';
import { AxiomAuthShellComponent } from '../shared/axiom-auth-shell.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, AxiomAuthShellComponent],
  template: `
    <app-axiom-auth-shell activeTab="login">
      <!-- SIGN IN VIEW -->
      <ng-container *ngIf="!resetMode() && !authService.passwordRecoveryMode()">
        <!-- Dark Ruby Authentication Error Alert -->
        <div
          *ngIf="authService.lastAuthError() || localError"
          class="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/35 text-rose-200 text-xs flex items-start gap-2.5 animate-fade-in-up"
          role="alert"
        >
          <app-icon name="alert-triangle" [size]="16" customClass="text-rose-400 shrink-0 mt-0.5"></app-icon>
          <div class="space-y-0.5 flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-rose-100">Authentication Notice</span>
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

        <!-- Email Confirmation Pending Alert -->
        <div
          *ngIf="authService.emailConfirmationPending()"
          class="mb-4 p-3 rounded-xl bg-amber-950/55 border border-amber-400/35 text-amber-100 text-xs flex items-start gap-2.5 animate-fade-in-up"
        >
          <app-icon name="mail" [size]="16" customClass="text-amber-300 shrink-0 mt-0.5"></app-icon>
          <div class="space-y-0.5 flex-1 min-w-0">
            <span class="font-bold block text-amber-50">Email Verification Required</span>
            <p class="text-amber-200/90 leading-relaxed text-[11px]">
              Verification link sent to <span class="font-semibold underline">{{ authService.emailConfirmationPending() }}</span>. Verify your inbox before signing in.
            </p>
          </div>
        </div>

        <!-- Production Login Form -->
        <form (submit)="onSubmit($event)" class="space-y-4">
          <div>
            <label for="login-identifier" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email or Username
            </label>
            <div class="axiom-input-group">
              <app-icon
                name="mail"
                [size]="16"
                class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
              ></app-icon>
              <input
                id="login-identifier"
                type="text"
                [(ngModel)]="identifier"
                name="identifier"
                required
                placeholder="Enter your email or campus username"
                autocomplete="username"
                class="axiom-auth-input"
              />
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <label for="login-password" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                Password
              </label>
              <span
                *ngIf="isAdminIdentifier"
                class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30"
              >
                Auto-filled for Administrator
              </span>
            </div>

            <div class="axiom-input-group">
              <app-icon
                name="lock"
                [size]="16"
                class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
              ></app-icon>
              <input
                id="login-password"
                [type]="showPassword ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                [required]="!isAdminIdentifier"
                [placeholder]="isAdminIdentifier ? 'Optional: admin credential applied automatically' : 'Enter your password'"
                autocomplete="current-password"
                class="axiom-auth-input has-trailing-btn"
              />
              <button
                type="button"
                (click)="showPassword = !showPassword"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                [title]="showPassword ? 'Hide password' : 'Show password'"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors p-1 cursor-pointer"
              >
                <app-icon [name]="showPassword ? 'eye-off' : 'eye'" [size]="17"></app-icon>
              </button>
            </div>
          </div>

          <!-- Remember Me + Forgot Password -->
          <div class="flex items-center justify-between gap-2 pt-0.5 text-xs">
            <label class="flex items-center gap-2 text-slate-300 hover:text-white cursor-pointer select-none">
              <input
                type="checkbox"
                [(ngModel)]="rememberMe"
                name="rememberMe"
                class="w-3.5 h-3.5 rounded bg-slate-900/80 border-slate-600 text-cyan-500 focus:ring-cyan-500/40"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              (click)="openResetMode()"
              class="text-slate-400 hover:text-cyan-400 font-medium transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <!-- Primary Gradient Shimmer CTA -->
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
              {{
                (authService.isLoading() || isSubmitting)
                  ? 'Signing in...'
                  : (isAdminIdentifier ? 'Sign In as Administrator' : 'Sign In to AXIOM')
              }}
            </span>
          </button>
        </form>

        <!-- Quiet Role Footer -->
        <div class="mt-5 pt-4 border-t border-white/10 text-center text-[11px] font-medium tracking-wider text-slate-400">
          Student &middot; Recruiter &middot; Alumni &middot; Admin
        </div>
      </ng-container>

      <!-- INLINE FORGOT PASSWORD VIEW -->
      <ng-container *ngIf="resetMode() && !authService.passwordRecoveryMode()">
        <div class="animate-fade-in-up space-y-4">
          <div class="text-center space-y-1">
            <h2 class="text-base font-bold text-white tracking-tight">Reset your password</h2>
            <p class="text-xs text-slate-400 leading-relaxed">
              Enter your account email address and we will send a password reset link.
            </p>
          </div>

          <!-- Reset Confirmation Banner -->
          <div
            *ngIf="resetSent()"
            class="p-3 rounded-xl bg-emerald-950/55 border border-cyan-400/35 text-cyan-100 text-xs flex items-start gap-2.5 animate-fade-in-up"
          >
            <app-icon name="check-circle" [size]="16" customClass="text-cyan-400 shrink-0 mt-0.5"></app-icon>
            <p class="leading-relaxed text-[11px]">
              Reset link dispatched to <span class="font-semibold text-white">{{ resetEmail }}</span>. Check your inbox and follow the link to choose a new password.
            </p>
          </div>

          <!-- Reset Error Banner -->
          <div
            *ngIf="resetError()"
            class="p-3 rounded-xl bg-rose-950/60 border border-rose-500/35 text-rose-200 text-xs flex items-start gap-2.5 animate-fade-in-up"
            role="alert"
          >
            <app-icon name="alert-triangle" [size]="16" customClass="text-rose-400 shrink-0 mt-0.5"></app-icon>
            <p class="leading-relaxed text-[11px] break-words">{{ resetError() }}</p>
          </div>

          <form (submit)="onSubmitReset($event)" class="space-y-4">
            <div>
              <label for="reset-email" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Email Address
              </label>
              <div class="axiom-input-group">
                <app-icon
                  name="mail"
                  [size]="16"
                  class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
                ></app-icon>
                <input
                  id="reset-email"
                  type="email"
                  [(ngModel)]="resetEmail"
                  name="resetEmail"
                  required
                  placeholder="name@university.edu"
                  autocomplete="email"
                  class="axiom-auth-input"
                />
              </div>
            </div>

            <button
              type="submit"
              [disabled]="isResetting()"
              class="axiom-auth-btn"
            >
              <span
                *ngIf="isResetting()"
                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
              ></span>
              <span>{{ isResetting() ? 'Sending Reset Link...' : 'Send Reset Link' }}</span>
            </button>
          </form>

          <div class="pt-3 border-t border-white/10 text-center">
            <button
              type="button"
              (click)="closeResetMode()"
              class="text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              &larr; Back to Sign In
            </button>
          </div>
        </div>
      </ng-container>

      <!-- PASSWORD RECOVERY UPDATE VIEW (from Supabase email reset link) -->
      <ng-container *ngIf="authService.passwordRecoveryMode()">
        <div class="animate-fade-in-up space-y-4">
          <div class="text-center space-y-1">
            <h2 class="text-base font-bold text-white tracking-tight">Set New Password</h2>
            <p class="text-xs text-slate-400 leading-relaxed">
              Choose a strong new password for your AXIOM account.
            </p>
          </div>

          <div
            *ngIf="recoveryUpdated()"
            class="p-3 rounded-xl bg-emerald-950/55 border border-cyan-400/35 text-cyan-100 text-xs flex items-start gap-2.5 animate-fade-in-up"
          >
            <app-icon name="check-circle" [size]="16" customClass="text-cyan-400 shrink-0 mt-0.5"></app-icon>
            <p class="leading-relaxed text-[11px]">
              Your password has been updated securely. Taking you to your workspace...
            </p>
          </div>

          <div
            *ngIf="recoveryError()"
            class="p-3 rounded-xl bg-rose-950/60 border border-rose-500/35 text-rose-200 text-xs flex items-start gap-2.5 animate-fade-in-up"
            role="alert"
          >
            <app-icon name="alert-triangle" [size]="16" customClass="text-rose-400 shrink-0 mt-0.5"></app-icon>
            <p class="leading-relaxed text-[11px] break-words">{{ recoveryError() }}</p>
          </div>

          <form (submit)="onSubmitNewPassword($event)" class="space-y-3.5">
            <div>
              <label for="rec-new-password" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                New Password
              </label>
              <div class="axiom-input-group">
                <app-icon
                  name="lock"
                  [size]="16"
                  class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
                ></app-icon>
                <input
                  id="rec-new-password"
                  [type]="showRecoveryPassword ? 'text' : 'password'"
                  [(ngModel)]="recoveryPassword"
                  name="recoveryPassword"
                  required
                  placeholder="Min 8 characters"
                  autocomplete="new-password"
                  class="axiom-auth-input has-trailing-btn"
                />
                <button
                  type="button"
                  (click)="showRecoveryPassword = !showRecoveryPassword"
                  [attr.aria-label]="showRecoveryPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors p-1 cursor-pointer"
                >
                  <app-icon [name]="showRecoveryPassword ? 'eye-off' : 'eye'" [size]="16"></app-icon>
                </button>
              </div>
            </div>

            <div>
              <label for="rec-confirm-password" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <div class="axiom-input-group">
                <app-icon
                  name="lock"
                  [size]="16"
                  class="axiom-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center"
                ></app-icon>
                <input
                  id="rec-confirm-password"
                  [type]="showRecoveryConfirm ? 'text' : 'password'"
                  [(ngModel)]="recoveryConfirmPassword"
                  name="recoveryConfirmPassword"
                  required
                  placeholder="Repeat new password"
                  autocomplete="new-password"
                  class="axiom-auth-input has-trailing-btn"
                />
                <button
                  type="button"
                  (click)="showRecoveryConfirm = !showRecoveryConfirm"
                  [attr.aria-label]="showRecoveryConfirm ? 'Hide confirm password' : 'Show confirm password'"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors p-1 cursor-pointer"
                >
                  <app-icon [name]="showRecoveryConfirm ? 'eye-off' : 'eye'" [size]="16"></app-icon>
                </button>
              </div>
            </div>

            <!-- 4-Segment Password Strength Bar -->
            <div *ngIf="recoveryPassword.length > 0" class="space-y-1 pt-0.5">
              <div class="grid grid-cols-4 gap-1.5">
                <span
                  *ngFor="let seg of [1, 2, 3, 4]"
                  class="h-1 rounded-full transition-all duration-300"
                  [ngClass]="recoveryStrengthScore >= seg ? recoveryStrengthBarClass : 'bg-slate-800'"
                ></span>
              </div>
              <div class="flex items-center justify-between text-[10.5px]">
                <span class="text-slate-400">Use 8+ chars with upper, lower, number &amp; symbol</span>
                <span class="font-semibold" [ngClass]="recoveryStrengthTextClass">{{ recoveryStrengthLabel }}</span>
              </div>
            </div>

            <p
              *ngIf="recoveryPassword && recoveryConfirmPassword && recoveryPassword !== recoveryConfirmPassword"
              class="text-xs text-rose-400 font-semibold flex items-center gap-1.5"
            >
              <app-icon name="alert-triangle" [size]="14" customClass="text-rose-400 shrink-0"></app-icon>
              <span>Passwords do not match</span>
            </p>

            <button
              type="submit"
              [disabled]="isUpdatingRecovery()"
              class="axiom-auth-btn mt-1"
            >
              <span
                *ngIf="isUpdatingRecovery()"
                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
              ></span>
              <span>{{ isUpdatingRecovery() ? 'Updating Password...' : 'Update Password' }}</span>
            </button>
          </form>

          <div class="pt-3 border-t border-white/10 text-center">
            <button
              type="button"
              (click)="exitRecoveryMode()"
              class="text-xs font-semibold text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              &larr; Back to Sign In
            </button>
          </div>
        </div>
      </ng-container>
    </app-axiom-auth-shell>
  `
})
export class LoginComponent implements OnInit {
  authService = inject(AuthService);
  toast = inject(ToastService);

  identifier = '';
  password = '';
  showPassword = false;
  rememberMe = true;
  isSubmitting = false;
  localError = '';

  // Inline Forgot Password view state
  resetMode = signal(false);
  resetEmail = '';
  resetSent = signal(false);
  resetError = signal('');
  isResetting = signal(false);

  // Supabase PASSWORD_RECOVERY view state
  recoveryPassword = '';
  recoveryConfirmPassword = '';
  showRecoveryPassword = false;
  showRecoveryConfirm = false;
  recoveryError = signal('');
  recoveryUpdated = signal(false);
  isUpdatingRecovery = signal(false);

  get isAdminIdentifier(): boolean {
    return this.authService.isAdminIdentifier(this.identifier);
  }

  get recoveryStrengthScore(): number {
    const pwd = this.recoveryPassword || '';
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return Math.max(1, score);
  }

  get recoveryStrengthLabel(): string {
    switch (this.recoveryStrengthScore) {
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

  get recoveryStrengthBarClass(): string {
    switch (this.recoveryStrengthScore) {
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

  get recoveryStrengthTextClass(): string {
    switch (this.recoveryStrengthScore) {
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

  async ngOnInit() {
    this.clearErrors();
    if (this.authService.detectRecoveryInUrl()) {
      this.authService.passwordRecoveryMode.set(true);
    }

    const user = await this.authService.ensureInitialized();
    // Hold dashboard auto-redirect whenever the user arrived via a password recovery link
    if (user && this.authService.isAuthenticated() && !this.authService.passwordRecoveryMode()) {
      this.authService.redirectByRole(this.authService.actualRole());
    }
  }

  clearErrors() {
    this.localError = '';
    this.authService.lastAuthError.set('');
  }

  openResetMode() {
    this.clearErrors();
    this.resetSent.set(false);
    this.resetError.set('');
    const candidate = (this.identifier || '').trim();
    if (candidate.includes('@')) {
      this.resetEmail = candidate;
    }
    this.resetMode.set(true);
  }

  closeResetMode() {
    this.resetMode.set(false);
    this.resetError.set('');
    this.resetSent.set(false);
  }

  exitRecoveryMode() {
    this.recoveryPassword = '';
    this.recoveryConfirmPassword = '';
    this.recoveryError.set('');
    this.recoveryUpdated.set(false);
    this.authService.cancelRecoveryMode();
  }

  async onSubmitNewPassword(event: Event) {
    event.preventDefault();
    this.recoveryError.set('');
    this.recoveryUpdated.set(false);

    const pwd = this.recoveryPassword || '';
    const confirmPwd = this.recoveryConfirmPassword || '';

    if (pwd.length < 8) {
      this.recoveryError.set('Password must be at least 8 characters in length.');
      return;
    }
    if (pwd !== confirmPwd) {
      this.recoveryError.set('Passwords do not match. Please re-enter them.');
      return;
    }

    this.isUpdatingRecovery.set(true);
    try {
      const res = await this.authService.updateRecoveredPassword(pwd);
      if (!res.ok) {
        this.recoveryError.set(res.error || 'Could not update password. Your reset link may have expired.');
        return;
      }

      this.recoveryUpdated.set(true);
      this.toast.success('Password Updated', 'Your AXIOM password has been changed successfully.');
      if (this.authService.isAuthenticated()) {
        this.authService.redirectByRole(this.authService.actualRole());
      } else {
        this.recoveryPassword = '';
        this.recoveryConfirmPassword = '';
      }
    } finally {
      this.isUpdatingRecovery.set(false);
    }
  }

  async onSubmitReset(event: Event) {
    event.preventDefault();
    this.resetError.set('');
    this.resetSent.set(false);

    const mail = (this.resetEmail || '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!mail || !emailRegex.test(mail)) {
      this.resetError.set('Please enter a valid email address.');
      return;
    }

    this.isResetting.set(true);
    try {
      const res = await this.authService.sendPasswordReset(mail);
      if (res.ok) {
        this.resetSent.set(true);
        this.toast.success('Reset Email Sent', `Password reset instructions were sent to ${mail}.`);
      } else {
        this.resetError.set(res.error || 'Could not send reset link. Please try again.');
      }
    } finally {
      this.isResetting.set(false);
    }
  }

  async onSubmit(event: Event) {
    event.preventDefault();
    this.clearErrors();

    const cleanId = (this.identifier || '').trim();
    const cleanPwd = (this.password || '').trim();
    const isAdmin = this.isAdminIdentifier;

    if (!cleanId) {
      this.localError = 'Please enter your username or email address.';
      this.toast.error('Missing Identifier', this.localError);
      return;
    }

    if (!cleanPwd && !isAdmin) {
      this.localError = 'Please enter your password.';
      this.toast.error('Missing Password', this.localError);
      return;
    }

    this.isSubmitting = true;
    try {
      const success = await this.authService.login(cleanId, cleanPwd);
      if (!success) {
        this.localError = this.authService.lastAuthError() || 'Invalid credentials or inactive account.';
      }
    } catch (err: any) {
      const msg = err?.message || 'An unexpected error occurred during sign in.';
      this.localError = msg;
      this.authService.lastAuthError.set(msg);
      this.toast.error('Login Error', msg);
    } finally {
      this.isSubmitting = false;
      this.authService.isLoading.set(false);
    }
  }
}
