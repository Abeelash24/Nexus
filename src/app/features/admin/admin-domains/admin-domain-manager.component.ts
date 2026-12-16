import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { CareerDomainService } from '../../../core/services/career-domain.service';
import {
  CareerDomain,
  ProjectDifficulty,
  QuestionDifficulty,
  SkillCategory,
  SkillPriority,
  slugifyDomainTitle
} from '../../../core/models/career-domain.model';
import { IconComponent } from '../../../shared/icons/icon.component';

type EditorTab = 'basics' | 'roadmap' | 'skills' | 'mock_prep' | 'projects';

@Component({
  selector: 'app-admin-domain-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IconComponent],
  template: `
    <div class="space-y-6 animate-fade-in-up">
      <!-- Header & Primary Actions -->
      <div class="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Career Domain Catalog Manager</h2>
            <span
              *ngIf="domainService.usingFallback()"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200"
            >
              Local Default Seed Active
            </span>
            <span
              *ngIf="!domainService.usingFallback()"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
            >
              Synced with Supabase
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            Add, edit, duplicate, reorder, hide, or delete Career Hub domains, roadmaps, skills, and mock interview banks.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            (click)="onSeedDefaults()"
            [disabled]="domainService.isSaving()"
            class="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-semibold text-xs sm:text-sm border border-slate-300 transition-colors duration-150 flex items-center gap-2 cursor-pointer"
          >
            <span *ngIf="domainService.isSaving()" class="w-3.5 h-3.5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin"></span>
            <app-icon *ngIf="!domainService.isSaving()" name="layers" [size]="15"></app-icon>
            <span>{{ domainService.isSaving() ? 'Syncing...' : 'Seed Default 12 Domains' }}</span>
          </button>

          <button
            type="button"
            (click)="openCreateModal()"
            class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-medium text-xs sm:text-sm shadow-sm transition-all duration-150 active:scale-[0.98] flex items-center gap-2 cursor-pointer"
          >
            <app-icon name="plus" [size]="16"></app-icon>
            <span>+ Add New Domain</span>
          </button>
        </div>
      </div>

      <!-- Search & Filter Bar -->
      <div class="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex flex-col sm:flex-row flex-1 gap-3">
          <div class="relative flex-1">
            <app-icon name="search" [size]="16" customClass="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></app-icon>
            <input
              type="text"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              placeholder="Search domains by title, category, or role..."
              class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div class="sm:w-56">
            <select
              [ngModel]="categoryFilter()"
              (ngModelChange)="categoryFilter.set($event)"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Categories ({{ domainService.domains().length }})</option>
              <option *ngFor="let cat of categories()" [value]="cat">{{ cat }}</option>
            </select>
          </div>
        </div>

        <!-- Status Filter Pills -->
        <div class="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
          <button
            type="button"
            (click)="statusFilter.set('all')"
            class="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            [ngClass]="statusFilter() === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'"
          >
            All
          </button>
          <button
            type="button"
            (click)="statusFilter.set('active')"
            class="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            [ngClass]="statusFilter() === 'active' ? 'bg-emerald-50 text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'"
          >
            Active
          </button>
          <button
            type="button"
            (click)="statusFilter.set('hidden')"
            class="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            [ngClass]="statusFilter() === 'hidden' ? 'bg-amber-50 text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'"
          >
            Hidden
          </button>
        </div>
      </div>

      <!-- Domains Management Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th class="py-3.5 px-4 sm:px-6">Order</th>
                <th class="py-3.5 px-4">Domain Title & Tagline</th>
                <th class="py-3.5 px-4">Category</th>
                <th class="py-3.5 px-4 text-center">Visibility</th>
                <th class="py-3.5 px-4">Content Summary</th>
                <th class="py-3.5 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let d of filteredDomains(); let idx = index" class="transition-colors duration-150 hover:bg-slate-50/90">
                <td class="py-3.5 px-4 sm:px-6 whitespace-nowrap">
                  <div class="flex items-center gap-1">
                    <span class="font-mono font-bold text-slate-500 w-5">{{ d.sortOrder }}</span>
                    <button
                      type="button"
                      (click)="move(d.id, 'up')"
                      [disabled]="idx === 0"
                      title="Move Up"
                      class="p-1 rounded-lg hover:bg-slate-200/70 text-slate-500 disabled:opacity-30 cursor-pointer"
                    >
                      <app-icon name="chevron-up" [size]="14"></app-icon>
                    </button>
                    <button
                      type="button"
                      (click)="move(d.id, 'down')"
                      [disabled]="idx === filteredDomains().length - 1"
                      title="Move Down"
                      class="p-1 rounded-lg hover:bg-slate-200/70 text-slate-500 disabled:opacity-30 cursor-pointer"
                    >
                      <app-icon name="chevron-down" [size]="14"></app-icon>
                    </button>
                  </div>
                </td>

                <td class="py-3.5 px-4 min-w-[240px] max-w-sm">
                  <div class="font-bold text-slate-900 text-sm">{{ d.title }}</div>
                  <p class="text-[11px] text-slate-500 truncate mt-0.5">{{ d.tagline }}</p>
                  <div class="text-[10.5px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                    <span class="font-mono text-violet-700">{{ d.slug }}</span>
                    <span>•</span>
                    <span class="text-emerald-700 font-semibold">{{ d.avgCtcRange }}</span>
                  </div>
                </td>

                <td class="py-3.5 px-4 whitespace-nowrap">
                  <span class="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-semibold text-[11px]">
                    {{ d.category }}
                  </span>
                </td>

                <td class="py-3.5 px-4 text-center whitespace-nowrap">
                  <button
                    type="button"
                    (click)="onToggleStatus(d)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer"
                    [ngClass]="d.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'"
                    [title]="d.isActive ? 'Click to hide from students' : 'Click to make active'"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" [ngClass]="d.isActive ? 'bg-emerald-500' : 'bg-amber-500'"></span>
                    {{ d.isActive ? 'Active' : 'Hidden' }}
                  </button>
                </td>

                <td class="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 font-medium">
                  {{ d.roadmapPhases.length }} Phases · {{ d.skills.length }} Skills · {{ d.mockPrep.interviewQuestions.length }} Mock Qs
                </td>

                <td class="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      (click)="openEditModal(d)"
                      title="Edit Domain"
                      class="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                    >
                      <app-icon name="edit-3" [size]="15"></app-icon>
                    </button>

                    <button
                      type="button"
                      (click)="onDuplicate(d)"
                      title="Duplicate Domain"
                      class="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <app-icon name="copy" [size]="15"></app-icon>
                    </button>

                    <button
                      type="button"
                      (click)="confirmDelete(d)"
                      title="Delete Domain"
                      class="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <app-icon name="trash-2" [size]="15"></app-icon>
                    </button>
                  </div>
                </td>
              </tr>

              <tr *ngIf="filteredDomains().length === 0">
                <td colspan="6" class="py-12 text-center text-slate-500">
                  No career domains match your current filters.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ========================================================================= -->
      <!-- TABBED SLIDE-OVER DOMAIN EDITOR DRAWER (REACTIVE FORM BUILDER) -->
      <!-- ========================================================================= -->
      <div *ngIf="showEditor()" class="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
        <div class="animate-slide-in-right bg-white max-w-3xl w-full h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
          <!-- Modal Header -->
          <div class="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
            <div>
              <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">
                {{ editingId() ? 'Edit Career Domain' : 'Create New Career Domain' }}
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">Configure roadmap phases, skills, mock questions, and capstone projects.</p>
            </div>
            <button type="button" (click)="closeEditor()" class="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer">
              <app-icon name="x" [size]="18"></app-icon>
            </button>
          </div>

          <!-- Editor Tabs -->
          <div class="px-4 sm:px-6 py-2.5 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-white">
            <button
              type="button"
              (click)="editorTab.set('basics')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              [ngClass]="editorTab() === 'basics' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
            >
              1. Basics
            </button>
            <button
              type="button"
              (click)="editorTab.set('roadmap')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              [ngClass]="editorTab() === 'roadmap' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
            >
              2. Roadmap ({{ roadmapPhasesArray.length }})
            </button>
            <button
              type="button"
              (click)="editorTab.set('skills')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              [ngClass]="editorTab() === 'skills' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
            >
              3. Skills ({{ skillsArray.length }})
            </button>
            <button
              type="button"
              (click)="editorTab.set('mock_prep')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              [ngClass]="editorTab() === 'mock_prep' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
            >
              4. Mock Prep & Q&As ({{ interviewQuestionsArray.length }})
            </button>
            <button
              type="button"
              (click)="editorTab.set('projects')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              [ngClass]="editorTab() === 'projects' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
            >
              5. Projects & Certs ({{ projectsArray.length }})
            </button>
          </div>

          <!-- Form Body -->
          <form [formGroup]="domainForm" (ngSubmit)="saveDomain()" class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
            <!-- TAB 1: BASICS -->
            <div *ngIf="editorTab() === 'basics'" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Domain Title *</label>
                  <input
                    type="text"
                    formControlName="title"
                    (input)="onTitleInput()"
                    placeholder="e.g., Full-Stack Web Development"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Slug / ID *</label>
                  <input
                    type="text"
                    formControlName="slug"
                    [readonly]="!!editingId()"
                    [class.bg-slate-100]="!!editingId()"
                    [class.text-slate-500]="!!editingId()"
                    placeholder="e.g., full-stack-web"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <input
                    type="text"
                    formControlName="category"
                    placeholder="e.g., Software & Engineering"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Average CTC Range</label>
                  <input
                    type="text"
                    formControlName="avgCtcRange"
                    placeholder="e.g., ₹7 – 18 LPA"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    formControlName="sortOrder"
                    min="1"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Tagline / Summary</label>
                <textarea
                  rows="2"
                  formControlName="tagline"
                  placeholder="Short description of what students master in this stream..."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Target Roles (comma-separated)</label>
                <input
                  type="text"
                  formControlName="targetRolesText"
                  placeholder="Full-Stack Engineer, Frontend Developer, SDE-1"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <label class="inline-flex items-center gap-2.5 cursor-pointer select-none pt-1">
                <input type="checkbox" formControlName="isActive" class="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500" />
                <span class="text-xs font-bold text-slate-700">Active (visible to students in Career Hub)</span>
              </label>
            </div>

            <!-- TAB 2: ROADMAP PHASES -->
            <div *ngIf="editorTab() === 'roadmap'" class="space-y-4">
              <div class="flex items-center justify-between">
                <p class="text-xs text-slate-500">Define structured learning phases for this career stream.</p>
                <button
                  type="button"
                  (click)="addPhase()"
                  class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <app-icon name="plus" [size]="14"></app-icon>
                  Add Phase
                </button>
              </div>

              <div formArrayName="roadmapPhases" class="space-y-4">
                <div
                  *ngFor="let phaseCtrl of roadmapPhasesArray.controls; let i = index"
                  [formGroupName]="i"
                  class="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-extrabold text-indigo-700 uppercase">Phase #{{ i + 1 }}</span>
                    <button type="button" (click)="removePhase(i)" class="text-rose-600 hover:underline text-xs font-semibold cursor-pointer">
                      Remove
                    </button>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div class="sm:col-span-2">
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">Phase Title *</label>
                      <input type="text" formControlName="title" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    </div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">Duration</label>
                      <input type="text" formControlName="duration" placeholder="Weeks 1–3" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    </div>
                  </div>

                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">Topics (comma-separated)</label>
                    <input type="text" formControlName="topicsText" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                  </div>

                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">Phase Deliverable</label>
                    <input type="text" formControlName="deliverable" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                  </div>
                </div>
              </div>
            </div>

            <!-- TAB 3: SKILLS -->
            <div *ngIf="editorTab() === 'skills'" class="space-y-4">
              <div class="flex items-center justify-between">
                <p class="text-xs text-slate-500">Categorized skills used in the student's readiness tracker.</p>
                <button
                  type="button"
                  (click)="addSkill()"
                  class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <app-icon name="plus" [size]="14"></app-icon>
                  Add Skill
                </button>
              </div>

              <div formArrayName="skills" class="space-y-2.5">
                <div
                  *ngFor="let skillCtrl of skillsArray.controls; let i = index"
                  [formGroupName]="i"
                  class="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                >
                  <div class="sm:col-span-5">
                    <input type="text" formControlName="name" placeholder="Skill name" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                  </div>
                  <div class="sm:col-span-3">
                    <select formControlName="category" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                      <option value="Core">Core</option>
                      <option value="Tools & Frameworks">Tools & Frameworks</option>
                      <option value="Aptitude & Soft Skills">Aptitude & Soft Skills</option>
                    </select>
                  </div>
                  <div class="sm:col-span-3">
                    <select formControlName="priority" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                      <option value="Must-Have">Must-Have</option>
                      <option value="Good-to-Have">Good-to-Have</option>
                    </select>
                  </div>
                  <div class="sm:col-span-1 text-right">
                    <button type="button" (click)="removeSkill(i)" class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer">
                      <app-icon name="trash-2" [size]="14"></app-icon>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- TAB 4: MOCK PREP & INTERVIEW Q&AS -->
            <div *ngIf="editorTab() === 'mock_prep'" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Coding / Case Study Focus</label>
                <textarea rows="2" formControlName="codingFocus" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Quiz Topics (comma-separated)</label>
                <input type="text" formControlName="quizTopicsText" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>

              <div class="flex items-center justify-between pt-2">
                <span class="text-xs font-bold text-slate-800">Mock Interview Q&A Bank</span>
                <button
                  type="button"
                  (click)="addInterviewQuestion()"
                  class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <app-icon name="plus" [size]="14"></app-icon>
                  Add Question
                </button>
              </div>

              <div formArrayName="interviewQuestions" class="space-y-3">
                <div
                  *ngFor="let qCtrl of interviewQuestionsArray.controls; let i = index"
                  [formGroupName]="i"
                  class="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-bold text-indigo-700">Question #{{ i + 1 }}</span>
                    <button type="button" (click)="removeInterviewQuestion(i)" class="text-xs text-rose-600 font-semibold hover:underline cursor-pointer">
                      Remove
                    </button>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <div class="sm:col-span-3">
                      <input type="text" formControlName="question" placeholder="Interview question prompt" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    </div>
                    <div>
                      <select formControlName="difficulty" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">Expected Key Points (one per line)</label>
                    <textarea rows="2" formControlName="keyPointsText" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"></textarea>
                  </div>
                </div>
              </div>
            </div>

            <!-- TAB 5: PROJECTS & CERTIFICATIONS -->
            <div *ngIf="editorTab() === 'projects'" class="space-y-5">
              <div class="space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-800">Capstone Projects</span>
                  <button
                    type="button"
                    (click)="addProject()"
                    class="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <app-icon name="plus" [size]="14"></app-icon>
                    Add Project
                  </button>
                </div>

                <div formArrayName="projects" class="space-y-3">
                  <div
                    *ngFor="let pCtrl of projectsArray.controls; let i = index"
                    [formGroupName]="i"
                    class="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                  >
                    <div class="flex items-center justify-between">
                      <span class="text-[11px] font-bold text-indigo-700">Project #{{ i + 1 }}</span>
                      <button type="button" (click)="removeProject(i)" class="text-xs text-rose-600 font-semibold hover:underline cursor-pointer">
                        Remove
                      </button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div class="sm:col-span-2">
                        <input type="text" formControlName="title" placeholder="Project Title" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                      </div>
                      <div>
                        <select formControlName="difficulty" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs">
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                      </div>
                    </div>
                    <input type="text" formControlName="techStackText" placeholder="Tech Stack (comma-separated)" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
                    <textarea rows="2" formControlName="description" placeholder="Project description..." class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"></textarea>
                  </div>
                </div>
              </div>

              <div class="space-y-2.5 pt-2 border-t border-slate-100">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-slate-800">Recommended Certifications</span>
                  <button
                    type="button"
                    (click)="addCertification()"
                    class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <app-icon name="plus" [size]="14"></app-icon>
                    Add Certification
                  </button>
                </div>

                <div formArrayName="certifications" class="space-y-2">
                  <div *ngFor="let cCtrl of certificationsArray.controls; let i = index" class="flex items-center gap-2">
                    <input type="text" [formControlName]="i" placeholder="Certification name" class="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                    <button type="button" (click)="removeCertification(i)" class="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer">
                      <app-icon name="trash-2" [size]="14"></app-icon>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>

          <!-- Modal Footer -->
          <div class="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-3 shrink-0">
            <button type="button" (click)="closeEditor()" class="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-xs sm:text-sm hover:bg-slate-50 cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              (click)="saveDomain()"
              [disabled]="domainForm.invalid || domainService.isSaving()"
              class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 text-white font-medium text-xs sm:text-sm shadow-sm transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              {{ domainService.isSaving() ? 'Saving...' : (editingId() ? 'Save Changes' : 'Create Domain') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div *ngIf="deletingDomain()" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
        <div class="animate-scale-in bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
          <h4 class="text-lg font-extrabold text-slate-900">Delete Career Domain?</h4>
          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Are you sure you want to delete <strong>{{ deletingDomain()?.title }}</strong> from Supabase? This action cannot be undone.
          </p>
          <div class="flex justify-end gap-2.5 pt-2">
            <button type="button" (click)="deletingDomain.set(null)" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              (click)="executeDelete()"
              [disabled]="domainService.isSaving()"
              class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              {{ domainService.isSaving() ? 'Deleting...' : 'Delete Domain' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminDomainManagerComponent {
  domainService = inject(CareerDomainService);
  private fb = inject(FormBuilder);

  searchQuery = signal('');
  categoryFilter = signal('all');
  statusFilter = signal<'all' | 'active' | 'hidden'>('all');

  showEditor = signal(false);
  editorTab = signal<EditorTab>('basics');
  editingId = signal<string | null>(null);
  deletingDomain = signal<CareerDomain | null>(null);
  private slugManuallyEdited = false;

  categories = computed(() => {
    const set = new Set(this.domainService.domains().map(d => d.category).filter(Boolean));
    return Array.from(set).sort();
  });

  filteredDomains = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.categoryFilter();
    const status = this.statusFilter();

    return this.domainService.domains().filter(d => {
      const matchesCat = cat === 'all' || d.category === cat;
      const matchesStatus =
        status === 'all' ||
        (status === 'active' && d.isActive) ||
        (status === 'hidden' && !d.isActive);
      const matchesQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.targetRoles.some(r => r.toLowerCase().includes(q)) ||
        d.skills.some(s => s.name.toLowerCase().includes(q));
      return matchesCat && matchesStatus && matchesQuery;
    });
  });

  domainForm: FormGroup = this.buildEmptyForm();

  private buildEmptyForm(): FormGroup {
    return this.fb.group({
      title: ['', Validators.required],
      slug: ['', Validators.required],
      category: ['Software & Engineering', Validators.required],
      tagline: [''],
      avgCtcRange: ['₹6 – 16 LPA'],
      sortOrder: [this.domainService.domains().length + 1],
      targetRolesText: [''],
      isActive: [true],
      codingFocus: [''],
      quizTopicsText: [''],
      roadmapPhases: this.fb.array([]),
      skills: this.fb.array([]),
      interviewQuestions: this.fb.array([]),
      projects: this.fb.array([]),
      certifications: this.fb.array([])
    });
  }

  get roadmapPhasesArray(): FormArray {
    return this.domainForm.get('roadmapPhases') as FormArray;
  }
  get skillsArray(): FormArray {
    return this.domainForm.get('skills') as FormArray;
  }
  get interviewQuestionsArray(): FormArray {
    return this.domainForm.get('interviewQuestions') as FormArray;
  }
  get projectsArray(): FormArray {
    return this.domainForm.get('projects') as FormArray;
  }
  get certificationsArray(): FormArray {
    return this.domainForm.get('certifications') as FormArray;
  }

  onTitleInput() {
    if (!this.editingId() && !this.slugManuallyEdited) {
      const title = this.domainForm.get('title')?.value || '';
      this.domainForm.patchValue({ slug: slugifyDomainTitle(title) }, { emitEvent: false });
    }
  }

  openCreateModal() {
    this.editingId.set(null);
    this.slugManuallyEdited = false;
    this.editorTab.set('basics');
    this.domainForm = this.buildEmptyForm();
    this.addPhase();
    this.addSkill();
    this.addInterviewQuestion();
    this.addProject();
    this.addCertification();
    this.showEditor.set(true);
  }

  openEditModal(domain: CareerDomain) {
    this.editingId.set(domain.id);
    this.slugManuallyEdited = true;
    this.editorTab.set('basics');
    this.domainForm = this.buildEmptyForm();

    this.domainForm.patchValue({
      title: domain.title,
      slug: domain.slug,
      category: domain.category,
      tagline: domain.tagline,
      avgCtcRange: domain.avgCtcRange,
      sortOrder: domain.sortOrder ?? 1,
      targetRolesText: (domain.targetRoles || []).join(', '),
      isActive: domain.isActive,
      codingFocus: domain.mockPrep?.codingFocus || '',
      quizTopicsText: (domain.mockPrep?.quizTopics || []).join(', ')
    });

    (domain.roadmapPhases || []).forEach(p => {
      this.roadmapPhasesArray.push(this.fb.group({
        id: [p.id || `phase-${Date.now()}`],
        title: [p.title, Validators.required],
        duration: [p.duration],
        topicsText: [(p.topics || []).join(', ')],
        deliverable: [p.deliverable]
      }));
    });

    (domain.skills || []).forEach(s => {
      this.skillsArray.push(this.fb.group({
        name: [s.name, Validators.required],
        category: [s.category as SkillCategory],
        priority: [s.priority as SkillPriority]
      }));
    });

    (domain.mockPrep?.interviewQuestions || []).forEach(q => {
      this.interviewQuestionsArray.push(this.fb.group({
        id: [q.id || `q-${Date.now()}`],
        question: [q.question, Validators.required],
        difficulty: [q.difficulty as QuestionDifficulty],
        keyPointsText: [(q.keyPoints || []).join('\n')]
      }));
    });

    (domain.projects || []).forEach(pr => {
      this.projectsArray.push(this.fb.group({
        title: [pr.title, Validators.required],
        difficulty: [pr.difficulty as ProjectDifficulty],
        techStackText: [(pr.techStack || []).join(', ')],
        description: [pr.description]
      }));
    });

    (domain.certifications || []).forEach(cert => {
      this.certificationsArray.push(this.fb.control(cert));
    });

    this.showEditor.set(true);
  }

  closeEditor() {
    this.showEditor.set(false);
  }

  addPhase() {
    this.roadmapPhasesArray.push(this.fb.group({
      id: [`phase-${Date.now()}-${this.roadmapPhasesArray.length + 1}`],
      title: ['', Validators.required],
      duration: ['Weeks 1–3'],
      topicsText: [''],
      deliverable: ['']
    }));
  }
  removePhase(index: number) {
    this.roadmapPhasesArray.removeAt(index);
  }

  addSkill() {
    this.skillsArray.push(this.fb.group({
      name: ['', Validators.required],
      category: ['Core'],
      priority: ['Must-Have']
    }));
  }
  removeSkill(index: number) {
    this.skillsArray.removeAt(index);
  }

  addInterviewQuestion() {
    this.interviewQuestionsArray.push(this.fb.group({
      id: [`q-${Date.now()}-${this.interviewQuestionsArray.length + 1}`],
      question: ['', Validators.required],
      difficulty: ['Medium'],
      keyPointsText: ['']
    }));
  }
  removeInterviewQuestion(index: number) {
    this.interviewQuestionsArray.removeAt(index);
  }

  addProject() {
    this.projectsArray.push(this.fb.group({
      title: ['', Validators.required],
      difficulty: ['Intermediate'],
      techStackText: [''],
      description: ['']
    }));
  }
  removeProject(index: number) {
    this.projectsArray.removeAt(index);
  }

  addCertification() {
    this.certificationsArray.push(this.fb.control(''));
  }
  removeCertification(index: number) {
    this.certificationsArray.removeAt(index);
  }

  private splitCsv(val: string): string[] {
    return (val || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  private splitLines(val: string): string[] {
    return (val || '')
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  async saveDomain() {
    if (this.domainForm.invalid) return;
    const raw = this.domainForm.value;
    const existing = this.editingId()
      ? this.domainService.domains().find(d => d.id === this.editingId())
      : null;

    const payload: Omit<CareerDomain, 'id' | 'createdAt' | 'updatedAt'> = {
      slug: slugifyDomainTitle(raw.slug || raw.title),
      title: (raw.title || '').trim(),
      category: (raw.category || 'Software & Engineering').trim(),
      tagline: (raw.tagline || '').trim(),
      avgCtcRange: (raw.avgCtcRange || '').trim(),
      targetRoles: this.splitCsv(raw.targetRolesText),
      isActive: !!raw.isActive,
      sortOrder: Number(raw.sortOrder) || existing?.sortOrder || this.domainService.domains().length + 1,
      roadmapPhases: (raw.roadmapPhases || []).map((p: any, idx: number) => ({
        id: p.id || `phase-${idx + 1}`,
        title: (p.title || '').trim(),
        duration: (p.duration || '').trim(),
        topics: this.splitCsv(p.topicsText),
        deliverable: (p.deliverable || '').trim()
      })),
      skills: (raw.skills || []).map((s: any) => ({
        name: (s.name || '').trim(),
        category: s.category as SkillCategory,
        priority: s.priority as SkillPriority
      })),
      mockPrep: {
        codingFocus: (raw.codingFocus || '').trim(),
        quizTopics: this.splitCsv(raw.quizTopicsText),
        interviewQuestions: (raw.interviewQuestions || []).map((q: any, idx: number) => ({
          id: q.id || `q-${idx + 1}`,
          question: (q.question || '').trim(),
          difficulty: q.difficulty as QuestionDifficulty,
          keyPoints: this.splitLines(q.keyPointsText)
        })),
        quizQuestions: existing?.mockPrep?.quizQuestions || []
      },
      projects: (raw.projects || []).map((pr: any) => ({
        title: (pr.title || '').trim(),
        difficulty: pr.difficulty as ProjectDifficulty,
        techStack: this.splitCsv(pr.techStackText),
        description: (pr.description || '').trim()
      })),
      certifications: (raw.certifications || []).map((c: string) => (c || '').trim()).filter(Boolean)
    };

    const result = this.editingId()
      ? await this.domainService.updateDomain(this.editingId()!, payload)
      : await this.domainService.createDomain(payload);

    if (result) {
      this.closeEditor();
    }
  }

  async onDuplicate(domain: CareerDomain) {
    await this.domainService.duplicateDomain(domain);
  }

  async onToggleStatus(domain: CareerDomain) {
    await this.domainService.toggleDomainStatus(domain.id, !domain.isActive);
  }

  async move(id: string, direction: 'up' | 'down') {
    await this.domainService.moveDomain(id, direction);
  }

  confirmDelete(domain: CareerDomain) {
    this.deletingDomain.set(domain);
  }

  async executeDelete() {
    const target = this.deletingDomain();
    if (!target) return;
    const ok = await this.domainService.deleteDomain(target.id);
    if (ok) {
      this.deletingDomain.set(null);
    }
  }

  async onSeedDefaults() {
    await this.domainService.seedDefaultDomains();
  }
}
