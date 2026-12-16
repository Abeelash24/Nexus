import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CareerDomainService } from '../../../core/services/career-domain.service';
import { CareerService } from '../../../core/services/career.service';
import { StudentService } from '../../../core/services/student.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  CareerDomain,
  MockQuestion,
  SkillCategory
} from '../../../core/models/career-domain.model';
import { IconComponent } from '../../../shared/icons/icon.component';

type DomainCareerTab = 'roadmap' | 'skills' | 'mock_prep' | 'projects';

@Component({
  selector: 'app-career-hub',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6 animate-fade-in-up pb-12">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex flex-wrap items-center gap-2.5">
            <span>Career Acceleration & Domain Hub</span>
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
              Domain-Focused Prep
            </span>
          </h1>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            Select your target career stream to unlock a tailored roadmap, live skill-gap tracker, mock interview bank, and capstone projects.
          </p>
        </div>
      </div>

      <!-- ========================================================================= -->
      <!-- STREAM SELECTOR GRID (SHOWN WHEN NO DOMAIN SELECTED OR SWITCHING) -->
      <!-- ========================================================================= -->
      <ng-container *ngIf="!selectedDomain() || isSwitchingStream()">
        <div class="bg-white rounded-3xl p-4 sm:p-6 lg:p-8 border border-slate-200/80 shadow-xs space-y-6">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">Choose Your Target Career Stream</h2>
              <p class="text-xs text-slate-500 mt-0.5">
                {{ domainService.activeDomains().length }} active domains available. Your roadmap, skills, and mock prep adapt immediately.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <div class="relative flex-1 sm:w-56">
                <app-icon name="search" [size]="14" customClass="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></app-icon>
                <input
                  type="text"
                  [ngModel]="pickerSearch()"
                  (ngModelChange)="pickerSearch.set($event)"
                  placeholder="Search streams..."
                  class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <button
                *ngIf="selectedDomain() && isSwitchingStream()"
                type="button"
                (click)="isSwitchingStream.set(false)"
                class="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Keep Current
              </button>
            </div>
          </div>

          <!-- Category Filter Pills -->
          <div class="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
            <button
              type="button"
              (click)="pickerCategory.set('All')"
              class="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border"
              [ngClass]="pickerCategory() === 'All' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'"
            >
              All Streams ({{ domainService.activeDomains().length }})
            </button>
            <button
              *ngFor="let cat of pickerCategories()"
              type="button"
              (click)="pickerCategory.set(cat)"
              class="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border"
              [ngClass]="pickerCategory() === cat ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'"
            >
              {{ cat }}
            </button>
          </div>

          <!-- Domain Cards Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div
              *ngFor="let dom of filteredPickerDomains()"
              (click)="chooseDomain(dom)"
              class="p-5 rounded-xl border border-slate-200 hover:border-blue-400 bg-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between gap-4 group"
              [ngClass]="selectedDomain()?.id === dom.id ? 'ring-2 ring-blue-600 border-blue-600 bg-blue-50/20' : ''"
            >
              <div class="space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200">
                    {{ dom.category }}
                  </span>
                  <span class="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {{ dom.avgCtcRange }}
                  </span>
                </div>

                <h3 class="text-base font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  {{ dom.title }}
                </h3>
                <p class="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {{ dom.tagline }}
                </p>

                <div class="flex flex-wrap gap-1.5 pt-1">
                  <span
                    *ngFor="let role of dom.targetRoles.slice(0, 3)"
                    class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-600"
                  >
                    {{ role }}
                  </span>
                </div>
              </div>

              <div class="pt-3 border-t border-slate-200/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>{{ dom.roadmapPhases.length }} Phases • {{ dom.skills.length }} Skills • {{ dom.mockPrep.interviewQuestions.length }} Q&As</span>
                <span class="font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                  Select
                  <app-icon name="chevron-right" [size]="13"></app-icon>
                </span>
              </div>
            </div>
          </div>
        </div>
      </ng-container>

      <!-- ========================================================================= -->
      <!-- ACTIVE STREAM BANNER & 4 DOMAIN-LOCKED TABS -->
      <!-- ========================================================================= -->
      <ng-container *ngIf="selectedDomain() as domain">
        <ng-container *ngIf="!isSwitchingStream()">
          <!-- Active Stream Banner -->
          <div class="bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 text-white rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xl shadow-blue-500/20 border border-white/20 relative overflow-hidden">
            <div class="absolute right-0 top-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

            <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div class="space-y-3 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-cyan-400/25 text-white border border-cyan-200/40 backdrop-blur-md flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-cyan-300 animate-pulse"></span>
                    Active Career Stream
                  </span>
                  <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/15 text-white border border-white/25 backdrop-blur-md">
                    {{ domain.category }}
                  </span>
                  <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-400/25 text-white border border-emerald-200/40 backdrop-blur-md">
                    Avg CTC: {{ domain.avgCtcRange }}
                  </span>
                </div>

                <h2 class="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight break-words">
                  {{ domain.title }}
                </h2>

                <div class="flex flex-wrap gap-1.5">
                  <span
                    *ngFor="let role of domain.targetRoles"
                    class="px-2.5 py-1 rounded-lg bg-white/15 border border-white/25 text-[11px] font-semibold text-white backdrop-blur-xs"
                  >
                    {{ role }}
                  </span>
                </div>
              </div>

              <!-- Live Skill Readiness % + Switch Stream -->
              <div class="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
                <div class="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/25 min-w-[220px]">
                  <div class="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span class="text-white/90">Skill Readiness</span>
                    <span class="text-cyan-200 text-sm font-extrabold">{{ readinessPct() }}%</span>
                  </div>
                  <div class="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                    <div
                      class="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full transition-all duration-700 ease-out"
                      [style.width.%]="readinessPct()"
                    ></div>
                  </div>
                  <p class="text-[10px] text-white/80 mt-1.5">
                    Check off skills below or sync from your resume
                  </p>
                </div>

                <button
                  type="button"
                  (click)="isSwitchingStream.set(true)"
                  class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-medium text-xs shadow-sm border border-white/30 transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <app-icon name="layers" [size]="14"></app-icon>
                  <span>Switch Stream</span>
                </button>
              </div>
            </div>
          </div>

          <!-- 4 Domain-Locked Tabs -->
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs custom-scrollbar">
            <button
              type="button"
              (click)="activeTab.set('roadmap')"
              class="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer"
              [ngClass]="activeTab() === 'roadmap' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'"
            >
              <app-icon name="map" [size]="15"></app-icon>
              <span>1. Guided Roadmap</span>
            </button>

            <button
              type="button"
              (click)="activeTab.set('skills')"
              class="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer"
              [ngClass]="activeTab() === 'skills' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'"
            >
              <app-icon name="check-circle" [size]="15"></app-icon>
              <span>2. Skills & Gap Tracker</span>
            </button>

            <button
              type="button"
              (click)="activeTab.set('mock_prep')"
              class="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer"
              [ngClass]="activeTab() === 'mock_prep' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'"
            >
              <app-icon name="video" [size]="15"></app-icon>
              <span>3. Domain Mock Preparation</span>
            </button>

            <button
              type="button"
              (click)="activeTab.set('projects')"
              class="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer"
              [ngClass]="activeTab() === 'projects' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'"
            >
              <app-icon name="award" [size]="15"></app-icon>
              <span>4. Projects & Certifications</span>
            </button>
          </div>

          <!-- ========================================================================= -->
          <!-- TAB 1: GUIDED ROADMAP -->
          <!-- ========================================================================= -->
          <div *ngIf="activeTab() === 'roadmap'" class="animate-fade-in-up bg-white rounded-xl p-4 sm:p-6 lg:p-8 border border-slate-200 shadow-sm space-y-6">
            <div class="pb-4 border-b border-slate-100">
              <span class="text-[11px] font-bold uppercase tracking-wider text-violet-700">Structured Learning Path</span>
              <h3 class="text-lg font-extrabold text-slate-900 mt-0.5">{{ domain.title }} Roadmap</h3>
              <p class="text-xs text-slate-600 mt-0.5">{{ domain.tagline }}</p>
            </div>

            <div class="space-y-4">
              <div
                *ngFor="let phase of domain.roadmapPhases; let i = index"
                class="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md"
              >
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    <span class="w-7 h-7 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                      {{ i + 1 }}
                    </span>
                    <h4 class="text-sm sm:text-base font-extrabold text-slate-900">{{ phase.title }}</h4>
                  </div>
                  <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200 self-start sm:self-auto flex items-center gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
                    {{ phase.duration }}
                  </span>
                </div>

                <div class="flex flex-wrap gap-2">
                  <span
                    *ngFor="let topic of phase.topics"
                    class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700"
                  >
                    {{ topic }}
                  </span>
                </div>

                <div *ngIf="phase.deliverable" class="pt-2 border-t border-slate-200/70 text-xs text-slate-700 flex items-start gap-2">
                  <app-icon name="check-circle" [size]="15" customClass="text-emerald-600 shrink-0 mt-0.5"></app-icon>
                  <span><strong class="text-slate-900">Phase Deliverable:</strong> {{ phase.deliverable }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- ========================================================================= -->
          <!-- TAB 2: SKILLS & GAP TRACKER -->
          <!-- ========================================================================= -->
          <div *ngIf="activeTab() === 'skills'" class="animate-fade-in-up bg-white rounded-xl p-4 sm:p-6 lg:p-8 border border-slate-200 shadow-sm space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 class="text-lg font-extrabold text-slate-900">Interactive Skill & Gap Checklist</h3>
                <p class="text-xs text-slate-600 mt-0.5">
                  Toggle skills you have mastered. Your readiness bar updates in real time.
                </p>
              </div>
              <span class="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold self-start sm:self-auto">
                {{ readinessPct() }}% Stream Ready
              </span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div
                *ngFor="let category of skillCategories"
                class="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
              >
                <div class="flex items-center justify-between border-b border-slate-200/70 pb-2">
                  <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">{{ category }}</h4>
                  <span class="text-[11px] font-bold text-slate-500">{{ getSkillsByCategory(domain, category).length }}</span>
                </div>

                <div class="space-y-2">
                  <label
                    *ngFor="let sk of getSkillsByCategory(domain, category)"
                    class="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 cursor-pointer transition-all duration-150"
                  >
                    <input
                      type="checkbox"
                      [checked]="isSkillChecked(domain.id, sk.name)"
                      (change)="toggleSkill(domain.id, sk.name)"
                      class="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 shrink-0"
                    />
                    <div class="min-w-0 flex-1">
                      <div class="text-xs font-bold text-slate-800" [class.line-through]="isSkillChecked(domain.id, sk.name)" [class.text-slate-400]="isSkillChecked(domain.id, sk.name)">
                        {{ sk.name }}
                      </div>
                      <span
                        class="inline-block mt-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold border"
                        [ngClass]="isSkillChecked(domain.id, sk.name) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : sk.priority === 'Must-Have' ? 'bg-violet-50 text-violet-700 border-violet-200' : 'bg-amber-50 text-amber-700 border-amber-200'"
                      >
                        {{ isSkillChecked(domain.id, sk.name) ? 'Mastered' : sk.priority }}
                      </span>
                    </div>
                  </label>

                  <p *ngIf="getSkillsByCategory(domain, category).length === 0" class="text-[11px] text-slate-400 italic py-2">
                    No skills listed in this category.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- ========================================================================= -->
          <!-- TAB 3: DOMAIN MOCK PREPARATION -->
          <!-- ========================================================================= -->
          <div *ngIf="activeTab() === 'mock_prep'" class="animate-fade-in-up space-y-6">
            <!-- Coding / Case Focus & Quiz Topics -->
            <div class="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 class="text-base sm:text-lg font-extrabold text-slate-900">Coding, Case & Assessment Focus</h3>
                <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 self-start sm:self-auto">
                  Locked to {{ domain.title }}
                </span>
              </div>
              <p class="text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
                {{ domain.mockPrep.codingFocus || 'Focus on core fundamentals and practical scenario solving for this stream.' }}
              </p>

              <div *ngIf="domain.mockPrep.quizTopics.length > 0" class="space-y-2">
                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Key Mock Test Topics</span>
                <div class="flex flex-wrap gap-2">
                  <span
                    *ngFor="let topic of domain.mockPrep.quizTopics"
                    class="px-3 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-xs font-semibold"
                  >
                    {{ topic }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Interactive Domain Quiz (when quizQuestions exist) -->
            <div *ngIf="domain.mockPrep.quizQuestions && domain.mockPrep.quizQuestions.length > 0" class="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
              <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 class="text-base sm:text-lg font-extrabold text-slate-900">Quick Domain Diagnostic Quiz</h3>
                  <p class="text-xs text-slate-500">Test your stream fundamentals with instant explanations.</p>
                </div>
                <span class="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                  Score: {{ quizScore(domain) }} / {{ domain.mockPrep.quizQuestions.length }}
                </span>
              </div>

              <div class="space-y-4">
                <div *ngFor="let qz of domain.mockPrep.quizQuestions; let qi = index" class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{{ qz.topic }}</span>
                    <span class="text-[10px] font-bold text-slate-400">Q{{ qi + 1 }}</span>
                  </div>
                  <p class="text-xs sm:text-sm font-bold text-slate-900">{{ qz.question }}</p>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      *ngFor="let opt of qz.options; let oi = index"
                      type="button"
                      (click)="selectQuizOption(qz.id, oi)"
                      class="p-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer"
                      [ngClass]="getQuizOptionClass(qz.id, oi, qz.correctIndex)"
                    >
                      {{ opt }}
                    </button>
                  </div>

                  <p *ngIf="quizSelections()[qz.id] !== undefined" class="text-[11px] text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
                    <strong>Explanation:</strong> {{ qz.explanation }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Domain Mock Interview Q&A Cards -->
            <div class="bg-white rounded-3xl p-4 sm:p-6 lg:p-8 border border-slate-200/80 shadow-xs space-y-5">
              <div class="border-b border-slate-100 pb-3">
                <h3 class="text-base sm:text-lg font-extrabold text-slate-900">Mock Interview Practice Bank ({{ domain.mockPrep.interviewQuestions.length }})</h3>
                <p class="text-xs text-slate-500">Draft your answer, reveal expected key points, and log your self-confidence.</p>
              </div>

              <div class="space-y-4">
                <div
                  *ngFor="let q of domain.mockPrep.interviewQuestions; let idx = index"
                  class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-extrabold text-purple-700">Question #{{ idx + 1 }}</span>
                    <span
                      class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                      [ngClass]="q.difficulty === 'Hard' ? 'bg-rose-50 text-rose-700 border-rose-200' : q.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                    >
                      {{ q.difficulty }}
                    </span>
                  </div>

                  <h4 class="text-sm font-bold text-slate-900 leading-snug">{{ q.question }}</h4>

                  <textarea
                    rows="2"
                    [(ngModel)]="mockAnswers[q.id]"
                    placeholder="Type your structured response here..."
                    class="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  ></textarea>

                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      (click)="toggleKeyPoints(q.id)"
                      class="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {{ revealedKeyPoints()[q.id] ? 'Hide Expected Key Points' : 'Reveal Expected Key Points' }}
                    </button>

                    <button
                      type="button"
                      (click)="saveMockAnswer(q)"
                      class="px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-medium text-xs shadow-sm transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      Save Practice Response
                    </button>
                  </div>

                  <div *ngIf="revealedKeyPoints()[q.id]" class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/70 space-y-1">
                    <div class="text-[11px] font-bold text-indigo-900">Expected Strong Points:</div>
                    <ul class="list-disc list-inside text-xs text-indigo-800 space-y-0.5">
                      <li *ngFor="let kp of q.keyPoints">{{ kp }}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ========================================================================= -->
          <!-- TAB 4: PROJECTS & CERTIFICATIONS -->
          <!-- ========================================================================= -->
          <div *ngIf="activeTab() === 'projects'" class="animate-fade-in-up space-y-6">
            <div class="bg-white rounded-xl p-4 sm:p-6 lg:p-8 border border-slate-200 shadow-sm space-y-5">
              <div class="border-b border-slate-100 pb-3">
                <h3 class="text-lg font-extrabold text-slate-900">Capstone Projects for {{ domain.title }}</h3>
                <p class="text-xs text-slate-600">Build portfolio-ready projects aligned with hiring expectations in this stream.</p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div *ngFor="let proj of domain.projects" class="p-5 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between gap-4 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md">
                  <div class="space-y-2.5">
                    <span
                      class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                      [ngClass]="proj.difficulty === 'Advanced' ? 'bg-violet-50 text-violet-700 border-violet-200' : proj.difficulty === 'Intermediate' ? 'bg-cyan-50 text-cyan-700 border-cyan-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                    >
                      {{ proj.difficulty }}
                    </span>
                    <h4 class="text-sm font-extrabold text-slate-900">{{ proj.title }}</h4>
                    <p class="text-xs text-slate-600 leading-relaxed">{{ proj.description }}</p>
                  </div>

                  <div class="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                    <span *ngFor="let tech of proj.techStack" class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">
                      {{ tech }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div class="bg-white rounded-3xl p-4 sm:p-6 lg:p-8 border border-slate-200/80 shadow-xs space-y-4">
              <h3 class="text-lg font-extrabold text-slate-900">Recommended Industry Certifications</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <label
                  *ngFor="let cert of domain.certifications"
                  class="flex items-start gap-2.5 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:border-emerald-300 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    [checked]="isCertChecked(domain.id, cert)"
                    (change)="toggleCert(domain.id, cert)"
                    class="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 shrink-0"
                  />
                  <span class="text-xs font-bold text-slate-800">{{ cert }}</span>
                </label>
              </div>
            </div>
          </div>
        </ng-container>
      </ng-container>
    </div>
  `
})
export class CareerHubComponent {
  domainService = inject(CareerDomainService);
  private careerService = inject(CareerService);
  private studentService = inject(StudentService);
  private toast = inject(ToastService);

  activeTab = signal<DomainCareerTab>('roadmap');
  isSwitchingStream = signal<boolean>(false);
  pickerSearch = signal<string>('');
  pickerCategory = signal<string>('All');

  readonly skillCategories: SkillCategory[] = ['Core', 'Tools & Frameworks', 'Aptitude & Soft Skills'];

  selectedDomain = this.domainService.selectedDomain;

  pickerCategories = computed(() => {
    const set = new Set(this.domainService.activeDomains().map(d => d.category).filter(Boolean));
    return Array.from(set).sort();
  });

  filteredPickerDomains = computed(() => {
    const q = this.pickerSearch().trim().toLowerCase();
    const cat = this.pickerCategory();
    return this.domainService.activeDomains().filter(d => {
      const matchesCat = cat === 'All' || d.category === cat;
      const matchesSearch =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.tagline.toLowerCase().includes(q) ||
        d.targetRoles.some(r => r.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  });

  readinessPct = computed(() => {
    const dom = this.selectedDomain();
    const profileSkills = this.studentService.currentStudent()?.skills || [];
    return this.domainService.getDomainReadinessPct(dom, profileSkills);
  });

  mockAnswers: Record<string, string> = {};
  revealedKeyPoints = signal<Record<string, boolean>>({});
  quizSelections = signal<Record<string, number>>({});
  private certChecklist = signal<Record<string, boolean>>(this.loadCertChecklist());

  private loadCertChecklist(): Record<string, boolean> {
    try {
      const raw = localStorage.getItem('careernexus_domain_certs');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  async chooseDomain(domain: CareerDomain) {
    await this.domainService.selectDomain(domain.id);
    this.isSwitchingStream.set(false);
    this.activeTab.set('roadmap');
    this.toast.success('Career Stream Selected', `Your Career Hub is now tailored for ${domain.title}.`);
  }

  getSkillsByCategory(domain: CareerDomain, category: SkillCategory) {
    return (domain.skills || []).filter(s => s.category === category);
  }

  isSkillChecked(domainId: string, skillName: string): boolean {
    const profileSkills = (this.studentService.currentStudent()?.skills || []).map(s => s.toLowerCase().trim());
    const lower = skillName.toLowerCase().trim();
    const matchedFromProfile = profileSkills.some(ps => lower.includes(ps) || ps.includes(lower));
    return this.domainService.isSkillCompleted(domainId, skillName) || matchedFromProfile;
  }

  toggleSkill(domainId: string, skillName: string) {
    this.domainService.toggleSkillCompleted(domainId, skillName);
  }

  toggleKeyPoints(qId: string) {
    this.revealedKeyPoints.update(curr => ({ ...curr, [qId]: !curr[qId] }));
  }

  selectQuizOption(qId: string, optionIndex: number) {
    this.quizSelections.update(curr => ({ ...curr, [qId]: optionIndex }));
  }

  getQuizOptionClass(qId: string, optionIndex: number, correctIndex: number): string {
    const selected = this.quizSelections()[qId];
    if (selected === undefined) {
      return 'bg-white border-slate-200 hover:border-indigo-400 text-slate-700';
    }
    if (optionIndex === correctIndex) {
      return 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
    }
    if (optionIndex === selected) {
      return 'bg-rose-50 border-rose-400 text-rose-800';
    }
    return 'bg-white border-slate-200 text-slate-400';
  }

  quizScore(domain: CareerDomain): number {
    const list = domain.mockPrep?.quizQuestions || [];
    const sel = this.quizSelections();
    return list.filter(q => sel[q.id] === q.correctIndex).length;
  }

  async saveMockAnswer(q: MockQuestion) {
    const text = (this.mockAnswers[q.id] || '').trim() || 'Practiced key concepts.';
    await this.careerService.recordInterviewAnswer(
      `domain-${this.selectedDomain()?.id || 'general'}`,
      {
        id: q.id,
        category: 'Technical',
        question: q.question,
        recommendedDurationSeconds: 180,
        evaluationCriteria: q.keyPoints,
        tips: '',
        sampleStrongPoints: q.keyPoints
      },
      text,
      4
    );
  }

  isCertChecked(domainId: string, cert: string): boolean {
    return !!this.certChecklist()[`${domainId}::${cert}`];
  }

  toggleCert(domainId: string, cert: string) {
    const key = `${domainId}::${cert}`;
    const updated = { ...this.certChecklist(), [key]: !this.certChecklist()[key] };
    this.certChecklist.set(updated);
    try {
      localStorage.setItem('careernexus_domain_certs', JSON.stringify(updated));
    } catch {
      // ignore
    }
  }
}
