import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
}

interface ConfirmDialogState extends ConfirmDialogOptions {
  confirmText: string;
  cancelText: string;
  variant: 'danger' | 'primary';
  resolve: (confirmed: boolean) => void;
}

@Injectable({
  providedIn: 'root',
})
export class ConfirmDialogService {
  private readonly stateSignal = signal<ConfirmDialogState | null>(null);
  readonly state = this.stateSignal.asReadonly();

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    const existing = this.stateSignal();
    if (existing) {
      existing.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      this.stateSignal.set({
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        variant: options.variant || 'danger',
        resolve,
      });
    });
  }

  accept(): void {
    const current = this.stateSignal();
    if (!current) return;
    this.stateSignal.set(null);
    current.resolve(true);
  }

  cancel(): void {
    const current = this.stateSignal();
    if (!current) return;
    this.stateSignal.set(null);
    current.resolve(false);
  }
}
