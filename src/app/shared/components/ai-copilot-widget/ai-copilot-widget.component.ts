import { Component, inject, signal, computed, ViewChild, ElementRef, effect, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { GeminiChatService, CopilotMessage } from '../../../core/services/gemini-chat.service';
import { AuthService } from '../../../core/services/auth.service';
import { CareerDomainService } from '../../../core/services/career-domain.service';
import { StudentService } from '../../../core/services/student.service';
import { IconComponent } from '../../icons/icon.component';

interface MessageBlock {
  id: string;
  type: 'prose' | 'code';
  lang?: string;
  code?: string;
  html?: SafeHtml;
}

@Component({
  selector: 'app-ai-copilot-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div *ngIf="authService.isAuthenticated()" class="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-50 flex flex-col items-end gap-3">
      <!-- Expandable Chat Drawer -->
      <div
        *ngIf="isOpen()"
        class="animate-scale-in w-[calc(100vw-2rem)] sm:w-[420px] max-h-[580px] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <!-- Vibrant Header -->
        <div class="bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-300 animate-pulse shrink-0"></span>
              <h3 class="text-sm font-extrabold tracking-tight truncate">AXIOM AI Copilot</h3>
            </div>
            <div class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-semibold text-white/95 max-w-full truncate">
              {{ contextPill() }}
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              (click)="startNewChat()"
              title="New Chat"
              aria-label="New Chat"
              class="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <app-icon name="plus" [size]="13"></app-icon>
              <span>New Chat</span>
            </button>
            <button
              type="button"
              (click)="isOpen.set(false)"
              title="Close Copilot"
              aria-label="Close Copilot"
              class="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <app-icon name="x" [size]="16"></app-icon>
            </button>
          </div>
        </div>

        <!-- Message Feed -->
        <div #feedContainer class="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 custom-scrollbar min-h-[260px]">
          <!-- Welcome Empty State -->
          <div
            *ngIf="geminiChat.messages().length === 0 && !geminiChat.lastError()"
            class="animate-fade-in-up bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs space-y-2"
          >
            <div class="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <app-icon name="sparkles" [size]="15" customClass="text-violet-600"></app-icon>
              <span>AXIOM AI Copilot</span>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed">
              Hi! I'm your AXIOM AI Copilot. Ask me anything—whether you want help with coding, study topics, writing, everyday questions, or your AXIOM roadmap and drives.
            </p>
          </div>

          <!-- Chat Messages -->
          <ng-container *ngFor="let msg of geminiChat.messages(); trackBy: trackMessage">
            <div
              *ngIf="msg.text.length > 0"
              class="flex flex-col animate-fade-in-up"
              [ngClass]="msg.role === 'user' ? 'items-end' : 'items-start'"
            >
              <div
                class="max-w-[90%] min-w-0 overflow-hidden rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs"
                [ngClass]="
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                "
              >
                <div class="space-y-1.5 break-words">
                  <ng-container *ngFor="let block of getMessageBlocks(msg); trackBy: trackBlock">
                    <!-- Dark Formatted Code Block with Copy Button -->
                    <div
                      *ngIf="block.type === 'code'"
                      class="rounded-xl overflow-hidden bg-slate-900 text-slate-100 border border-slate-800 my-1.5 shadow-xs"
                    >
                      <div class="flex items-center justify-between px-3 py-1.5 bg-slate-800/95 border-b border-slate-700/80 text-[10px] font-mono text-slate-300">
                        <span class="uppercase tracking-wider font-semibold text-slate-300">{{ block.lang || 'code' }}</span>
                        <button
                          type="button"
                          (click)="copyCodeBlock(block.id, block.code || '')"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700/80 hover:bg-slate-600 text-slate-100 font-sans text-[10px] font-semibold transition-colors cursor-pointer"
                        >
                          <app-icon
                            [name]="copiedBlockId() === block.id ? 'check' : 'copy'"
                            [size]="11"
                            [customClass]="copiedBlockId() === block.id ? 'text-emerald-400' : 'text-slate-300'"
                          ></app-icon>
                          <span>{{ copiedBlockId() === block.id ? 'Copied!' : 'Copy' }}</span>
                        </button>
                      </div>
                      <pre class="p-3 text-[11px] font-mono overflow-x-auto leading-relaxed"><code>{{ block.code }}</code></pre>
                    </div>

                    <!-- Formatted Prose Block -->
                    <div
                      *ngIf="block.type === 'prose' && block.html"
                      class="space-y-1 break-words"
                      [innerHTML]="block.html"
                    ></div>
                  </ng-container>

                  <!-- Live Streaming Cursor -->
                  <span
                    *ngIf="msg.isStreaming"
                    class="inline-block w-1.5 h-3.5 align-middle bg-blue-600 animate-pulse rounded-xs"
                  ></span>
                </div>
              </div>
            </div>
          </ng-container>

          <!-- Waiting for First Token Indicator -->
          <div *ngIf="geminiChat.isGenerating() && !geminiChat.isStreamingText()" class="flex items-start">
            <div class="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-xs flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-violet-600 animate-bounce [animation-delay:120ms]"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce [animation-delay:240ms]"></span>
            </div>
          </div>

          <!-- Production Error Card with Retry -->
          <div
            *ngIf="geminiChat.lastError()"
            class="animate-fade-in-up bg-rose-50 border border-rose-200 rounded-xl p-3 shadow-xs flex items-start justify-between gap-3"
          >
            <div class="flex items-start gap-2 min-w-0">
              <app-icon name="alert-circle" [size]="15" customClass="text-rose-600 shrink-0 mt-0.5"></app-icon>
              <p class="text-[11.5px] text-rose-900 leading-snug break-words">
                {{ geminiChat.lastError() }}
              </p>
            </div>
            <button
              *ngIf="geminiChat.canRetry()"
              type="button"
              (click)="geminiChat.retryLastPrompt()"
              class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold shrink-0 transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>

        <!-- Balanced Quick Prompt Chips -->
        <div class="px-3 pt-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar shrink-0">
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
            [disabled]="geminiChat.isGenerating()"
            placeholder="Ask anything — coding, study topics, or AXIOM..."
            class="flex-1 resize-none px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 max-h-24 disabled:opacity-60"
          ></textarea>

          <!-- Stop Generating Button (Visible while streaming) -->
          <button
            *ngIf="geminiChat.isGenerating()"
            type="button"
            (click)="geminiChat.stopStreaming()"
            title="Stop Generating"
            aria-label="Stop Generating"
            class="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="4" y="4" width="16" height="16" rx="2.5"></rect>
            </svg>
            <span>Stop Generating</span>
          </button>

          <!-- Send Button -->
          <button
            *ngIf="!geminiChat.isGenerating()"
            type="button"
            (click)="submitPrompt()"
            [disabled]="!draftPrompt.trim()"
            class="p-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-40 text-white shadow-sm transition-all duration-150 active:scale-[0.98] shrink-0 cursor-pointer"
            title="Send message"
            aria-label="Send message"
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
export class AiCopilotWidgetComponent implements OnDestroy {
  geminiChat = inject(GeminiChatService);
  authService = inject(AuthService);
  private domainService = inject(CareerDomainService);
  private studentService = inject(StudentService);
  private sanitizer = inject(DomSanitizer);

  @ViewChild('feedContainer') private feedContainer?: ElementRef<HTMLDivElement>;

  isOpen = signal(false);
  copiedBlockId = signal<string | null>(null);
  draftPrompt = '';

  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;
  private scrollTimers = new Set<ReturnType<typeof setTimeout>>();
  private blockCache = new Map<string, { signature: string; blocks: MessageBlock[] }>();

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
          'Explain a concept simply',
          'Help me debug or write code',
          'What must-have skills am I missing?',
          'Quiz me for my interview prep',
          'Which placement drives match my skills?'
        ];
      case 'recruiter':
        return [
          'Explain a concept simply',
          'Help me debug or write code',
          'Summarize active placement drives',
          'How should I evaluate top applicants?'
        ];
      case 'alumni':
        return [
          'Explain a concept simply',
          'Help me debug or write code',
          'How can I guide mentees effectively?',
          'Quiz me for my interview prep'
        ];
      case 'admin':
        return [
          'Explain a concept simply',
          'Help me debug or write code',
          'Summarize active career domains',
          'Which placement drives are open right now?'
        ];
      default:
        return [
          'Explain a concept simply',
          'Help me debug or write code',
          'Summarize my workspace'
        ];
    }
  });

  constructor() {
    effect(() => {
      this.geminiChat.messages();
      this.geminiChat.isGenerating();
      this.geminiChat.lastError();
      this.scheduleScrollToBottom(40);
    });
  }

  ngOnDestroy(): void {
    if (this.copyResetTimer) {
      clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
    for (const t of this.scrollTimers) {
      clearTimeout(t);
    }
    this.scrollTimers.clear();
  }

  private scheduleScrollToBottom(delayMs: number): void {
    const timer = setTimeout(() => {
      this.scrollTimers.delete(timer);
      this.scrollToBottom();
    }, delayMs);
    this.scrollTimers.add(timer);
  }

  toggleDrawer() {
    this.isOpen.update(v => !v);
    if (this.isOpen()) {
      this.scheduleScrollToBottom(60);
    }
  }

  startNewChat() {
    this.blockCache.clear();
    this.geminiChat.clearChat();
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

  trackMessage(_index: number, msg: CopilotMessage): string {
    return msg.id;
  }

  trackBlock(_index: number, block: MessageBlock): string {
    return block.id;
  }

  async copyCodeBlock(blockId: string, code: string): Promise<void> {
    if (!code) return;
    let copied = false;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(code);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = code;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      this.copiedBlockId.set(blockId);
      if (this.copyResetTimer) {
        clearTimeout(this.copyResetTimer);
      }
      this.copyResetTimer = setTimeout(() => {
        if (this.copiedBlockId() === blockId) {
          this.copiedBlockId.set(null);
        }
      }, 2000);
    }
  }

  getMessageBlocks(msg: CopilotMessage): MessageBlock[] {
    const signature = `${msg.role}:${msg.text.length}:${msg.isStreaming ? 1 : 0}`;
    const cached = this.blockCache.get(msg.id);
    if (cached && cached.signature === signature) {
      return cached.blocks;
    }

    const blocks = this.parseMarkdownBlocks(msg.id, msg.text || '', msg.role === 'user');
    if (this.blockCache.size > 100) {
      this.blockCache.clear();
    }
    this.blockCache.set(msg.id, { signature, blocks });
    return blocks;
  }

  private parseMarkdownBlocks(msgId: string, text: string, isUser: boolean): MessageBlock[] {
    const lines = text.split(/\r?\n/);
    const blocks: MessageBlock[] = [];
    let proseLines: string[] = [];
    let codeLines: string[] = [];
    let inCode = false;
    let codeLang = '';
    let blockIdx = 0;

    const flushProse = () => {
      if (proseLines.length === 0) return;
      const html = this.formatProseHtml(proseLines.join('\n'), isUser);
      blocks.push({
        id: `${msgId}-p-${blockIdx++}`,
        type: 'prose',
        html
      });
      proseLines = [];
    };

    const flushCode = () => {
      blocks.push({
        id: `${msgId}-c-${blockIdx++}`,
        type: 'code',
        lang: codeLang || 'code',
        code: codeLines.join('\n')
      });
      codeLines = [];
      codeLang = '';
    };

    for (const line of lines) {
      const fenceMatch = line.match(/^\s*```([a-zA-Z0-9_+#.-]*)\s*$/);
      if (fenceMatch) {
        if (!inCode) {
          flushProse();
          inCode = true;
          codeLang = fenceMatch[1] || '';
        } else {
          flushCode();
          inCode = false;
        }
        continue;
      }

      if (inCode) {
        codeLines.push(line);
      } else {
        proseLines.push(line);
      }
    }

    if (inCode) {
      flushCode();
    }
    flushProse();

    return blocks;
  }

  private formatProseHtml(prose: string, isUser: boolean): SafeHtml {
    const escaped = prose
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const lines = escaped.split(/\r?\n/);
    const headingClass = isUser ? 'font-bold text-white pt-1' : 'font-bold text-slate-900 pt-1';
    const markerClass = isUser ? 'text-cyan-200 font-bold shrink-0' : 'text-blue-600 font-bold shrink-0';
    const inlineCodeClass = isUser
      ? 'px-1 py-0.5 rounded bg-white/20 text-white font-mono text-[11px]'
      : 'px-1 py-0.5 rounded bg-slate-100 text-slate-900 font-mono text-[11px]';

    const html = lines
      .map(line => {
        const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
        if (headingMatch) {
          return `<div class="${headingClass}">${this.applyInlineFormatting(headingMatch[2], inlineCodeClass)}</div>`;
        }

        const formatted = this.applyInlineFormatting(line, inlineCodeClass);
        const trimmed = formatted.trim();

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return `<div class="flex items-start gap-1.5 pl-1"><span class="${markerClass}">•</span><span>${trimmed.slice(2)}</span></div>`;
        }

        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return `<div class="flex items-start gap-1.5 pl-1"><span class="${markerClass}">${numMatch[1]}</span><span>${numMatch[2]}</span></div>`;
        }

        return formatted ? `<div>${formatted}</div>` : '<div class="h-1"></div>';
      })
      .join('');

    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private applyInlineFormatting(line: string, inlineCodeClass: string): string {
    return line
      .replace(
        /`([^`]+)`/g,
        `<code class="${inlineCodeClass}">$1</code>`
      )
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  }

  private scrollToBottom() {
    const el = this.feedContainer?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }
}
