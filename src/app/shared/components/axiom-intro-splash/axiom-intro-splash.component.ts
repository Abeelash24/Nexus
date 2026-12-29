import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  signal,
  afterNextRender
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-axiom-intro-splash',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="visible()"
      role="dialog"
      aria-modal="true"
      aria-label="AXIOM Brand Intro"
      class="axiom-splash fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-center overflow-hidden select-none px-4"
      [class.pointer-events-none]="isExiting()"
      [class.splash-fast-exit]="fastExiting()"
      [class.splash-auto-exit]="autoExiting()"
    >
      <!-- Ambient Obsidian/Cobalt Glow Aura (0.0s - 0.5s fade in) -->
      <div class="splash-aura pointer-events-none absolute inset-0"></div>
      <div class="splash-vignette pointer-events-none absolute inset-0"></div>

      <!-- Center Lockup Stage -->
      <div class="splash-stage relative z-10 flex flex-col items-center text-center max-w-full">
        <!-- 3D Transparent AXIOM Mark + Masked Sheen + Upper-Right Star Flare -->
        <div class="splash-mark-wrap relative w-44 sm:w-56 md:w-64 aspect-square flex items-center justify-center">
          <img
            src="assets/images/axiom-3d-mark.png"
            alt="AXIOM Orbital Mark"
            class="w-full h-full object-contain drop-shadow-[0_14px_40px_rgba(6,182,212,0.28)]"
            draggable="false"
          />

          <!-- Specular Sheen Sweep Masked Exclusively to Logo Alpha -->
          <div class="splash-sheen-mask pointer-events-none absolute inset-0 overflow-hidden">
            <div class="splash-sheen-beam"></div>
          </div>

          <!-- Four-Point Cyan/White Star Flare Pulse near Upper-Right Star Tip -->
          <div
            class="splash-star-flare pointer-events-none absolute top-[19.5%] right-[11%] -translate-y-1/2 translate-x-1/2 w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center"
            aria-hidden="true"
          >
            <span class="star-halo"></span>
            <svg viewBox="0 0 64 64" class="w-full h-full drop-shadow-[0_0_12px_rgba(103,232,249,0.95)]" fill="none">
              <path
                d="M32 2 L35.5 28.5 L62 32 L35.5 35.5 L32 62 L28.5 35.5 L2 32 L28.5 28.5 Z"
                fill="url(#axiomStarGrad)"
              />
              <circle cx="32" cy="32" r="4.5" fill="#ffffff" />
              <defs>
                <radialGradient id="axiomStarGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#ffffff" />
                  <stop offset="45%" stop-color="#67e8f9" />
                  <stop offset="100%" stop-color="#06b6d4" stop-opacity="0" />
                </radialGradient>
              </defs>
            </svg>
          </div>
        </div>

        <!-- Wide-Tracked White Crossbar-less ΛXIOM Wordmark -->
        <h1 class="splash-wordmark mt-3 sm:mt-4 font-extrabold text-white leading-none uppercase">
          &#x039B;XIOM
        </h1>

        <!-- Flanked Divider Lines & Italic Tagline -->
        <div class="splash-tagline-row mt-4 sm:mt-5 flex items-center justify-center gap-3 sm:gap-5 w-full max-w-[340px] sm:max-w-[540px]">
          <span class="splash-line-left h-px flex-1 max-w-[72px] sm:max-w-[110px]"></span>
          <p class="splash-tagline italic font-medium tracking-[0.06em] text-xs sm:text-lg text-slate-200 whitespace-nowrap">
            Potential <span class="text-[#06B6D4] font-semibold">Meets</span> Purpose.
          </p>
          <span class="splash-line-right h-px flex-1 max-w-[72px] sm:max-w-[110px]"></span>
        </div>
      </div>

      <!-- Subtle Skip Control -->
      <button
        type="button"
        (click)="skipIntro()"
        aria-label="Skip intro animation"
        class="fixed bottom-6 right-6 z-20 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold tracking-wider uppercase text-slate-300 hover:text-white backdrop-blur-md transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  `,
  styles: [`
    .axiom-splash { background: #000; will-change: opacity; }
    .splash-aura {
      background:
        radial-gradient(circle at 50% 42%, rgba(37, 99, 235, .24), rgba(6, 182, 212, .12) 28%, transparent 64%),
        radial-gradient(circle at 20% 85%, rgba(29, 78, 216, .16), transparent 45%),
        radial-gradient(circle at 82% 18%, rgba(6, 182, 212, .14), transparent 42%);
      opacity: 0;
      animation: fadeIn .5s ease-out forwards;
      will-change: opacity;
    }
    .splash-vignette { background: radial-gradient(circle, transparent 55%, rgba(0, 0, 0, .65)); }
    .splash-stage { will-change: transform, opacity; }
    .splash-mark-wrap {
      opacity: 0;
      transform: scale(.84) translateY(18px);
      animation: markIn 1s cubic-bezier(.16, 1, .3, 1) .25s forwards;
      will-change: transform, opacity;
    }
    .splash-sheen-mask {
      -webkit-mask: url('/assets/images/axiom-3d-mark.png') center / contain no-repeat;
      mask: url('/assets/images/axiom-3d-mark.png') center / contain no-repeat;
    }
    .splash-sheen-beam {
      position: absolute;
      inset: -30%;
      background: linear-gradient(115deg, transparent 36%, rgba(186, 230, 253, .45) 48%, rgba(255, 255, 255, .72) 50%, rgba(6, 182, 212, .35) 52%, transparent 64%);
      opacity: 0;
      transform: translateX(-110%) translateY(-10%);
      animation: sheenSweep .8s cubic-bezier(.22, 1, .36, 1) 1s forwards;
      will-change: transform, opacity;
    }
    .splash-star-flare {
      opacity: 0;
      transform: scale(.25) rotate(-18deg);
      animation: starPeak .8s cubic-bezier(.16, 1, .3, 1) 1.05s forwards, starTwinkle 1.6s ease-in-out 1.85s infinite;
      will-change: transform, opacity;
    }
    .star-halo {
      position: absolute;
      width: 68%;
      height: 68%;
      border-radius: 9999px;
      background: radial-gradient(circle, rgba(165, 243, 252, .85), transparent 72%);
    }
    .splash-wordmark {
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
      font-size: clamp(2.25rem, 6vw, 4rem);
      letter-spacing: .24em;
      padding-left: .24em;
      opacity: 0;
      transform: translateY(12px);
      animation: riseIn .8s cubic-bezier(.16, 1, .3, 1) 1.45s forwards;
      will-change: transform, opacity;
    }
    .splash-line-left, .splash-line-right {
      transform: scaleX(0);
      opacity: 0;
      animation: lineGrow .7s cubic-bezier(.16, 1, .3, 1) 2.05s forwards;
      will-change: transform, opacity;
    }
    .splash-line-left {
      background: linear-gradient(90deg, transparent, rgba(6, 182, 212, .9));
      transform-origin: right center;
    }
    .splash-line-right {
      background: linear-gradient(90deg, rgba(6, 182, 212, .9), transparent);
      transform-origin: left center;
    }
    .splash-tagline {
      font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
      opacity: 0;
      transform: translateY(8px);
      animation: riseIn .7s cubic-bezier(.16, 1, .3, 1) 2.05s forwards;
      will-change: transform, opacity;
    }
    .splash-auto-exit { animation: fadeOut .65s cubic-bezier(.4, 0, .2, 1) forwards; }
    .splash-auto-exit .splash-stage { animation: zoomOut .65s cubic-bezier(.4, 0, .2, 1) forwards; }
    .splash-fast-exit { animation: fadeOut .28s ease-out forwards; }
    .splash-fast-exit .splash-stage { animation: zoomOut .28s ease-out forwards; }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
    @keyframes zoomOut { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(1.03); } }
    @keyframes markIn { from { opacity: 0; transform: scale(.84) translateY(18px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    @keyframes riseIn { to { opacity: 1; transform: translateY(0); } }
    @keyframes lineGrow { to { opacity: 1; transform: scaleX(1); } }
    @keyframes sheenSweep {
      0% { opacity: 0; transform: translateX(-110%) translateY(-10%); }
      20%, 80% { opacity: 1; }
      100% { opacity: 0; transform: translateX(110%) translateY(10%); }
    }
    @keyframes starPeak {
      0% { opacity: 0; transform: scale(.25) rotate(-18deg); }
      55% { opacity: 1; transform: scale(1.22) rotate(0); }
      100% { opacity: .92; transform: scale(.95) rotate(8deg); }
    }
    @keyframes starTwinkle {
      0%, 100% { opacity: .92; transform: scale(.95) rotate(8deg); }
      50% { opacity: .6; transform: scale(.78) rotate(0); }
    }

    @media (prefers-reduced-motion: reduce) {
      .splash-aura, .splash-mark-wrap, .splash-wordmark, .splash-tagline, .splash-line-left, .splash-line-right {
        animation: none !important; opacity: 1 !important; transform: none !important;
      }
      .splash-sheen-beam, .splash-star-flare { animation: none !important; opacity: 0 !important; }
      .splash-auto-exit, .splash-fast-exit { animation: fadeOut .25s ease-out forwards !important; }
    }
  `]
})
export class AxiomIntroSplashComponent implements OnInit, OnDestroy {
  private readonly SESSION_KEY = 'axiom_intro_seen';

  visible = signal(false);
  autoExiting = signal(false);
  fastExiting = signal(false);
  isExiting = signal(false);

  private exitStartTimer: ReturnType<typeof setTimeout> | null = null;
  private unmountTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    afterNextRender(() => {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.remove('axiom-intro-boot');
      }
    });
  }

  ngOnInit(): void {
    if (typeof window === 'undefined') return;

    const forceReplay = new URLSearchParams(window.location.search).get('intro') === '1';
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(this.SESSION_KEY) === '1';
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen && !forceReplay) {
      this.clearBootClass();
      this.visible.set(false);
      return;
    }

    this.visible.set(true);

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      this.exitStartTimer = setTimeout(() => {
        this.beginExit(false, 250);
      }, 200);
      return;
    }

    // Full ~3.4s GPU timeline: exit begins at 2.75s, unmounts cleanly at 3.4s
    this.exitStartTimer = setTimeout(() => {
      this.beginExit(false, 650);
    }, 2750);
  }

  @HostListener('window:keydown.escape')
  onEscapeKey(): void {
    if (this.visible() && !this.isExiting()) {
      this.skipIntro();
    }
  }

  skipIntro(): void {
    if (!this.visible() || this.isExiting()) return;
    this.clearTimers();
    this.beginExit(true, 280);
  }

  private beginExit(fast: boolean, durationMs: number): void {
    this.isExiting.set(true);
    if (fast) {
      this.fastExiting.set(true);
    } else {
      this.autoExiting.set(true);
    }
    this.markSeen();
    this.clearBootClass();

    this.unmountTimer = setTimeout(() => {
      this.visible.set(false);
    }, durationMs);
  }

  private markSeen(): void {
    try {
      sessionStorage.setItem(this.SESSION_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
  }

  private clearBootClass(): void {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('axiom-intro-boot');
    }
  }

  private clearTimers(): void {
    if (this.exitStartTimer) {
      clearTimeout(this.exitStartTimer);
      this.exitStartTimer = null;
    }
    if (this.unmountTimer) {
      clearTimeout(this.unmountTimer);
      this.unmountTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.clearTimers();
    this.clearBootClass();
  }
}
