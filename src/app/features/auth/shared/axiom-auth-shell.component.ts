import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  ElementRef,
  inject,
  signal,
  SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

interface MicroStar {
  left: string;
  top: string;
  sizePx: number;
  dur: string;
  delay: string;
}

@Component({
  selector: 'app-axiom-auth-shell',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div
      class="axiom-auth-stage min-h-[100dvh] bg-[#020617] relative overflow-x-hidden flex flex-col items-center p-4 sm:p-6 z-10 select-none"
    >
      <!-- Ambient Background Layers (Strictly non-interactive, clipped to viewport) -->
      <div class="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <!-- Layer 1: Volumetric Radial Glow Orbs -->
        <div
          class="absolute inset-0 transition-transform duration-300 ease-out"
          style="transform: translate3d(calc(var(--px, 0px) * 0.65), calc(var(--py, 0px) * 0.65), 0)"
        >
          <div
            class="axiom-aura-a absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-blue-700/22 blur-[115px]"
          ></div>
          <div
            class="axiom-aura-b absolute -bottom-28 -right-24 w-[500px] h-[500px] rounded-full bg-cyan-500/18 blur-[125px]"
          ></div>
          <div
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-indigo-600/12 blur-[130px]"
          ></div>
        </div>

        <!-- Layer 2: 3D-Tilted Concentric Orbital Arcs + Orbiting Pulse Nodes -->
        <div
          class="absolute inset-0 flex items-center justify-center"
          style="transform: translate3d(var(--px, 0px), var(--py, 0px), 0)"
        >
          <!-- Orbital Plane 1 (Wide tilted outer cyan-cobalt arc) -->
          <div
            class="absolute w-[820px] h-[820px] sm:w-[1060px] sm:h-[1060px] flex items-center justify-center"
            style="transform: perspective(1000px) rotateX(65deg) rotateZ(-18deg)"
          >
            <svg viewBox="0 0 1000 1000" class="axiom-orbit-ring-wide w-full h-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="axiomOrbitGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.45" />
                  <stop offset="45%" stop-color="#3b82f6" stop-opacity="0.22" />
                  <stop offset="100%" stop-color="#06b6d4" stop-opacity="0.06" />
                </linearGradient>
              </defs>
              <circle cx="500" cy="500" r="460" stroke="url(#axiomOrbitGrad1)" stroke-width="2" />
              <circle cx="500" cy="500" r="460" stroke="#38bdf8" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="10 18" />
              <circle cx="960" cy="500" r="6" fill="#67e8f9" fill-opacity="0.92" />
              <circle cx="960" cy="500" r="16" fill="#06b6d4" fill-opacity="0.25" />
            </svg>
          </div>

          <!-- Orbital Plane 2 (Counter-tilted middle orbital ring) -->
          <div
            class="absolute w-[660px] h-[660px] sm:w-[860px] sm:h-[860px] flex items-center justify-center"
            style="transform: perspective(1000px) rotateX(62deg) rotateZ(24deg)"
          >
            <svg viewBox="0 0 1000 1000" class="axiom-orbit-ring-med w-full h-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="axiomOrbitGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38" />
                  <stop offset="55%" stop-color="#6366f1" stop-opacity="0.18" />
                  <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.05" />
                </linearGradient>
              </defs>
              <circle cx="500" cy="500" r="430" stroke="url(#axiomOrbitGrad2)" stroke-width="1.8" />
              <circle cx="70" cy="500" r="5.5" fill="#93c5fd" fill-opacity="0.9" />
              <circle cx="70" cy="500" r="14" fill="#3b82f6" fill-opacity="0.26" />
            </svg>
          </div>

          <!-- Orbital Plane 3 (Inner subtle halo arc) -->
          <div
            class="absolute w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] flex items-center justify-center"
            style="transform: perspective(1000px) rotateX(68deg) rotateZ(-6deg)"
          >
            <svg viewBox="0 0 1000 1000" class="axiom-orbit-ring-slow w-full h-full overflow-visible" fill="none">
              <circle cx="500" cy="500" r="410" stroke="#22d3ee" stroke-opacity="0.2" stroke-width="1.5" />
              <circle cx="500" cy="90" r="4.5" fill="#a5f3fc" fill-opacity="0.95" />
              <circle cx="500" cy="90" r="12" fill="#22d3ee" fill-opacity="0.24" />
            </svg>
          </div>
        </div>

        <!-- Layer 3: Twinkling Micro-Starfield (Outer margins) -->
        <div
          class="absolute inset-0"
          style="transform: translate3d(calc(var(--px, 0px) * 1.25), calc(var(--py, 0px) * 1.25), 0)"
        >
          <span
            *ngFor="let star of stars"
            class="axiom-micro-star absolute rounded-full bg-cyan-200/80"
            [style.left]="star.left"
            [style.top]="star.top"
            [style.width.px]="star.sizePx"
            [style.height.px]="star.sizePx"
            [style.--twinkle-dur]="star.dur"
            [style.--twinkle-delay]="star.delay"
          ></span>
        </div>
      </div>

      <!-- Centered Frosted Glass Auth Card -->
      <main
        class="axiom-auth-card relative z-20 w-full my-auto rounded-3xl transition-all"
        [ngClass]="compact ? 'max-w-[500px] px-5 py-5 sm:px-7 sm:py-6' : 'max-w-[430px] p-6 sm:p-8'"
      >
        <!-- Subtle Specular Top Rim Shimmer -->
        <div class="axiom-card-rim-shimmer" aria-hidden="true"></div>

        <!-- Brand Lockup Header -->
        <div
          class="flex flex-col items-center text-center"
          [ngClass]="compact ? 'mb-4' : 'mb-6'"
        >
          <!-- Floating Transparent 3D Mark + Upper-Right Star Glint -->
          <div
            class="axiom-emblem-float relative flex items-center justify-center shrink-0"
            [ngClass]="compact ? 'w-14 h-14' : 'w-20 h-20'"
          >
            <img
              src="assets/images/axiom-3d-mark.png"
              alt="AXIOM"
              class="w-full h-full object-contain drop-shadow-[0_8px_22px_rgba(6,182,212,0.38)]"
              draggable="false"
            />
            <span
              class="axiom-star-glint pointer-events-none absolute top-[18%] right-[10%] -translate-y-1/2 translate-x-1/2 w-5 h-5"
              aria-hidden="true"
            >
              <svg viewBox="0 0 32 32" class="w-full h-full drop-shadow-[0_0_6px_rgba(165,243,252,0.95)]" fill="none">
                <path
                  d="M16 1 L18 14 L31 16 L18 18 L16 31 L14 18 L1 16 L14 14 Z"
                  fill="#a5f3fc"
                />
                <circle cx="16" cy="16" r="2.2" fill="#ffffff" />
              </svg>
            </span>
          </div>

          <!-- Wordmark & Tagline -->
          <h1
            class="font-extrabold tracking-[0.22em] text-white uppercase leading-none pl-[0.22em]"
            [ngClass]="compact ? 'text-lg sm:text-xl mt-2' : 'text-xl sm:text-2xl mt-2.5'"
          >
            AXIOM
          </h1>
          <p
            class="italic text-slate-300/90 tracking-wide mt-1"
            [ngClass]="compact ? 'text-[11px]' : 'text-xs'"
          >
            Potential <span class="text-cyan-400 font-medium">Meets</span> Purpose.
          </p>
        </div>

        <!-- Segmented Pill Switcher (Sign In / Create Account) -->
        <nav
          aria-label="Authentication mode"
          class="bg-slate-950/65 border border-white/10 rounded-full p-1 relative grid grid-cols-2"
          [ngClass]="compact ? 'mb-4' : 'mb-5'"
        >
          <div
            class="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full border border-cyan-400/40 bg-gradient-to-r from-cyan-500/25 to-blue-600/30 shadow-[0_0_16px_rgba(6,182,212,0.28)] transition-transform duration-200 ease-out pointer-events-none"
            [class.translate-x-full]="visualTab() === 'register'"
            aria-hidden="true"
          ></div>

          <a
            routerLink="/login"
            (click)="onSwitchTab($event, 'login')"
            [attr.aria-current]="activeTab === 'login' ? 'page' : null"
            class="relative z-10 py-1.5 text-center text-xs font-semibold rounded-full transition-colors duration-150 cursor-pointer"
            [ngClass]="visualTab() === 'login' ? 'text-white' : 'text-slate-400 hover:text-slate-200'"
          >
            Sign In
          </a>

          <a
            routerLink="/register"
            (click)="onSwitchTab($event, 'register')"
            [attr.aria-current]="activeTab === 'register' ? 'page' : null"
            class="relative z-10 py-1.5 text-center text-xs font-semibold rounded-full transition-colors duration-150 cursor-pointer"
            [ngClass]="visualTab() === 'register' ? 'text-white' : 'text-slate-400 hover:text-slate-200'"
          >
            Create Account
          </a>
        </nav>

        <!-- Projected Auth Form Body -->
        <ng-content></ng-content>
      </main>
    </div>
  `
})
export class AxiomAuthShellComponent implements OnInit, OnChanges, OnDestroy {
  private router = inject(Router);
  private hostRef = inject(ElementRef<HTMLElement>);

  @Input() activeTab: 'login' | 'register' = 'login';
  @Input() compact = false;

  visualTab = signal<'login' | 'register'>('login');

  private switchTimer: ReturnType<typeof setTimeout> | null = null;
  private rafId: number | null = null;
  private pendingX = 0;
  private pendingY = 0;
  private pointerListenerAttached = false;

  // Deterministic ~24 twinkling stars placed around outer margins away from the centered glass card
  readonly stars: MicroStar[] = [
    { left: '5%', top: '8%', sizePx: 2, dur: '3.6s', delay: '0.2s' },
    { left: '14%', top: '16%', sizePx: 1.5, dur: '5.1s', delay: '1.1s' },
    { left: '22%', top: '7%', sizePx: 2, dur: '4.4s', delay: '0.7s' },
    { left: '8%', top: '34%', sizePx: 1.5, dur: '6.2s', delay: '2.0s' },
    { left: '11%', top: '58%', sizePx: 2, dur: '4.8s', delay: '0.5s' },
    { left: '6%', top: '78%', sizePx: 2.5, dur: '5.5s', delay: '1.4s' },
    { left: '18%', top: '88%', sizePx: 1.5, dur: '3.9s', delay: '2.3s' },
    { left: '27%', top: '92%', sizePx: 2, dur: '6.6s', delay: '0.9s' },
    { left: '78%', top: '6%', sizePx: 2, dur: '4.2s', delay: '0.4s' },
    { left: '89%', top: '12%', sizePx: 2.5, dur: '5.8s', delay: '1.8s' },
    { left: '94%', top: '26%', sizePx: 1.5, dur: '3.4s', delay: '0.6s' },
    { left: '85%', top: '39%', sizePx: 2, dur: '6.1s', delay: '2.4s' },
    { left: '92%', top: '54%', sizePx: 2, dur: '4.7s', delay: '1.2s' },
    { left: '88%', top: '74%', sizePx: 1.5, dur: '5.3s', delay: '0.3s' },
    { left: '95%', top: '86%', sizePx: 2.5, dur: '4.1s', delay: '1.9s' },
    { left: '74%', top: '91%', sizePx: 1.5, dur: '6.8s', delay: '2.7s' },
    { left: '4%', top: '22%', sizePx: 1.5, dur: '5.9s', delay: '1.5s' },
    { left: '19%', top: '25%', sizePx: 1.5, dur: '4.0s', delay: '2.8s' },
    { left: '81%', top: '21%', sizePx: 1.5, dur: '5.0s', delay: '0.8s' },
    { left: '16%', top: '69%', sizePx: 2, dur: '3.7s', delay: '1.6s' },
    { left: '83%', top: '66%', sizePx: 2, dur: '4.9s', delay: '2.1s' },
    { left: '36%', top: '4%', sizePx: 1.5, dur: '6.4s', delay: '1.0s' },
    { left: '64%', top: '5%', sizePx: 2, dur: '5.2s', delay: '2.5s' },
    { left: '48%', top: '95%', sizePx: 1.5, dur: '4.5s', delay: '1.3s' }
  ];

  private onPointerMove = (event: PointerEvent) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const nx = (event.clientX / w - 0.5) * 2; // -1 to +1
    const ny = (event.clientY / h - 0.5) * 2;
    this.pendingX = Math.max(-14, Math.min(14, -nx * 14));
    this.pendingY = Math.max(-14, Math.min(14, -ny * 14));

    if (this.rafId === null) {
      this.rafId = window.requestAnimationFrame(() => {
        const el = this.hostRef.nativeElement;
        if (el) {
          el.style.setProperty('--px', `${this.pendingX.toFixed(1)}px`);
          el.style.setProperty('--py', `${this.pendingY.toFixed(1)}px`);
        }
        this.rafId = null;
      });
    }
  };

  ngOnInit(): void {
    this.visualTab.set(this.activeTab);
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (finePointer && !reducedMotion) {
      window.addEventListener('pointermove', this.onPointerMove, { passive: true });
      this.pointerListenerAttached = true;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeTab']) {
      this.visualTab.set(this.activeTab);
    }
  }

  onSwitchTab(event: MouseEvent, target: 'login' | 'register'): void {
    if (target === this.activeTab) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    this.visualTab.set(target);

    if (this.switchTimer) {
      clearTimeout(this.switchTimer);
      this.switchTimer = null;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const route = target === 'login' ? '/login' : '/register';
    if (reducedMotion) {
      this.router.navigateByUrl(route);
      return;
    }

    this.switchTimer = setTimeout(() => {
      this.router.navigateByUrl(route);
    }, 140);
  }

  ngOnDestroy(): void {
    if (this.switchTimer) {
      clearTimeout(this.switchTimer);
      this.switchTimer = null;
    }
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.pointerListenerAttached && typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this.onPointerMove);
      this.pointerListenerAttached = false;
    }
  }
}
