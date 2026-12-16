import { Component, inject, signal, computed, ViewChild, ElementRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeminiChatService } from '../../../core/services/gemini-chat.service';
import { AuthService } from '../../../core/services/auth.service';
import { CareerDomainService } from '../../../core/services/career-domain.service';
import { StudentService } from '../../../core/services/student.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../icons/icon.component';

@Component({
  selector: 'app-ai-copilot-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div *ngIf="authService.isAuthenticated()" class="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-50 flex flex-col items-end gap-3">
      <!-- Expandable Chat Drawer -->
      <div
        *ngIf="isOpen()"
        class="animate-scale-in w-[calc(100vw-2rem)] sm:w-[400px] max-h-[560px] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <!-- Vibrant Header -->
        <div class="bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-300 animate-pulse shrink-0"></span>
              <h3 class="text-sm font-extrabold tracking-tight truncate">CareerNexus AI Copilot</h3>
            </div>
            <div class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-semibold text-white/95 max-w-full truncate">
              {{ contextPill() }}
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button
              type="button"
              (click)="showKeySettings.set(!showKeySettings())"
              title="API Key Settings"
              class="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <app-icon name="settings" [size]="15"></app-icon>
            </button>
            <button
              type="button"
              (click)="geminiChat.clearChat()"
              title="Clear Chat"
              class="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <app-icon name="trash-2" [size]="15"></app-icon>
            </button>
            <button
              type="button"
              (click)="isOpen.set(false)"
              title="Close Copilot"
              class="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <app-icon name="x" [size]="16"></app-icon>
            </button>
          </div>
        </div>

        <!-- Optional Local Fallback Key Settings (collapsed unless ⚙️ is clicked) -->
        <div
          *ngIf="showKeySettings()"
          class="animate-fade-in-up bg-indigo-50/90 border-b border-indigo-200/80 px-3.5 py-2.5 space-y-2 shrink-0"
        >
          <p class="text-[11px] text-indigo-950 leading-snug">
            <strong>Optional local fallback:</strong> Copilot works automatically via CareerNexus AI. Only add a personal AI Studio key (<code class="font-mono font-bold">AIza...</code>) for local development fallback.
          </p>
          <div class="flex items-center gap-1.5">
            <input
              type="password"
              [(ngModel)]="apiKeyInput"
              placeholder="AIzaSy..."
              class="flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="button"
              (click)="saveApiKey()"
              class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-semibold text-[11px] shadow-xs cursor-pointer"
            >
              Save Key
            </button>
            <button
              *ngIf="geminiChat.hasApiKey()"
              type="button"
              (click)="removeApiKey()"
              class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 font-semibold text-[11px] cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        <!-- Message Feed -->
        <div #feedContainer class="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 custom-scrollbar min-h-[240px]">
          <!-- Welcome Empty State -->
          <div *ngIf="geminiChat.messages().length === 0" class="animate-fade-in-up bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs space-y-2">
            <div class="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <app-icon name="sparkles" [size]="15" customClass="text-violet-600"></app-icon>
              <span>CareerNexus AI Copilot</span>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed">
              Hi! I'm your CareerNexus AI Copilot. Ask me anything—from coding, debugging, and study concepts to your active stream roadmap, skill gaps, and mock prep.
            </p>
          </div>

          <!-- Chat Messages -->
          <div
            *ngFor="let msg of geminiChat.messages()"
            class="flex flex-col animate-fade-in-up"
            [ngClass]="msg.role === 'user' ? 'items-end' : 'items-start'"
          >
            <div
              class="max-w-[88%] min-w-0 overflow-hidden rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs"
              [ngClass]="
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white rounded-br-sm'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
              "
            >
              <div *ngIf="msg.isFallback" class="mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[9.5px] font-bold">
                Demo Offline Fallback
              </div>
              <div class="space-y-1 break-words" [innerHTML]="formatMessageHtml(msg.text)"></div>
            </div>
          </div>

          <!-- Typing Indicator -->
          <div *ngIf="geminiChat.isGenerating()" class="flex items-start">
            <div class="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-xs flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-violet-600 animate-bounce [animation-delay:120ms]"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce [animation-delay:240ms]"></span>
            </div>
          </div>
        </div>

        <!-- Role-Aware Quick Prompt Chips -->
        <div class="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto custom-scrollbar shrink-0">
          <button
            *ngFor="let chip of quickPrompts()"
            type="button"
            (click)="sendQuickPrompt(chip)"
            [disabled]="geminiChat.isGenerating()"
            class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 text-[11px] font-semibold text-slate-700 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
          >
            {{ chip }}
          </button>
        </div>

        <!-- Input Footer -->
        <div class="p-3 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0">
          <textarea
            rows="1"
            [(ngModel)]="draftPrompt"
            (keydown)="onKeyDown($event)"
            placeholder="Ask anything — coding, study topics, or CareerNexus..."
            class="flex-1 resize-none px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 max-h-24"
          ></textarea>
          <button
            type="button"
            (click)="submitPrompt()"
            [disabled]="!draftPrompt.trim() || geminiChat.isGenerating()"
            class="p-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-40 text-white shadow-sm transition-all duration-150 active:scale-[0.98] shrink-0 cursor-pointer"
            title="Send message"
          >
            <app-icon name="send" [size]="15"></app-icon>
          </button>
        </div>
      </div>

      <!-- Floating Launcher Button -->
      <button
        type="button"
        (click)="toggleDrawer()"
        class="h-12 px-4 rounded-full bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] flex items-center gap-2 cursor-pointer border border-white/25"
        [attr.aria-label]="isOpen() ? 'Close AI Copilot' : 'Open AI Copilot'"
      >
        <span class="relative flex h-2.5 w-2.5">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
        </span>
        <app-icon [name]="isOpen() ? 'x' : 'sparkles'" [size]="17"></app-icon>
        <span class="text-xs font-extrabold tracking-tight hidden sm:inline">AI Copilot</span>
      </button>
    </div>
  `
})
export class AiCopilotWidgetComponent {
  geminiChat = inject(GeminiChatService);
  authService = inject(AuthService);
  private domainService = inject(CareerDomainService);
  private studentService = inject(StudentService);
  private toast = inject(ToastService);

  @ViewChild('feedContainer') private feedContainer?: ElementRef<HTMLDivElement>;

  isOpen = signal(false);
  showKeySettings = signal(false);
  apiKeyInput = '';
  draftPrompt = '';

  contextPill = computed(() => {
    const role = this.authService.activeRole();
    const domain = this.domainService.selectedDomain();
    if (role === 'student' && domain) {
      const pct = this.domainService.getDomainReadinessPct(
        domain,
        this.studentService.currentStudent()?.skills || []
      );
      return `Synced: ${domain.title} · ${pct}% Ready`;
    }
    const label = role.charAt(0).toUpperCase() + role.slice(1);
    return `Synced: ${label} Workspace`;
  });

  quickPrompts = computed(() => {
    const role = this.authService.activeRole();
    switch (role) {
      case 'student':
        return [
          'What must-have skills am I missing?',
          'Ask me 3 mock interview Qs for my stream',
          'Which jobs match my skills?'
        ];
      case 'recruiter':
        return [
          'Summarize active job openings',
          'How should I evaluate top applicants?',
          'Suggest interview focus areas'
        ];
      case 'alumni':
        return [
          'How can I guide mentees effectively?',
          'Summarize active career domains',
          'Suggest mock interview questions'
        ];
      case 'admin':
        return [
          'Summarize active career domains',
          'Which placement drives are active?',
          'How to manage domain roadmaps?'
        ];
      default:
        return ['Summarize my workspace'];
    }
  });

  constructor() {
    effect(() => {
      this.geminiChat.messages();
      this.geminiChat.isGenerating();
      setTimeout(() => this.scrollToBottom(), 40);
    });
  }

  toggleDrawer() {
    this.isOpen.update(v => !v);
    if (this.isOpen()) {
      setTimeout(() => this.scrollToBottom(), 60);
    }
  }

  saveApiKey() {
    const key = this.apiKeyInput.trim();
    if (!key) {
      this.toast.error('Empty Key', 'Please paste a valid Google AI Studio API key.');
      return;
    }
    this.geminiChat.setApiKey(key);
    this.apiKeyInput = '';
    this.showKeySettings.set(false);
    this.toast.success('Local Key Saved', 'Saved as optional browser fallback key for local development.');
  }

  removeApiKey() {
    this.geminiChat.clearApiKey();
    this.showKeySettings.set(false);
    this.toast.info('Local Key Cleared', 'Copilot will use the built-in CareerNexus AI server proxy.');
  }

  sendQuickPrompt(text: string) {
    this.geminiChat.sendMessage(text);
  }

  submitPrompt() {
    const text = this.draftPrompt.trim();
    if (!text) return;
    this.draftPrompt = '';
    this.geminiChat.sendMessage(text);
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submitPrompt();
    }
  }

  private scrollToBottom() {
    const el = this.feedContainer?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }

  formatMessageHtml(text: string): string {
    const escaped = (text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Split on fenced code blocks ```lang\n...\n```
    const segments = escaped.split(/```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g);
    const parts: string[] = [];

    for (let i = 0; i < segments.length; i += 3) {
      const prose = segments[i] || '';
      if (prose) {
        parts.push(this.formatProseBlock(prose));
      }
      if (i + 2 < segments.length) {
        const lang = (segments[i + 1] || '').trim();
        const code = (segments[i + 2] || '').replace(/\n$/, '');
        const langBadge = lang
          ? `<div class="text-[9.5px] uppercase tracking-wider text-slate-400 font-semibold mb-1">${lang}</div>`
          : '';
        parts.push(
          `<pre class="bg-slate-900 text-slate-100 rounded-xl p-2.5 text-[11px] font-mono overflow-x-auto my-1.5 max-w-full">${langBadge}<code>${code}</code></pre>`
        );
      }
    }

    return parts.join('');
  }

  private formatProseBlock(prose: string): string {
    const lines = prose.split(/\r?\n/);
    return lines
      .map(line => {
        const formatted = line
          .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-slate-100 text-slate-900 font-mono text-[11px]">$1</code>')
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>');

        const trimmed = formatted.trim();
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return `<div class="flex items-start gap-1.5 pl-1"><span class="text-blue-600 font-bold shrink-0">•</span><span>${trimmed.slice(2)}</span></div>`;
        }
        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return `<div class="flex items-start gap-1.5 pl-1"><span class="text-blue-600 font-bold shrink-0">${numMatch[1]}</span><span>${numMatch[2]}</span></div>`;
        }
        return formatted ? `<div>${formatted}</div>` : '<div class="h-1"></div>';
      })
      .join('');
  }
}
