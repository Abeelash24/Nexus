import { Component, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (dialog.state(); as state) {
      <div
        class="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in-up"
        (click)="dialog.cancel()"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="axiom-confirm-dialog-title"
          aria-describedby="axiom-confirm-dialog-desc"
          class="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
          (click)="$event.stopPropagation()"
        >
          <div
            class="h-1.5 w-full"
            [ngClass]="
              state.variant === 'danger'
                ? 'bg-gradient-to-r from-rose-500 via-red-500 to-amber-500'
                : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600'
            "
          ></div>

          <div class="p-6">
            <div class="flex items-start gap-4">
              <div
                class="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border"
                [ngClass]="
                  state.variant === 'danger'
                    ? 'bg-rose-50 text-rose-600 border-rose-200'
                    : 'bg-blue-50 text-blue-600 border-blue-200'
                "
              >
                @if (state.variant === 'danger') {
                  <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                  </svg>
                } @else {
                  <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
                  </svg>
                }
              </div>

              <div class="flex-1 min-w-0">
                <h3 id="axiom-confirm-dialog-title" class="text-base font-bold text-slate-900 leading-snug">
                  {{ state.title }}
                </h3>
                <p id="axiom-confirm-dialog-desc" class="mt-2 text-sm text-slate-600 leading-relaxed">
                  {{ state.message }}
                </p>
              </div>
            </div>

            <div class="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                (click)="dialog.cancel()"
                class="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                {{ state.cancelText }}
              </button>
              <button
                type="button"
                (click)="dialog.accept()"
                class="px-4 py-2 text-sm font-semibold text-white rounded-xl shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-2"
                [ngClass]="
                  state.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-500'
                    : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:opacity-95 focus:ring-blue-500'
                "
              >
                {{ state.confirmText }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly dialog = inject(ConfirmDialogService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.dialog.state()) {
      this.dialog.cancel();
    }
  }
}
