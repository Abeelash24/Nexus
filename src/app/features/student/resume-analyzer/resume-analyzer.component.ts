import {
  Component,
  Input,
  OnInit,
  OnDestroy,
  HostListener,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { StudentService } from '../../../core/services/student.service';
import { CareerService } from '../../../core/services/career.service';
import { JobService } from '../../../core/services/job.service';
import {
  ParsedResumeData,
  ResumeSyncListMode
} from '../../../core/models/student.model';
import { ResumeAnalysisReport } from '../../../core/models/resume.model';
import { IconComponent } from '../../../shared/icons/icon.component';

@Component({
  selector: 'app-resume-analyzer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IconComponent],
  template: `
    <div [ngClass]="embedded ? 'w-full' : 'min-h-screen bg-slate-50 p-4 sm:p-6 md:p-8'">
      <!-- Full-page AXIOM Hero Header (hidden when embedded in StudentProfile) -->
      <div *ngIf="!embedded" class="max-w-6xl mx-auto mb-6 animate-fade-in-up">
        <div class="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 p-6 sm:p-8 text-white shadow-lg">
          <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              <div class="flex flex-wrap items-center gap-2.5 mb-3">
                <a
                  routerLink="/student/dashboard"
                  class="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white bg-white/15 hover:bg-white/20 px-3 py-1 rounded-full transition-colors"
                >
                  <app-icon name="arrow-left" [size]="13"></app-icon>
                  Dashboard
                </a>
                <span class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-cyan-400/25 text-white border border-cyan-200/40">
                  Student Workspace
                </span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
                <app-icon name="sparkles" [size]="26" class="text-cyan-200"></app-icon>
                AXIOM Resume Analyzer
              </h1>
              <p class="text-sm sm:text-base text-white/85 mt-1.5 max-w-2xl">
                Upload, replace, preview, or remove your verified placement resume, inspect real-time ATS scores, and selectively sync extracted details to your Student Profile.
              </p>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
              <div class="rounded-xl bg-white/15 backdrop-blur-md border border-white/25 px-4 py-3">
                <p class="text-[11px] uppercase tracking-wider font-semibold text-white/75">ATS Score</p>
                <p class="text-2xl font-extrabold mt-0.5">
                  {{ hasResume() ? activeReport().scores.overallScore + '%' : '—' }}
                </p>
              </div>
              <div class="rounded-xl bg-white/15 backdrop-blur-md border border-white/25 px-4 py-3">
                <p class="text-[11px] uppercase tracking-wider font-semibold text-white/75">Matched Skills</p>
                <p class="text-2xl font-extrabold mt-0.5">
                  {{ hasResume() ? activeReport().foundKeywords.length : 0 }}
                </p>
              </div>
              <div class="col-span-2 sm:col-span-1 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 px-4 py-3 flex items-center justify-between sm:block">
                <p class="text-[11px] uppercase tracking-wider font-semibold text-white/75">Profile</p>
                <a
                  routerLink="/student/profile"
                  class="inline-flex items-center gap-1 text-xs font-bold text-white hover:text-cyan-100 underline underline-offset-4 mt-1"
                >
                  Open Profile
                  <app-icon name="arrow-up-right" [size]="14"></app-icon>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Card Container -->
      <div
        [ngClass]="
          embedded
            ? 'bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-6 animate-fade-in-up'
            : 'max-w-6xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-7 animate-fade-in-up'
        "
      >
        <!-- Header Bar -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div class="flex items-start gap-3">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <app-icon name="file-text" [size]="21"></app-icon>
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-base sm:text-lg font-bold text-slate-900">
                  {{ embedded ? 'Smart Resume Analyzer & Profile Sync' : 'Stored Resume & ATS Diagnostics' }}
                </h2>
                <span
                  *ngIf="hasResume() && activeReport().parseStatus === 'parsed'"
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  Extracted &amp; Ready{{ extractedSummaryCounts() ? ' · ' + extractedSummaryCounts() : '' }}
                </span>
                <span
                  *ngIf="hasResume() && activeReport().parseStatus !== 'parsed'"
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-50 text-cyan-800 border border-cyan-200"
                >
                  Active Document
                </span>
                <span
                  *ngIf="!hasResume()"
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200"
                >
                  No Resume On File
                </span>
              </div>
              <p class="text-xs sm:text-sm text-slate-500 mt-0.5">
                Supports PDF, DOCX, and DOC up to 10 MB. Stored securely in private bucket storage.
              </p>
            </div>
          </div>

          <!-- Target Drive Selector when resume exists -->
          <div *ngIf="activeJobs().length > 0" class="flex items-center gap-2 w-full sm:w-auto">
            <label for="targetDriveSelect" class="text-xs font-semibold text-slate-600 shrink-0">
              Benchmark:
            </label>
            <select
              id="targetDriveSelect"
              [ngModel]="selectedJobId()"
              (ngModelChange)="onTargetJobChange($event)"
              class="w-full sm:w-60 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">General Placement Readiness</option>
              <option *ngFor="let job of activeJobs()" [value]="job.id">
                {{ job.companyName }} — {{ job.title }}
              </option>
            </select>
          </div>
        </div>

        <!-- Inline Error Banner -->
        <div
          *ngIf="inlineError()"
          class="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800"
        >
          <div class="flex items-start gap-2.5">
            <app-icon name="alert-circle" [size]="16" class="text-rose-600 shrink-0 mt-0.5"></app-icon>
            <span>{{ inlineError() }}</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              *ngIf="hasResume()"
              type="button"
              (click)="reanalyzeResume()"
              [disabled]="isAnalyzing()"
              class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold disabled:opacity-60"
            >
              Retry Analysis
            </button>
            <button type="button" (click)="inlineError.set(null)" class="text-rose-600 hover:text-rose-800 font-bold">
              Dismiss
            </button>
          </div>
        </div>

        <!-- Post-Upload Pending Profile Sync Callout -->
        <div
          *ngIf="hasResume() && pendingSyncBanner() && !showSyncModal()"
          class="mt-4 rounded-xl bg-gradient-to-r from-cyan-50 via-blue-50 to-violet-50 border border-blue-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <app-icon name="sparkles" [size]="16"></app-icon>
            </div>
            <div>
              <p class="text-xs sm:text-sm font-bold text-slate-900">
                Resume uploaded &amp; analyzed — Review changes to sync with your profile
              </p>
              <p class="text-xs text-slate-600 mt-0.5">
                Compare extracted skills, projects, links, and education side by side before applying any updates.
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              (click)="openSyncModal()"
              class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-xs font-bold shadow-sm transition-all"
            >
              Review &amp; Sync Profile
            </button>
            <button
              type="button"
              (click)="dismissSyncBanner()"
              class="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
            >
              Later
            </button>
          </div>
        </div>

        <!-- Parse Warning / Retry Bar -->
        <div
          *ngIf="hasResume() && (activeReport().parseStatus === 'failed' || activeReport().parseStatus === 'partial')"
          class="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900"
        >
          <div class="flex items-start gap-2.5">
            <app-icon name="alert-triangle" [size]="16" class="text-rose-600 shrink-0 mt-0.5"></app-icon>
            <div>
              <p class="font-bold">
                {{ activeReport().parseStatus === 'failed' ? 'Resume Extraction Failed' : 'Partial Extraction Used' }}
              </p>
              <p class="text-rose-800/90 mt-0.5">
                {{ activeReport().parseError || 'Your PDF is saved safely, but AI extraction could not complete. Click Retry Analysis.' }}
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="reanalyzeResume()"
            [disabled]="isAnalyzing()"
            class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 disabled:opacity-60"
          >
            {{ isAnalyzing() ? 'Retrying...' : 'Retry Analysis' }}
          </button>
        </div>

        <!-- LOADING STATE (Upload or Analyze in progress) -->
        <div
          *ngIf="isUploading() || isAnalyzing()"
          class="mt-5 rounded-2xl border border-blue-200 bg-blue-50/70 p-6 flex flex-col sm:flex-row items-center gap-4"
        >
          <div class="w-10 h-10 border-[3px] border-blue-600 border-t-transparent rounded-full animate-spin shrink-0"></div>
          <div class="text-center sm:text-left">
            <p class="text-sm font-bold text-slate-900">
              {{ isUploading() ? 'Uploading resume securely...' : 'Reading PDF with AXIOM AI...' }}
            </p>
            <p class="text-xs text-slate-600 mt-1">
              {{ isUploading()
                ? 'Validating format, uploading to private cloud storage, and updating your record safely.'
                : 'Extracting education, skills, projects, experience, and calculating live ATS readiness.' }}
            </p>
          </div>
        </div>

        <!-- EMPTY STATE: Drag & Drop Upload Zone -->
        <div
          *ngIf="!hasResume() && !isUploading() && !isAnalyzing()"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave($event)"
          (drop)="onDropFile($event)"
          [ngClass]="
            isDragging()
              ? 'border-blue-500 bg-cyan-50/60 scale-[1.005]'
              : 'border-slate-300 bg-slate-50/80 hover:border-blue-400 hover:bg-slate-50'
          "
          class="mt-5 border-2 border-dashed rounded-2xl p-6 sm:p-10 text-center transition-all duration-200"
        >
          <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-md mb-4">
            <app-icon name="upload" [size]="24"></app-icon>
          </div>
          <h3 class="text-base sm:text-lg font-bold text-slate-900">
            Upload your resume to unlock ATS scoring &amp; profile auto-fill
          </h3>
          <p class="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-lg mx-auto">
            Drag and drop a <span class="font-semibold text-slate-700">.pdf</span>, <span class="font-semibold text-slate-700">.docx</span>, or <span class="font-semibold text-slate-700">.doc</span> file (up to 10 MB), or browse from your device.
          </p>

          <div class="mt-5 flex flex-wrap items-center justify-center gap-3">
            <label class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition-all active:scale-[0.98]">
              <app-icon name="upload" [size]="16"></app-icon>
              <span>Choose Resume File</span>
              <input
                type="file"
                accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                (change)="onFileSelected($event)"
                class="hidden"
              />
            </label>
          </div>
        </div>

        <!-- ACTIVE RESUME MANAGEMENT BAR + DIAGNOSTICS -->
        <div *ngIf="hasResume() && !isUploading() && !isAnalyzing()" class="mt-5 space-y-6">
          <!-- File Summary & 4 CRUD Actions Bar -->
          <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div class="flex items-start sm:items-center gap-3.5 min-w-0">
              <div class="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col items-center justify-center shrink-0">
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                  {{ fileExtensionLabel() }}
                </span>
                <app-icon name="file" [size]="16" class="text-slate-400 mt-0.5"></app-icon>
              </div>
              <div class="min-w-0">
                <p class="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {{ student().resumeFileName || 'Stored_Resume.pdf' }}
                </p>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                  <span *ngIf="student().resumeFileSize">{{ formatBytes(student().resumeFileSize) }}</span>
                  <span *ngIf="student().resumeUpdatedAt">
                    Updated {{ student().resumeUpdatedAt | date:'mediumDate' }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-full text-[11px] font-bold border"
                    [ngClass]="scoreBadgeClass(activeReport().scores.overallScore)"
                  >
                    ATS Readiness: {{ activeReport().scores.overallScore }}%
                  </span>
                </div>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="openPreviewModal()"
                [disabled]="isLoadingPreview()"
                class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <app-icon name="eye" [size]="14"></app-icon>
                {{ isLoadingPreview() ? 'Loading...' : 'Preview' }}
              </button>

              <label class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                <app-icon name="upload" [size]="14"></app-icon>
                <span>Replace</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                  (change)="onFileSelected($event)"
                  class="hidden"
                />
              </label>

              <button
                type="button"
                (click)="openSyncModal()"
                class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-[0.98]"
              >
                <app-icon name="sparkles" [size]="14"></app-icon>
                Sync to Profile
              </button>

              <button
                type="button"
                (click)="reanalyzeResume()"
                [disabled]="isAnalyzing()"
                class="px-3.5 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-800 hover:bg-cyan-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                title="Re-analyze stored resume against target role"
              >
                <app-icon name="activity" [size]="14"></app-icon>
                Retry Analysis
              </button>

              <button
                type="button"
                (click)="openDeleteModal()"
                class="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <app-icon name="trash-2" [size]="14"></app-icon>
                Remove
              </button>
            </div>
          </div>

          <!-- Scorecard Breakdown Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>ATS Format &amp; Parse</span>
                <span class="text-slate-900 font-bold">{{ activeReport().scores.atsReadinessScore }}%</span>
              </div>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                <div
                  class="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full transition-all duration-700 ease-out"
                  [style.width.%]="activeReport().scores.atsReadinessScore"
                ></div>
              </div>
            </div>

            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Target Skill Match</span>
                <span class="text-slate-900 font-bold">{{ activeReport().scores.skillsCompleteness }}%</span>
              </div>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                <div
                  class="h-full bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full transition-all duration-700 ease-out"
                  [style.width.%]="activeReport().scores.skillsCompleteness"
                ></div>
              </div>
            </div>

            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Project Evidence</span>
                <span class="text-slate-900 font-bold">{{ activeReport().scores.projectEvidenceScore }}%</span>
              </div>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                <div
                  class="h-full bg-gradient-to-r from-blue-500 to-violet-600 rounded-full transition-all duration-700 ease-out"
                  [style.width.%]="activeReport().scores.projectEvidenceScore"
                ></div>
              </div>
            </div>

            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Links &amp; Contact</span>
                <span class="text-slate-900 font-bold">{{ activeReport().scores.structureAndContactScore }}%</span>
              </div>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                <div
                  class="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-700 ease-out"
                  [style.width.%]="activeReport().scores.structureAndContactScore"
                ></div>
              </div>
            </div>
          </div>

          <!-- Extracted Details Snapshot Card Grid -->
          <div
            *ngIf="activeReport().parsedData && extractedSummaryCounts()"
            class="rounded-xl border border-cyan-200/80 bg-gradient-to-br from-cyan-50/40 via-white to-violet-50/30 p-4 sm:p-5 space-y-4"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <app-icon name="sparkles" [size]="16" class="text-blue-600"></app-icon>
                <h3 class="text-sm font-bold text-slate-900">
                  Extracted Resume Details
                </h3>
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {{ extractedSummaryCounts() }}
                </span>
              </div>
              <span *ngIf="activeReport().parsedData?.modelUsed" class="text-[11px] font-mono text-slate-400">
                Engine: {{ activeReport().parsedData?.modelUsed }}
              </span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div class="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
                <p class="font-bold text-slate-500 uppercase text-[10px]">Identity &amp; Academics</p>
                <p class="font-bold text-slate-900" *ngIf="activeReport().parsedData?.fullName">
                  {{ activeReport().parsedData?.fullName }}
                </p>
                <p class="text-slate-600" *ngIf="activeReport().parsedData?.headline">
                  {{ activeReport().parsedData?.headline }}
                </p>
                <p class="text-slate-500" *ngIf="activeReport().parsedData?.department || activeReport().parsedData?.cgpa">
                  {{ activeReport().parsedData?.department || activeReport().parsedData?.degree || '' }}
                  <span *ngIf="activeReport().parsedData?.cgpa">· CGPA {{ activeReport().parsedData?.cgpa }}</span>
                </p>
                <p class="text-slate-500" *ngIf="activeReport().parsedData?.email || activeReport().parsedData?.phone">
                  {{ activeReport().parsedData?.email }}
                  <span *ngIf="activeReport().parsedData?.phone"> · {{ activeReport().parsedData?.phone }}</span>
                </p>
              </div>

              <div class="rounded-lg bg-white border border-slate-200 p-3 space-y-1.5">
                <p class="font-bold text-slate-500 uppercase text-[10px]">
                  Extracted Skills ({{ activeReport().parsedData?.skills?.length || 0 }})
                </p>
                <div class="flex flex-wrap gap-1" *ngIf="(activeReport().parsedData?.skills?.length || 0) > 0; else noExtSkills">
                  <span
                    *ngFor="let sk of (activeReport().parsedData?.skills || []).slice(0, 12)"
                    class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 text-[11px] font-semibold"
                  >
                    {{ sk }}
                  </span>
                </div>
                <ng-template #noExtSkills>
                  <p class="text-slate-400 italic">No technical skills extracted.</p>
                </ng-template>
              </div>

              <div class="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
                <p class="font-bold text-slate-500 uppercase text-[10px]">
                  Projects &amp; Experience
                </p>
                <p
                  *ngFor="let p of (activeReport().parsedData?.projects || []).slice(0, 3)"
                  class="text-slate-700 truncate font-medium"
                >
                  • {{ p.title }}
                </p>
                <p
                  *ngFor="let ex of (activeReport().parsedData?.experience || []).slice(0, 2)"
                  class="text-violet-700 truncate"
                >
                  ↳ {{ ex }}
                </p>
                <p
                  *ngIf="!(activeReport().parsedData?.projects?.length) && !(activeReport().parsedData?.experience?.length)"
                  class="text-slate-400 italic"
                >
                  No projects or internships listed.
                </p>
              </div>
            </div>
          </div>

          <!-- Keywords & Findings Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <!-- Keyword Comparison -->
            <div class="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-bold text-slate-900">
                  Keyword Alignment ({{ activeReport().targetCompany || 'Industry Benchmark' }})
                </h3>
                <span class="text-xs font-semibold text-slate-500">
                  {{ activeReport().foundKeywords.length }}/{{ activeReport().foundKeywords.length + activeReport().missingKeywords.length }} matched
                </span>
              </div>

              <div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
                  Matched Keywords
                </p>
                <div class="flex flex-wrap gap-1.5" *ngIf="activeReport().foundKeywords.length > 0; else noMatchedKw">
                  <span
                    *ngFor="let kw of activeReport().foundKeywords"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                  >
                    {{ kw }}
                  </span>
                </div>
                <ng-template #noMatchedKw>
                  <p class="text-xs text-slate-500 italic">No target benchmark keywords detected yet.</p>
                </ng-template>
              </div>

              <div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-amber-700 mb-2">
                  Missing / Recommended Keywords
                </p>
                <div class="flex flex-wrap gap-1.5" *ngIf="activeReport().missingKeywords.length > 0; else allKwMatched">
                  <span
                    *ngFor="let kw of activeReport().missingKeywords"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200"
                  >
                    + {{ kw }}
                  </span>
                </div>
                <ng-template #allKwMatched>
                  <p class="text-xs font-semibold text-emerald-700">All target keywords matched!</p>
                </ng-template>
              </div>
            </div>

            <!-- Actionable Gaps & Positives -->
            <div class="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <h3 class="text-sm font-bold text-slate-900">ATS Findings &amp; Next Actions</h3>

              <div *ngFor="let pos of activeReport().positives" class="flex items-start gap-2 text-xs text-slate-700">
                <app-icon name="check-circle" [size]="15" class="text-emerald-600 shrink-0 mt-0.5"></app-icon>
                <span>{{ pos }}</span>
              </div>

              <div *ngIf="activeReport().gaps.length > 0" class="pt-2 border-t border-slate-100 space-y-2.5">
                <div
                  *ngFor="let gap of activeReport().gaps"
                  class="rounded-xl p-3 border text-xs"
                  [ngClass]="
                    gap.severity === 'Critical'
                      ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                      : gap.severity === 'Recommended'
                        ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                        : 'bg-cyan-50/70 border-cyan-200 text-cyan-900'
                  "
                >
                  <div class="flex items-center justify-between gap-2 font-bold">
                    <span>{{ gap.title }}</span>
                    <span class="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80">
                      {{ gap.severity }}
                    </span>
                  </div>
                  <p class="mt-1 opacity-90">{{ gap.actionableStep }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- MODAL 1: TWO-WAY RESUME -> PROFILE REVIEW & SYNC MODAL           -->
      <!-- ================================================================ -->
      <div
        *ngIf="showSyncModal()"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
        (click)="onBackdropClick($event, 'sync')"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="syncModalTitle"
          class="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scale-in"
          (click)="$event.stopPropagation()"
        >
          <!-- Modal Header -->
          <div class="bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 sm:px-6 py-4 text-white flex items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <app-icon name="sparkles" [size]="18"></app-icon>
              </div>
              <div>
                <h3 id="syncModalTitle" class="text-base sm:text-lg font-extrabold">
                  Update My Profile from Resume
                </h3>
                <p class="text-xs text-white/85">
                  Review side-by-side differences. Existing data is preserved unless selected below.
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeSyncModal()"
              class="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
              aria-label="Close modal"
            >
              <app-icon name="x" [size]="16"></app-icon>
            </button>
          </div>

          <!-- Modal Body (Scrollable Side-by-Side Diffs) -->
          <div class="p-5 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/60">
            <!-- Applied Confirmation Banner -->
            <div
              *ngIf="lastSyncedSummary()"
              class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-900 font-semibold">
                <app-icon name="check-circle" [size]="18" class="text-emerald-600 shrink-0"></app-icon>
                <span>Updated: {{ lastSyncedSummary() }}</span>
              </div>
              <a
                routerLink="/student/profile"
                (click)="closeSyncModal()"
                class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 self-start sm:self-auto"
              >
                View Student Profile
                <app-icon name="arrow-up-right" [size]="13"></app-icon>
              </a>
            </div>

            <!-- 1. Headline / Career Bio -->
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <label class="flex items-center justify-between gap-3 cursor-pointer">
                <span class="flex items-center gap-2.5 text-sm font-bold text-slate-900">
                  <input
                    type="checkbox"
                    [(ngModel)]="syncForm.applyHeadlineBio"
                    class="w-4 h-4 rounded text-blue-600 border-slate-300"
                  />
                  Headline &amp; Bio Summary
                </span>
                <span class="text-[11px] font-semibold text-slate-500">Overwrites bio when checked</span>
              </label>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-xs">
                <div class="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p class="font-bold text-slate-500 uppercase text-[10px] mb-1">Current Profile</p>
                  <p class="text-slate-700">{{ student().bio || 'Not set' }}</p>
                </div>
                <div class="rounded-lg bg-cyan-50/40 border border-cyan-200 p-3 space-y-2">
                  <p class="font-bold text-cyan-800 uppercase text-[10px]">Extracted from Resume (Editable)</p>
                  <input
                    type="text"
                    [(ngModel)]="draftData.headline"
                    placeholder="Headline (e.g. Full-Stack Angular Engineer)"
                    class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  />
                  <textarea
                    [(ngModel)]="draftData.bio"
                    rows="2"
                    placeholder="Career summary / bio..."
                    class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  ></textarea>
                </div>
              </div>
            </div>

            <!-- 2. Education, CGPA & Phone -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="rounded-xl border border-slate-200 bg-white p-4">
                <label class="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="syncForm.applyEducation"
                    class="w-4 h-4 rounded text-blue-600 border-slate-300"
                  />
                  Education &amp; CGPA
                </label>
                <div class="mt-3 space-y-2 text-xs">
                  <p class="text-slate-500">
                    Current:
                    <strong class="text-slate-800">{{ student().department || '—' }}</strong>
                    · Batch {{ student().graduationYear || '—' }}
                    · CGPA {{ student().cgpa || '—' }}
                  </p>
                  <div class="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      [(ngModel)]="draftData.department"
                      placeholder="Department"
                      class="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      [(ngModel)]="draftData.cgpa"
                      placeholder="CGPA (0-10)"
                      class="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="number"
                      min="2000"
                      max="2040"
                      [(ngModel)]="draftData.graduationYear"
                      placeholder="Grad Year"
                      class="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div class="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div>
                  <label class="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      [(ngModel)]="syncForm.applyPhone"
                      class="w-4 h-4 rounded text-blue-600 border-slate-300"
                    />
                    Contact Phone
                  </label>
                  <div class="mt-2 grid grid-cols-1 gap-1.5 text-xs">
                    <span class="text-slate-500">Current: <strong class="text-slate-800">{{ student().phone || 'Not set' }}</strong></span>
                    <input
                      type="text"
                      [(ngModel)]="draftData.phone"
                      placeholder="Phone number"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div class="pt-2 border-t border-slate-100">
                  <label class="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      [(ngModel)]="syncForm.applyLinks"
                      class="w-4 h-4 rounded text-blue-600 border-slate-300"
                    />
                    Engineering Links
                  </label>
                  <div class="mt-2 space-y-1.5 text-xs">
                    <input
                      type="url"
                      [(ngModel)]="draftData.githubUrl"
                      placeholder="GitHub URL"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="url"
                      [(ngModel)]="draftData.linkedinUrl"
                      placeholder="LinkedIn URL"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="url"
                      [(ngModel)]="draftData.portfolioUrl"
                      placeholder="Portfolio URL"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- 3. Skills (Merge vs Replace + chip editor) -->
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="syncForm.applySkills"
                    class="w-4 h-4 rounded text-blue-600 border-slate-300"
                  />
                  Technical Skills ({{ draftData.skills.length }} extracted)
                </label>

                <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    (click)="syncForm.skillsMode = 'merge'"
                    [ngClass]="syncForm.skillsMode === 'merge' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'"
                    class="px-2.5 py-1 rounded-md transition-colors"
                  >
                    Merge (Dedup)
                  </button>
                  <button
                    type="button"
                    (click)="syncForm.skillsMode = 'replace'"
                    [ngClass]="syncForm.skillsMode === 'replace' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'"
                    class="px-2.5 py-1 rounded-md transition-colors"
                  >
                    Replace List
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-xs">
                <div class="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p class="font-bold text-slate-500 uppercase text-[10px] mb-2">
                    Current Profile ({{ student().skills.length }})
                  </p>
                  <div class="flex flex-wrap gap-1.5" *ngIf="student().skills.length > 0; else noCurSkills">
                    <span *ngFor="let sk of student().skills" class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                      {{ sk }}
                    </span>
                  </div>
                  <ng-template #noCurSkills>
                    <p class="text-slate-400 italic">No skills added yet.</p>
                  </ng-template>
                </div>

                <div class="rounded-lg bg-cyan-50/40 border border-cyan-200 p-3">
                  <p class="font-bold text-cyan-800 uppercase text-[10px] mb-2">
                    Extracted Skills (Click &times; to omit)
                  </p>
                  <div class="flex flex-wrap gap-1.5 mb-2">
                    <span
                      *ngFor="let sk of draftData.skills; let i = index"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-cyan-200 text-cyan-900 font-semibold"
                    >
                      {{ sk }}
                      <button type="button" (click)="removeDraftSkill(i)" class="text-cyan-600 hover:text-rose-600 font-bold">
                        &times;
                      </button>
                    </span>
                  </div>
                  <div class="flex gap-1.5">
                    <input
                      type="text"
                      [(ngModel)]="newSkillInput"
                      (keydown.enter)="$event.preventDefault(); addDraftSkill()"
                      placeholder="Add another skill..."
                      class="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      (click)="addDraftSkill()"
                      class="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-xs"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 4. Projects (Merge vs Replace) -->
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="flex items-center gap-2.5 text-sm font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="syncForm.applyProjects"
                    class="w-4 h-4 rounded text-blue-600 border-slate-300"
                  />
                  Projects ({{ draftData.projects.length }} extracted)
                </label>

                <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    (click)="syncForm.projectsMode = 'merge'"
                    [ngClass]="syncForm.projectsMode === 'merge' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'"
                    class="px-2.5 py-1 rounded-md transition-colors"
                  >
                    Merge (Dedup)
                  </button>
                  <button
                    type="button"
                    (click)="syncForm.projectsMode = 'replace'"
                    [ngClass]="syncForm.projectsMode === 'replace' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'"
                    class="px-2.5 py-1 rounded-md transition-colors"
                  >
                    Replace List
                  </button>
                </div>
              </div>

              <div class="mt-3 space-y-2 text-xs" *ngIf="draftData.projects.length > 0; else noDraftProjs">
                <div
                  *ngFor="let proj of draftData.projects; let i = index"
                  class="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-start justify-between gap-3"
                >
                  <div class="min-w-0 flex-1 space-y-1">
                    <input
                      type="text"
                      [(ngModel)]="proj.title"
                      class="w-full font-bold text-slate-900 bg-white border border-slate-200 rounded-md px-2 py-1 text-xs"
                    />
                    <textarea
                      [(ngModel)]="proj.description"
                      rows="2"
                      class="w-full text-slate-600 bg-white border border-slate-200 rounded-md px-2 py-1 text-xs"
                    ></textarea>
                  </div>
                  <button
                    type="button"
                    (click)="removeDraftProject(i)"
                    class="text-rose-600 hover:text-rose-800 font-bold text-xs shrink-0"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <ng-template #noDraftProjs>
                <p class="text-xs text-slate-400 italic mt-2">
                  No new project entries detected in the document. Current profile keeps {{ student().projects.length }} existing projects.
                </p>
              </ng-template>
            </div>

            <!-- 5. Certifications & Experience/Achievements -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="rounded-xl border border-slate-200 bg-white p-4">
                <div class="flex items-center justify-between gap-2">
                  <label class="flex items-center gap-2 text-sm font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      [(ngModel)]="syncForm.applyCertifications"
                      class="w-4 h-4 rounded text-blue-600 border-slate-300"
                    />
                    Certifications ({{ (draftData.certifications || []).length }})
                  </label>
                  <div class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      (click)="syncForm.certificationsMode = 'merge'"
                      [ngClass]="syncForm.certificationsMode === 'merge' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'"
                      class="px-2 py-0.5 rounded-md"
                    >
                      Merge
                    </button>
                    <button
                      type="button"
                      (click)="syncForm.certificationsMode = 'replace'"
                      [ngClass]="syncForm.certificationsMode === 'replace' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'"
                      class="px-2 py-0.5 rounded-md"
                    >
                      Replace
                    </button>
                  </div>
                </div>
                <ul class="mt-2.5 space-y-1 text-xs text-slate-600" *ngIf="(draftData.certifications || []).length > 0; else noDraftCerts">
                  <li *ngFor="let c of draftData.certifications">
                    <strong>{{ c.title }}</strong> — {{ c.issuer }}
                  </li>
                </ul>
                <ng-template #noDraftCerts>
                  <p class="text-xs text-slate-400 italic mt-2">No new certifications extracted.</p>
                </ng-template>
              </div>

              <div class="rounded-xl border border-slate-200 bg-white p-4">
                <label class="flex items-center gap-2 text-sm font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="syncForm.applyExperienceAchievements"
                    class="w-4 h-4 rounded text-blue-600 border-slate-300"
                  />
                  Experience &amp; Achievements ({{ (draftData.experience || []).length + (draftData.achievements || []).length }})
                </label>
                <div class="mt-2.5 space-y-1 text-xs text-slate-600" *ngIf="(draftData.experience || []).length + (draftData.achievements || []).length > 0; else noExpAch">
                  <p *ngFor="let exp of draftData.experience">• {{ exp }}</p>
                  <p *ngFor="let ach of draftData.achievements" class="text-violet-700">★ {{ ach }}</p>
                </div>
                <ng-template #noExpAch>
                  <p class="text-xs text-slate-400 italic mt-2">No internship or award bullets extracted.</p>
                </ng-template>
              </div>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="px-5 sm:px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              (click)="closeSyncModal()"
              class="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              (click)="applyProfileSync()"
              [disabled]="isSyncing()"
              class="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center gap-2 disabled:opacity-60"
            >
              <span *ngIf="isSyncing()" class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <span>{{ isSyncing() ? 'Applying to Profile...' : 'Apply Selected to Profile' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- MODAL 2: ACCESSIBLE DELETE RESUME CONFIRMATION MODAL             -->
      <!-- ================================================================ -->
      <div
        *ngIf="showDeleteModal()"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
        (click)="onBackdropClick($event, 'delete')"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="deleteModalTitle"
          class="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scale-in"
          (click)="$event.stopPropagation()"
        >
          <div class="p-6">
            <div class="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-4">
              <app-icon name="trash-2" [size]="20"></app-icon>
            </div>
            <h3 id="deleteModalTitle" class="text-lg font-extrabold text-slate-900">
              Remove Stored Resume?
            </h3>
            <p class="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
              This will permanently delete <strong>{{ student().resumeFileName || 'your uploaded resume' }}</strong> from cloud storage and clear your ATS Resume Analyzer report.
            </p>

            <label class="mt-4 flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs text-slate-700">
              <input
                type="checkbox"
                [(ngModel)]="clearSyncedFieldsOnDelete"
                class="w-4 h-4 mt-0.5 rounded text-rose-600 border-slate-300"
              />
              <span>
                Also clear auto-filled resume skills &amp; projects?
                <span class="block text-[11px] text-slate-500 mt-0.5">
                  Leave unchecked (recommended) to keep your profile skills and projects intact.
                </span>
              </span>
            </label>

            <div class="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                (click)="showDeleteModal.set(false)"
                [disabled]="isDeleting()"
                class="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold"
              >
                Keep Resume
              </button>
              <button
                type="button"
                (click)="confirmDeleteResume()"
                [disabled]="isDeleting()"
                class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
              >
                <span *ngIf="isDeleting()" class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                {{ isDeleting() ? 'Removing...' : 'Yes, Remove Resume' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- MODAL 3: RESUME DOCUMENT PREVIEW MODAL                           -->
      <!-- ================================================================ -->
      <div
        *ngIf="showPreviewModal()"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
        (click)="onBackdropClick($event, 'preview')"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="previewModalTitle"
          class="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden animate-scale-in"
          (click)="$event.stopPropagation()"
        >
          <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between gap-3">
            <div class="min-w-0 flex items-center gap-2.5">
              <app-icon name="file-text" [size]="18" class="text-cyan-400 shrink-0"></app-icon>
              <span id="previewModalTitle" class="text-sm font-bold truncate">
                {{ previewFileName() }}
              </span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <a
                *ngIf="previewRawUrl()"
                [href]="previewRawUrl()!"
                target="_blank"
                rel="noopener noreferrer"
                [attr.download]="previewIsPdf() ? null : previewFileName()"
                class="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1"
              >
                <app-icon name="external-link" [size]="13"></app-icon>
                {{ previewIsPdf() ? 'Open Tab' : 'Download File' }}
              </a>
              <button
                type="button"
                (click)="closePreviewModal()"
                class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                aria-label="Close preview"
              >
                <app-icon name="x" [size]="16"></app-icon>
              </button>
            </div>
          </div>

          <div class="flex-1 bg-slate-100 flex items-center justify-center overflow-hidden">
            <iframe
              *ngIf="previewIsPdf() && previewSafeUrl()"
              [src]="previewSafeUrl()!"
              class="w-full h-full border-0"
              title="Student Resume Document Preview"
            ></iframe>

            <div *ngIf="!previewIsPdf()" class="p-8 text-center max-w-md space-y-3">
              <div class="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <app-icon name="file-text" [size]="28"></app-icon>
              </div>
              <h4 class="text-base font-bold text-slate-900">Word Document Stored Securely</h4>
              <p class="text-xs sm:text-sm text-slate-600">
                Browsers do not render DOCX/DOC files inline. Use the download link below or in the header bar to open <strong>{{ previewFileName() }}</strong> locally.
              </p>
              <a
                *ngIf="previewRawUrl()"
                [href]="previewRawUrl()!"
                [attr.download]="previewFileName()"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold shadow-sm"
              >
                <app-icon name="download" [size]="15"></app-icon>
                Download {{ previewFileName() }}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ResumeAnalyzerComponent implements OnInit, OnDestroy {
  @Input() embedded = false;

  private studentService = inject(StudentService);
  private careerService = inject(CareerService);
  private jobService = inject(JobService);
  private sanitizer = inject(DomSanitizer);

  student = this.studentService.currentStudent;
  activeJobs = this.jobService.activeJobs;

  isUploading = this.studentService.isResumeUploading;
  isAnalyzing = this.studentService.isResumeAnalyzing;
  isDeleting = this.studentService.isResumeDeleting;
  isSyncing = this.studentService.isResumeSyncing;
  pendingSyncBanner = this.studentService.pendingSyncBanner;

  selectedJobId = signal<string>('');
  isDragging = signal<boolean>(false);
  inlineError = signal<string | null>(null);
  isLoadingPreview = signal<boolean>(false);

  // Modals
  showSyncModal = signal<boolean>(false);
  showDeleteModal = signal<boolean>(false);
  showPreviewModal = signal<boolean>(false);
  clearSyncedFieldsOnDelete = false;
  lastSyncedSummary = signal<string | null>(null);

  // Preview modal URL state
  previewSafeUrl = signal<SafeResourceUrl | null>(null);
  previewRawUrl = signal<string | null>(null);
  previewFileName = signal<string>('Resume.pdf');
  previewIsPdf = signal<boolean>(true);
  private activeObjectUrl: string | null = null;

  // Draft form state for two-way profile sync
  draftData: ParsedResumeData = this.createEmptyDraft();
  newSkillInput = '';
  syncForm = {
    applyHeadlineBio: false,
    applyPhone: false,
    applyLinks: false,
    applyEducation: false,
    applySkills: false,
    skillsMode: 'merge' as ResumeSyncListMode,
    applyProjects: false,
    projectsMode: 'merge' as ResumeSyncListMode,
    applyCertifications: false,
    certificationsMode: 'merge' as ResumeSyncListMode,
    applyExperienceAchievements: false
  };

  hasResume = computed(() => Boolean(this.student().resumeUrl || this.student().resumeFileName));

  selectedTargetJob = computed(() => {
    const id = this.selectedJobId();
    if (!id) return undefined;
    return this.activeJobs().find(j => j.id === id);
  });

  activeReport = computed<ResumeAnalysisReport>(() => {
    const stu = this.student();
    const targetJob = this.selectedTargetJob();
    const latest = this.studentService.latestResumeReport() || (stu.resumeAnalysis as ResumeAnalysisReport | undefined);
    const parsedData = latest?.parsedData;

    const liveReport = this.careerService.analyzeResume(stu, targetJob, parsedData);
    if (latest?.parseStatus) liveReport.parseStatus = latest.parseStatus;
    if (latest?.parseError) liveReport.parseError = latest.parseError;
    return liveReport;
  });

  extractedSummaryCounts = computed(() => {
    const pd = this.activeReport().parsedData;
    if (!pd) return '';
    const bits: string[] = [];
    if (pd.skills?.length) bits.push(`${pd.skills.length} skills`);
    if (pd.projects?.length) bits.push(`${pd.projects.length} ${pd.projects.length === 1 ? 'project' : 'projects'}`);
    if (pd.experience?.length) bits.push(`${pd.experience.length} ${pd.experience.length === 1 ? 'internship' : 'internships'}`);
    if (pd.certifications?.length) bits.push(`${pd.certifications.length} certs`);
    return bits.join(' · ');
  });

  fileExtensionLabel = computed(() => {
    const name = (this.student().resumeFileName || '').toLowerCase();
    if (name.endsWith('.docx')) return 'DOCX';
    if (name.endsWith('.doc')) return 'DOC';
    return 'PDF';
  });

  ngOnInit(): void {
    const current = this.student();
    if ((!current.userId || current.userId === 'guest') && !this.embedded) {
      this.studentService.loadStudentForCurrentUser();
    }
  }

  ngOnDestroy(): void {
    this.cleanupPreviewUrl();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.showPreviewModal()) {
      this.closePreviewModal();
      return;
    }
    if (this.showDeleteModal() && !this.isDeleting()) {
      this.showDeleteModal.set(false);
      return;
    }
    if (this.showSyncModal() && !this.isSyncing()) {
      this.closeSyncModal();
    }
  }

  onBackdropClick(event: MouseEvent, modal: 'sync' | 'delete' | 'preview'): void {
    if (event.target !== event.currentTarget) return;
    if (modal === 'preview') this.closePreviewModal();
    if (modal === 'delete' && !this.isDeleting()) this.showDeleteModal.set(false);
    if (modal === 'sync' && !this.isSyncing()) this.closeSyncModal();
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  async onDropFile(event: DragEvent): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.processFileUpload(file);
    }
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (file) {
      await this.processFileUpload(file);
    }
    if (input) {
      input.value = '';
    }
  }

  private async processFileUpload(file: File): Promise<void> {
    this.inlineError.set(null);
    const validation = this.studentService.validateResumeFile(file);
    if (!validation.valid) {
      this.inlineError.set(validation.error || 'Invalid resume file selected.');
      return;
    }

    const res = await this.studentService.uploadOrReplaceResume(file, this.selectedTargetJob());
    if (!res.success) {
      this.inlineError.set(res.error || 'Upload failed.');
      return;
    }

    if (res.parseFailed) {
      this.inlineError.set(res.error || 'AI extraction failed. Click Retry Analysis to try again.');
      return;
    }

    if (res.parsedData) {
      this.prepareDraftFromParsed(res.parsedData);
      this.showSyncModal.set(true);
    }
  }

  async onTargetJobChange(jobId: string): Promise<void> {
    this.selectedJobId.set(jobId);
  }

  async reanalyzeResume(): Promise<void> {
    this.inlineError.set(null);
    const res = await this.studentService.reanalyzeCurrentResume(this.selectedTargetJob());
    if (!res.success) {
      this.inlineError.set(res.error || 'Could not re-analyze stored resume.');
    } else if (res.parsedData) {
      this.prepareDraftFromParsed(res.parsedData);
    }
  }

  openSyncModal(): void {
    const report = this.activeReport();
    const stu = this.student();
    const parsed: ParsedResumeData = report.parsedData || {
      headline: stu.preferredDomain || null,
      bio: stu.bio || null,
      department: stu.department || null,
      graduationYear: stu.graduationYear || null,
      githubUrl: stu.githubUrl || null,
      linkedinUrl: stu.linkedinUrl || null,
      portfolioUrl: stu.portfolioUrl || null,
      skills: [...(stu.skills || [])],
      cgpa: stu.cgpa || null,
      phone: stu.phone || null,
      projects: (stu.projects || []).map(p => ({ ...p })),
      certifications: (stu.certifications || []).map(c => ({ ...c })),
      experience: Array.isArray(stu.customFields?.['resumeExperience']) ? stu.customFields?.['resumeExperience'] : [],
      achievements: Array.isArray(stu.customFields?.['resumeAchievements']) ? stu.customFields?.['resumeAchievements'] : []
    };

    this.prepareDraftFromParsed(parsed);
    this.lastSyncedSummary.set(null);
    this.showSyncModal.set(true);
  }

  closeSyncModal(): void {
    this.showSyncModal.set(false);
  }

  dismissSyncBanner(): void {
    this.studentService.pendingSyncBanner.set(false);
  }

  private prepareDraftFromParsed(parsed: ParsedResumeData): void {
    this.draftData = {
      fullName: parsed.fullName || null,
      email: parsed.email || null,
      headline: parsed.headline || null,
      summary: parsed.summary || null,
      bio: parsed.bio || parsed.summary || null,
      location: parsed.location || null,
      department: parsed.department || parsed.branch || null,
      degree: parsed.degree || null,
      branch: parsed.branch || null,
      graduationYear: parsed.graduationYear || null,
      githubUrl: parsed.githubUrl || null,
      linkedinUrl: parsed.linkedinUrl || null,
      portfolioUrl: parsed.portfolioUrl || null,
      skills: Array.isArray(parsed.skills) ? [...parsed.skills] : [],
      cgpa: parsed.cgpa ?? null,
      phone: parsed.phone ?? null,
      projects: Array.isArray(parsed.projects) ? parsed.projects.map(p => ({ ...p })) : [],
      certifications: Array.isArray(parsed.certifications) ? parsed.certifications.map(c => ({ ...c })) : [],
      experience: Array.isArray(parsed.experience) ? [...parsed.experience] : [],
      achievements: Array.isArray(parsed.achievements) ? [...parsed.achievements] : [],
      rawSummary: parsed.rawSummary
    };

    this.syncForm = {
      applyHeadlineBio: Boolean(parsed.headline || parsed.bio || parsed.summary),
      applyPhone: Boolean(parsed.phone),
      applyLinks: Boolean(parsed.githubUrl || parsed.linkedinUrl || parsed.portfolioUrl),
      applyEducation: Boolean(parsed.department || parsed.branch || parsed.graduationYear || (parsed.cgpa && parsed.cgpa > 0)),
      applySkills: (parsed.skills || []).length > 0,
      skillsMode: 'merge',
      applyProjects: (parsed.projects || []).length > 0,
      projectsMode: 'merge',
      applyCertifications: (parsed.certifications || []).length > 0,
      certificationsMode: 'merge',
      applyExperienceAchievements: Boolean((parsed.experience || []).length || (parsed.achievements || []).length)
    };
  }

  addDraftSkill(): void {
    const val = this.newSkillInput.trim();
    if (!val) return;
    if (!this.draftData.skills.some(s => s.toLowerCase() === val.toLowerCase())) {
      this.draftData.skills = [...this.draftData.skills, val];
      this.syncForm.applySkills = true;
    }
    this.newSkillInput = '';
  }

  removeDraftSkill(idx: number): void {
    this.draftData.skills = this.draftData.skills.filter((_, i) => i !== idx);
  }

  removeDraftProject(idx: number): void {
    this.draftData.projects = this.draftData.projects.filter((_, i) => i !== idx);
  }

  async applyProfileSync(): Promise<void> {
    const res = await this.studentService.syncProfileFromResume({
      editedData: this.draftData,
      ...this.syncForm
    });

    if (res.success && res.appliedSections.length > 0) {
      this.lastSyncedSummary.set(res.appliedSections.join(', '));
    }
  }

  openDeleteModal(): void {
    this.clearSyncedFieldsOnDelete = false;
    this.showDeleteModal.set(true);
  }

  async confirmDeleteResume(): Promise<void> {
    const res = await this.studentService.removeResume({
      clearAutoFilledFields: this.clearSyncedFieldsOnDelete
    });
    if (res.success) {
      this.showDeleteModal.set(false);
    } else {
      this.inlineError.set(res.error || 'Could not remove resume.');
    }
  }

  async openPreviewModal(): Promise<void> {
    this.isLoadingPreview.set(true);
    this.inlineError.set(null);
    this.cleanupPreviewUrl();
    try {
      const preview = await this.studentService.getResumePreviewUrl();
      if (!preview) {
        this.inlineError.set('Could not generate a secure preview link for this document.');
        return;
      }

      if (preview.isObjectUrl) {
        this.activeObjectUrl = preview.url;
      }

      const lower = preview.fileName.toLowerCase();
      const isPdf = preview.mimeType === 'application/pdf' || lower.endsWith('.pdf');
      this.previewFileName.set(preview.fileName);
      this.previewRawUrl.set(preview.url);
      this.previewIsPdf.set(isPdf);
      this.previewSafeUrl.set(
        isPdf ? this.sanitizer.bypassSecurityTrustResourceUrl(preview.url) : null
      );
      this.showPreviewModal.set(true);
    } finally {
      this.isLoadingPreview.set(false);
    }
  }

  closePreviewModal(): void {
    this.showPreviewModal.set(false);
    this.cleanupPreviewUrl();
  }

  private cleanupPreviewUrl(): void {
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
    this.previewRawUrl.set(null);
    this.previewSafeUrl.set(null);
  }

  formatBytes(bytes?: number): string {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  scoreBadgeClass(score: number): string {
    if (score >= 75) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (score >= 50) return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }

  private createEmptyDraft(): ParsedResumeData {
    return {
      skills: [],
      cgpa: null,
      phone: null,
      projects: [],
      certifications: [],
      experience: [],
      achievements: []
    };
  }
}
