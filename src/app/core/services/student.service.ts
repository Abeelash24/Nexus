import { Injectable, signal, computed, inject } from '@angular/core';
import {
  Student,
  Project,
  Certification,
  PlacementStatus,
  ParsedResumeData,
  ResumeProfileSyncRequest
} from '../models/student.model';
import { ResumeAnalysisReport } from '../models/resume.model';
import { Job } from '../models/job.model';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';
import { CareerService } from './career.service';

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private supabase = inject(SupabaseService);
  private authService = inject(AuthService);
  private toast = inject(ToastService);
  private careerService = inject(CareerService);

  private readonly LOCAL_STORAGE_KEY = 'placementconnect_students_cache';

  // Signals
  private studentsSignal = signal<Student[]>(this.loadInitialStudents());
  isLoading = signal<boolean>(false);
  isResumeUploading = signal<boolean>(false);
  isResumeAnalyzing = signal<boolean>(false);
  isResumeDeleting = signal<boolean>(false);
  isResumeSyncing = signal<boolean>(false);
  latestResumeReport = signal<ResumeAnalysisReport | null>(null);
  pendingSyncBanner = signal<boolean>(false);

  // Readonly list of all students
  students = computed(() => this.studentsSignal());

  // Active students only (not deactivated)
  activeStudents = computed(() => this.studentsSignal().filter(s => s.isActive !== false));

  // Current logged in student profile
  currentStudent = computed(() => {
    const user = this.authService.currentUser();
    if (!user) {
      return this.createEmptyStudent('guest', 'Guest Student');
    }

    const match = this.studentsSignal().find(
      s => s.userId === user.id || (s.email && s.email.toLowerCase() === user.email.toLowerCase())
    );

    const userAvatar = user.avatarUrl || match?.avatarUrl || match?.profilePhoto || undefined;

    if (match) {
      return {
        ...match,
        fullName: user.fullName || match.fullName,
        avatarUrl: userAvatar,
        profilePhoto: userAvatar || '',
        phone: user.phone || match.phone || '',
        department: user.department || match.department || 'Engineering',
        rollNumber: user.rollNumber || match.rollNumber || ''
      };
    }

    // Dynamic clean student representation for newly logged in user without hardcoded test fixtures
    return this.createEmptyStudent(
      user.id,
      user.fullName || 'Student',
      user.email,
      userAvatar,
      user.phone || '',
      user.department || 'Engineering',
      user.rollNumber || ''
    );
  });

  createEmptyStudent(
    userId: string,
    fullName: string,
    email: string = '',
    avatarUrl?: string,
    phone: string = '',
    department: string = '',
    rollNumber: string = ''
  ): Student {
    return {
      id: `s-${userId}`,
      userId: userId,
      fullName: fullName,
      email: email,
      profilePhoto: avatarUrl || '',
      avatarUrl: avatarUrl,
      phone: phone,
      department: department || 'Engineering',
      course: 'B.Tech',
      batch: '2023-2027',
      graduationYear: 2027,
      rollNumber: rollNumber,
      cgpa: 0,
      tenthPercentage: 0,
      twelfthPercentage: 0,
      skills: [],
      preferredDomain: '',
      bio: '',
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      resumeUrl: '',
      resumeFileName: '',
      resumeFileSize: undefined,
      resumeMimeType: undefined,
      resumeUpdatedAt: undefined,
      resumeAnalysis: undefined,
      placementStatus: 'Not Placed',
      profileCompletion: 0,
      isActive: true,
      projects: [],
      certifications: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  // Statistics
  stats = computed(() => {
    const list = this.studentsSignal();
    const total = list.length;
    const selected = list.filter(s => s.placementStatus === 'Selected' || s.placementStatus === 'Offer Accepted').length;
    const inProgress = list.filter(s => s.placementStatus === 'In Progress').length;
    const notPlaced = list.filter(s => s.placementStatus === 'Not Placed').length;
    const placementRate = total > 0 ? Math.round((selected / total) * 100) : 0;

    return {
      total,
      selected,
      inProgress,
      notPlaced,
      placementRate
    };
  });

  constructor() {
    this.fetchStudentsFromDatabase();
  }

  private loadInitialStudents(): Student[] {
    try {
      const stored = localStorage.getItem(this.LOCAL_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // ignore
    }
    return [];
  }

  private saveStudentsToCache(list: Student[]) {
    try {
      localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  async fetchStudentsFromDatabase() {
    const client = this.supabase.getClient();
    if (!this.supabase.isConfigured || !client) return;

    this.isLoading.set(true);
    try {
      const { data, error } = await client
        .from('students')
        .select('*')
        .order('roll_number', { ascending: true });

      if (error) {
        console.warn('Could not fetch students from Supabase:', error.message);
        return;
      }

      if (!error && data) {
        const mapped: Student[] = data.map((d: any) => this.mapDbRowToStudent(d));
        this.studentsSignal.set(mapped);
        this.saveStudentsToCache(mapped);
      }
    } catch (e) {
      console.warn('Students fetch exception:', e);
    } finally {
      this.isLoading.set(false);
    }
  }

  mapDbRowToStudent(row: any): Student {
    const avatar = row.avatar_url || row.profile_photo || undefined;
    const s: Student = {
      id: row.id,
      userId: row.user_id,
      fullName: row.full_name || '',
      email: row.email || '',
      profilePhoto: avatar || '',
      avatarUrl: avatar,
      phone: row.phone || '',
      department: row.department || '',
      departmentId: row.department_id,
      programId: row.program_id,
      batchId: row.batch_id,
      course: row.course || 'B.Tech',
      batch: row.batch || '2023-2027',
      graduationYear: row.graduation_year || 2027,
      rollNumber: row.roll_number || '',
      cgpa: row.cgpa !== null && row.cgpa !== undefined ? Number(row.cgpa) : 0,
      tenthPercentage: row.tenth_percentage !== null && row.tenth_percentage !== undefined ? Number(row.tenth_percentage) : 0,
      twelfthPercentage: row.twelfth_percentage !== null && row.twelfth_percentage !== undefined ? Number(row.twelfth_percentage) : 0,
      skills: Array.isArray(row.skills) ? row.skills : [],
      preferredDomain: row.preferred_domain || '',
      bio: row.bio || '',
      githubUrl: row.github_url || '',
      linkedinUrl: row.linkedin_url || '',
      portfolioUrl: row.portfolio_url || '',
      resumeUrl: row.resume_url || '',
      resumeFileName: row.resume_file_name || '',
      resumeFileSize: row.resume_file_size !== null && row.resume_file_size !== undefined ? Number(row.resume_file_size) : undefined,
      resumeMimeType: row.resume_mime_type || undefined,
      resumeUpdatedAt: row.resume_updated_at || undefined,
      resumeAnalysis: row.resume_analysis || row.custom_fields?.resume_analysis || undefined,
      placementStatus: (row.placement_status as PlacementStatus) || 'Not Placed',
      placedCompany: row.placed_company || '',
      placedPackage: row.placed_package || '',
      profileCompletion: 0,
      isActive: row.is_active ?? true,
      projects: Array.isArray(row.projects) ? row.projects : [],
      certifications: Array.isArray(row.certifications) ? row.certifications : [],
      customFields: row.custom_fields || {},
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    s.profileCompletion = this.calculateProfileCompletion(s);
    return s;
  }

  async loadStudentForCurrentUser(): Promise<Student | null> {
    const auth = this.supabase.auth;
    const client = this.supabase.getClient();
    if (!this.supabase.isConfigured || !client) return null;

    try {
      let user = this.authService.currentUser();
      if (!user && auth) {
        const { data: { user: authUser } } = await auth.getUser();
        if (authUser) {
          user = {
            id: authUser.id,
            email: authUser.email || '',
            role: (authUser.user_metadata?.['role'] as any) || 'student',
            fullName: authUser.user_metadata?.['full_name'] || '',
            avatarUrl: authUser.user_metadata?.['avatar_url'] || undefined,
            createdAt: authUser.created_at
          };
        }
      }

      if (!user) return null;

      const { data: sRow, error: sErr } = await client
        .from('students')
        .select('*')
        .or(`user_id.eq.${user.id},email.ilike.${user.email}`)
        .maybeSingle();

      const { data: uRow } = await client
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (sRow) {
        const student = this.mapDbRowToStudent(sRow);
        if (uRow) {
          student.fullName = uRow.full_name || student.fullName;
          student.avatarUrl = uRow.avatar_url || student.avatarUrl;
          student.profilePhoto = uRow.avatar_url || student.profilePhoto;
          student.phone = uRow.phone || student.phone;
          student.department = uRow.department || student.department;
          student.rollNumber = uRow.roll_number || student.rollNumber;
        }
        student.profileCompletion = this.calculateProfileCompletion(student);
        this.addStudentDirectly(student);
        return student;
      } else if (uRow) {
        const empty = this.createEmptyStudent(
          user.id,
          uRow.full_name || user.email?.split('@')[0] || 'Student',
          user.email || '',
          uRow.avatar_url,
          uRow.phone || '',
          uRow.department || '',
          uRow.roll_number || ''
        );
        this.addStudentDirectly(empty);
        return empty;
      }
    } catch (err) {
      console.warn('Could not load student for current user:', err);
    }
    return null;
  }

  getStudentById(id: string): Student | undefined {
    return this.studentsSignal().find(s => s.id === id || s.userId === id);
  }

  addStudentDirectly(student: Student) {
    this.studentsSignal.update(list => [student, ...list.filter(s => s.id !== student.id && s.rollNumber !== student.rollNumber)]);
    this.saveStudentsToCache(this.studentsSignal());
  }

  updateStudentDirectly(id: string, updates: Partial<Student>) {
    this.studentsSignal.update(list =>
      list.map(s => (s.id === id || s.userId === id) ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s)
    );
    this.saveStudentsToCache(this.studentsSignal());
  }

  removeStudentDirectly(id: string) {
    this.studentsSignal.update(list => list.filter(s => s.id !== id && s.userId !== id));
    this.saveStudentsToCache(this.studentsSignal());
  }

  async updateCurrentStudentProfile(profile: Partial<Student>, options?: { silent?: boolean }) {
    const result = await this.persistCurrentStudent(profile);
    if (!options?.silent) {
      if (result.success) {
        this.toast.success('Profile Updated', 'Your student career profile has been saved successfully.');
      } else {
        this.toast.error('Save Failed', result.error || 'Could not save profile changes to database.');
      }
    }
  }

  private async persistCurrentStudent(profile: Partial<Student>): Promise<{ success: boolean; student: Student; error?: string }> {
    const current = this.currentStudent();
    const updated: Student = {
      ...current,
      ...profile,
      updatedAt: new Date().toISOString()
    };
    updated.profileCompletion = this.calculateProfileCompletion(updated);

    const commitLocal = (nextStudent: Student) => {
      this.studentsSignal.update(list => {
        const exists = list.some(s =>
          s.id === nextStudent.id ||
          s.userId === nextStudent.userId ||
          (s.email && nextStudent.email && s.email.toLowerCase() === nextStudent.email.toLowerCase())
        );
        if (exists) {
          return list.map(s =>
            (s.id === nextStudent.id || s.userId === nextStudent.userId || (s.email && nextStudent.email && s.email.toLowerCase() === nextStudent.email.toLowerCase()))
              ? nextStudent
              : s
          );
        }
        return [nextStudent, ...list];
      });
      this.saveStudentsToCache(this.studentsSignal());
    };

    const client = this.supabase.getClient();
    if (!this.supabase.isConfigured || !client || !updated.userId || updated.userId === 'guest') {
      commitLocal(updated);
      return { success: true, student: updated };
    }

    try {
      const mergedCustomFields: Record<string, any> = {
        ...(updated.customFields || {})
      };
      if (updated.resumeAnalysis === null) {
        delete mergedCustomFields['resume_analysis'];
      } else if (updated.resumeAnalysis !== undefined) {
        mergedCustomFields['resume_analysis'] = updated.resumeAnalysis;
      }

      const payload: any = {
        full_name: updated.fullName,
        bio: updated.bio,
        cgpa: updated.cgpa,
        phone: updated.phone,
        department: updated.department,
        graduation_year: updated.graduationYear,
        github_url: updated.githubUrl,
        linkedin_url: updated.linkedinUrl,
        portfolio_url: updated.portfolioUrl,
        resume_url: updated.resumeUrl,
        resume_file_name: updated.resumeFileName || '',
        resume_file_size: updated.resumeFileSize ?? null,
        resume_mime_type: updated.resumeMimeType ?? null,
        resume_updated_at: updated.resumeUpdatedAt ?? null,
        resume_analysis: updated.resumeAnalysis ?? null,
        skills: updated.skills,
        preferred_domain: updated.preferredDomain,
        profile_completion: updated.profileCompletion,
        projects: updated.projects,
        certifications: updated.certifications,
        custom_fields: mergedCustomFields,
        updated_at: updated.updatedAt
      };

      if (updated.avatarUrl || updated.profilePhoto) {
        payload.avatar_url = updated.avatarUrl || updated.profilePhoto;
        payload.profile_photo = updated.avatarUrl || updated.profilePhoto;
      }

      const stripExtendedResumeColumns = (rawPayload: any) => {
        const clone = { ...rawPayload };
        delete clone.resume_file_size;
        delete clone.resume_mime_type;
        delete clone.resume_updated_at;
        delete clone.resume_analysis;
        return clone;
      };

      const isMissingColumnError = (err: any) =>
        /column.*does not exist|schema cache|Could not find the '/i.test(err?.message || '');

      let writePayload = payload;
      let { data: updatedRows, error } = await client
        .from('students')
        .update(writePayload)
        .eq('user_id', updated.userId)
        .select('*');

      if (error && isMissingColumnError(error)) {
        writePayload = stripExtendedResumeColumns(payload);
        const retry = await client
          .from('students')
          .update(writePayload)
          .eq('user_id', updated.userId)
          .select('*');
        updatedRows = retry.data;
        error = retry.error;
      }

      if (error || !updatedRows || updatedRows.length === 0) {
        const upsertPayload = {
          ...writePayload,
          user_id: updated.userId,
          email: updated.email,
          roll_number: updated.rollNumber,
          department: updated.department || 'Engineering'
        };
        let upsertRes = await client
          .from('students')
          .upsert(upsertPayload, { onConflict: 'user_id' })
          .select('*');

        if (upsertRes.error && isMissingColumnError(upsertRes.error)) {
          upsertRes = await client
            .from('students')
            .upsert(stripExtendedResumeColumns(upsertPayload), { onConflict: 'user_id' })
            .select('*');
        }

        if (upsertRes.error) {
          return {
            success: false,
            student: current,
            error: upsertRes.error.message || 'Database rejected student update.'
          };
        }
        updatedRows = upsertRes.data;
      }

      // Sync shared fields to public.users
      if (updated.userId) {
        await client.from('users').update({
          ...(payload.avatar_url ? { avatar_url: payload.avatar_url } : {}),
          full_name: updated.fullName,
          phone: updated.phone
        }).eq('id', updated.userId);
      }

      const finalStudent = updatedRows?.[0]
        ? {
            ...updated,
            id: updatedRows[0].id || updated.id,
            customFields: mergedCustomFields
          }
        : { ...updated, customFields: mergedCustomFields };

      commitLocal(finalStudent);
      return { success: true, student: finalStudent };
    } catch (err: any) {
      console.warn('Student profile update DB exception:', err);
      return {
        success: false,
        student: current,
        error: err?.message || 'Unexpected database error while saving student profile.'
      };
    }
  }

  async uploadAvatarFile(file: File): Promise<string | null> {
    const current = this.currentStudent();
    let uploadedUrl = '';

    if (this.supabase.isConfigured && this.supabase.getClient()) {
      const ext = file.name.split('.').pop() || 'png';
      const fileName = `student_${current.rollNumber || current.userId}_${Date.now()}.${ext}`;
      const res = await this.supabase.uploadFile('avatars', fileName, file);
      if (res) {
        uploadedUrl = res.url;
      }
    }

    if (!uploadedUrl) {
      uploadedUrl = URL.createObjectURL(file);
    }

    await this.updateCurrentStudentProfile({
      avatarUrl: uploadedUrl,
      profilePhoto: uploadedUrl
    });

    this.authService.updateUserSessionData({
      avatarUrl: uploadedUrl
    });

    this.toast.success('Avatar Updated', 'Your profile picture has been updated across AXIOM.');
    return uploadedUrl;
  }

  async bulkImportStudents(students: any[]): Promise<{ success: boolean; data?: any; error?: string }> {
    const client = this.supabase.getClient();
    if (!this.supabase.isConfigured || !client) {
      return { success: false, error: 'Database connection not available.' };
    }

    try {
      const { data, error } = await client.rpc('admin_bulk_create_students', {
        p_students: students
      });

      if (error) {
        return { success: false, error: error.message };
      }

      await this.fetchStudentsFromDatabase();
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Bulk student import failed.' };
    }
  }

  private readonly MAX_RESUME_BYTES = 10 * 1024 * 1024; // 10 MB

  validateResumeFile(file: File | null | undefined): { valid: boolean; mimeType: string; error?: string } {
    if (!file) {
      return { valid: false, mimeType: '', error: 'Please select a resume file to upload.' };
    }
    const lowerName = (file.name || '').toLowerCase();
    const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
    const isDocx =
      lowerName.endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const isDoc = lowerName.endsWith('.doc') || file.type === 'application/msword';

    if (!isPdf && !isDocx && !isDoc) {
      return {
        valid: false,
        mimeType: '',
        error: 'Unsupported format. Please upload a PDF, DOCX, or DOC resume.'
      };
    }

    if (file.size <= 0) {
      return { valid: false, mimeType: '', error: 'The selected file is empty (0 bytes).' };
    }

    if (file.size > this.MAX_RESUME_BYTES) {
      return {
        valid: false,
        mimeType: '',
        error: `File exceeds 10 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB selected).`
      };
    }

    const mimeType = isPdf
      ? 'application/pdf'
      : isDocx
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/msword';

    return { valid: true, mimeType };
  }

  /**
   * Shared Upload / Atomic Replace & Analysis flow used across both
   * ResumeAnalyzerComponent and StudentProfileComponent.
   * Does NOT mutate Student Profile sections automatically until user confirms Sync.
   */
  async uploadOrReplaceResume(
    file: File,
    targetJob?: Job
  ): Promise<{
    success: boolean;
    filePath?: string;
    parsedData?: ParsedResumeData;
    report?: ResumeAnalysisReport;
    parseFailed?: boolean;
    error?: string;
  }> {
    const validation = this.validateResumeFile(file);
    if (!validation.valid) {
      this.toast.error('Invalid Resume File', validation.error || 'Please upload a valid PDF or DOCX resume.');
      return { success: false, error: validation.error };
    }

    const current = this.currentStudent();
    const client = this.supabase.getClient();
    const isReplacement = Boolean(current.resumeUrl || current.resumeFileName);

    if (!this.supabase.isConfigured || !client || !current.userId || current.userId === 'guest') {
      this.toast.error('Authentication Required', 'Please sign in as a student to upload your resume.');
      return { success: false, error: 'Supabase client unavailable or user not signed in.' };
    }

    const previousPath = current.resumeUrl
      ? this.supabase.extractStoragePath('resumes', current.resumeUrl)
      : '';

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${current.userId}/${Date.now()}_${safeName}`;
    const uploadedAt = new Date().toISOString();

    this.isResumeUploading.set(true);
    try {
      const { error: uploadErr } = await client.storage.from('resumes').upload(storagePath, file, {
        upsert: false,
        contentType: validation.mimeType
      });

      if (uploadErr) {
        const msg = /mime|content[- ]type|not allowed/i.test(uploadErr.message || '')
          ? 'Storage rejected this document MIME type. Upload a PDF or apply the updated resume storage SQL migration.'
          : uploadErr.message || 'Could not upload resume file to storage.';
        this.toast.error('Upload Failed', msg);
        return { success: false, error: msg };
      }

      // Commit file pointer & metadata to DB BEFORE removing previous file
      const dbResult = await this.persistCurrentStudent({
        resumeUrl: storagePath,
        resumeFileName: file.name,
        resumeFileSize: file.size,
        resumeMimeType: validation.mimeType,
        resumeUpdatedAt: uploadedAt
      });

      if (!dbResult.success) {
        // Atomic rollback of newly uploaded orphan object
        await this.supabase.deleteStorageFile('resumes', storagePath);
        const errMsg = dbResult.error || 'Could not save resume metadata to your profile.';
        this.toast.error('Database Save Failed', errMsg);
        return { success: false, error: errMsg };
      }

      // Delete old object strictly after DB commit succeeds
      if (previousPath && previousPath !== storagePath && !previousPath.startsWith('blob:')) {
        try {
          await this.supabase.deleteStorageFile('resumes', previousPath);
        } catch (cleanupErr) {
          console.warn('Non-blocking cleanup warning for old resume:', cleanupErr);
        }
      }

      this.isResumeUploading.set(false);
      this.isResumeAnalyzing.set(true);

      const analysisOutcome = await this.runResumeParseAndReport(
        dbResult.student,
        storagePath,
        file.name,
        file.size,
        validation.mimeType,
        file,
        targetJob
      );

      this.latestResumeReport.set(analysisOutcome.report);
      this.pendingSyncBanner.set(true);

      await this.persistCurrentStudent({
        resumeAnalysis: analysisOutcome.report
      });

      if (analysisOutcome.parseStatus === 'failed') {
        this.toast.warning(
          isReplacement ? 'Resume Replaced (Parse Limited)' : 'Resume Saved (Parse Limited)',
          'Your file is stored safely, but automatic text parsing needs manual review or Re-analyze.'
        );
      } else {
        this.toast.success(
          isReplacement ? 'Resume Replaced & Analyzed' : 'Resume Uploaded & Analyzed',
          `Review extracted insights for "${file.name}" before syncing to your Student Profile.`
        );
      }

      return {
        success: true,
        filePath: storagePath,
        parsedData: analysisOutcome.parsedData,
        report: analysisOutcome.report,
        parseFailed: analysisOutcome.parseStatus === 'failed'
      };
    } catch (err: any) {
      const msg = err?.message || 'Unexpected error during resume upload.';
      this.toast.error('Resume Upload Error', msg);
      return { success: false, error: msg };
    } finally {
      this.isResumeUploading.set(false);
      this.isResumeAnalyzing.set(false);
    }
  }

  /**
   * Re-runs analysis against the currently stored resume in Supabase Storage
   * without altering existing profile fields.
   */
  async reanalyzeCurrentResume(targetJob?: Job): Promise<{
    success: boolean;
    report?: ResumeAnalysisReport;
    parsedData?: ParsedResumeData;
    error?: string;
  }> {
    const current = this.currentStudent();
    if (!current.resumeUrl) {
      return { success: false, error: 'No stored resume found to analyze.' };
    }

    const storagePath = this.supabase.extractStoragePath('resumes', current.resumeUrl);
    this.isResumeAnalyzing.set(true);
    try {
      const blob = await this.supabase.downloadFileBlob('resumes', storagePath);
      const outcome = await this.runResumeParseAndReport(
        current,
        storagePath,
        current.resumeFileName || 'Resume.pdf',
        current.resumeFileSize || blob?.size,
        current.resumeMimeType || blob?.type,
        blob || undefined,
        targetJob
      );

      this.latestResumeReport.set(outcome.report);
      await this.persistCurrentStudent({
        resumeAnalysis: outcome.report
      });

      if (outcome.parseStatus === 'failed') {
        this.toast.warning('Re-analysis Completed with Warnings', outcome.parseError || 'Limited text extracted.');
      } else {
        this.toast.success('Resume Re-analyzed', `Updated ATS score and keyword matches for ${targetJob?.companyName || 'Target Role'}.`);
      }

      return { success: true, report: outcome.report, parsedData: outcome.parsedData };
    } catch (err: any) {
      const msg = err?.message || 'Could not re-analyze stored resume.';
      this.toast.error('Analysis Failed', msg);
      return { success: false, error: msg };
    } finally {
      this.isResumeAnalyzing.set(false);
    }
  }

  /**
   * Returns a signed preview URL (1 hour) for private bucket objects, or downloads a Blob URL fallback.
   */
  async getResumePreviewUrl(): Promise<{
    url: string;
    fileName: string;
    mimeType: string;
    isObjectUrl: boolean;
  } | null> {
    const current = this.currentStudent();
    if (!current.resumeUrl) {
      return null;
    }

    const storagePath = this.supabase.extractStoragePath('resumes', current.resumeUrl);
    const fileName = current.resumeFileName || storagePath.split('/').pop() || 'Resume.pdf';
    const mimeType = current.resumeMimeType || (fileName.toLowerCase().endsWith('.docx')
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : fileName.toLowerCase().endsWith('.doc')
        ? 'application/msword'
        : 'application/pdf');

    const signed = await this.supabase.createSignedUrl('resumes', storagePath, 3600);
    if (signed) {
      return { url: signed, fileName, mimeType, isObjectUrl: false };
    }

    const blob = await this.supabase.downloadFileBlob('resumes', storagePath);
    if (blob) {
      const typedBlob = blob.type ? blob : new Blob([blob], { type: mimeType });
      return { url: URL.createObjectURL(typedBlob), fileName, mimeType, isObjectUrl: true };
    }

    if (current.resumeUrl.startsWith('http://') || current.resumeUrl.startsWith('https://')) {
      return { url: current.resumeUrl, fileName, mimeType, isObjectUrl: false };
    }

    return null;
  }

  /**
   * Removes the student's resume from Storage and clears resume fields in DB & UI state.
   * Preserves student profile skills/projects unless clearAutoFilledFields is explicitly true.
   */
  async removeResume(options: { clearAutoFilledFields?: boolean } = {}): Promise<{ success: boolean; error?: string }> {
    const current = this.currentStudent();
    const client = this.supabase.getClient();

    if (!current.resumeUrl && !current.resumeFileName) {
      this.latestResumeReport.set(null);
      this.pendingSyncBanner.set(false);
      return { success: true };
    }

    this.isResumeDeleting.set(true);
    try {
      const storagePath = current.resumeUrl
        ? this.supabase.extractStoragePath('resumes', current.resumeUrl)
        : '';

      if (storagePath && !storagePath.startsWith('blob:') && client && this.supabase.isConfigured) {
        const { error: removeErr } = await client.storage.from('resumes').remove([storagePath]);
        if (removeErr && !/not found|no such/i.test(removeErr.message || '')) {
          console.warn('Storage remove warning:', removeErr.message);
        }
      }

      const updates: Partial<Student> = {
        resumeUrl: '',
        resumeFileName: '',
        resumeFileSize: undefined,
        resumeMimeType: undefined,
        resumeUpdatedAt: undefined,
        resumeAnalysis: null
      };

      if (options.clearAutoFilledFields) {
        const trackedSkills: string[] = Array.isArray(current.customFields?.['lastResumeSyncedSkills'])
          ? current.customFields?.['lastResumeSyncedSkills']
          : [];
        const trackedProjects: string[] = Array.isArray(current.customFields?.['lastResumeSyncedProjects'])
          ? current.customFields?.['lastResumeSyncedProjects']
          : [];

        if (trackedSkills.length > 0) {
          const trackedLower = new Set(trackedSkills.map(s => s.toLowerCase().trim()));
          updates.skills = (current.skills || []).filter(s => !trackedLower.has(s.toLowerCase().trim()));
        } else {
          updates.skills = [];
        }

        if (trackedProjects.length > 0) {
          const projLower = new Set(trackedProjects.map(t => t.toLowerCase().trim()));
          updates.projects = (current.projects || []).filter(p => !projLower.has((p.title || '').toLowerCase().trim()));
        } else {
          updates.projects = [];
        }

        const nextCustom = { ...(current.customFields || {}) };
        delete nextCustom['lastResumeSyncedSkills'];
        delete nextCustom['lastResumeSyncedProjects'];
        delete nextCustom['resumeExperience'];
        delete nextCustom['resumeAchievements'];
        delete nextCustom['resume_analysis'];
        updates.customFields = nextCustom;
      }

      const res = await this.persistCurrentStudent(updates);
      if (!res.success) {
        this.toast.error('Remove Failed', res.error || 'Could not clear resume reference from database.');
        return { success: false, error: res.error };
      }

      this.latestResumeReport.set(null);
      this.pendingSyncBanner.set(false);
      this.toast.info(
        'Resume Removed',
        options.clearAutoFilledFields
          ? 'Your resume file and synced resume sections have been cleared.'
          : 'Your resume file and ATS analysis have been deleted. Your profile fields remain intact.'
      );
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Could not delete stored resume.';
      this.toast.error('Remove Failed', msg);
      return { success: false, error: msg };
    } finally {
      this.isResumeDeleting.set(false);
    }
  }

  /**
   * Two-way Profile Sync: Applies selected reviewed resume fields to Student Profile
   * using Merge (deduplicated) or Replace modes without overwriting existing data with nulls/placeholders.
   */
  async syncProfileFromResume(request: ResumeProfileSyncRequest): Promise<{
    success: boolean;
    appliedSections: string[];
    error?: string;
  }> {
    const current = this.currentStudent();
    const data = request.editedData;
    const appliedSections: string[] = [];
    const updates: Partial<Student> = {};
    const customFields: Record<string, any> = { ...(current.customFields || {}) };

    const isMeaningfulString = (val: any): val is string => {
      if (typeof val !== 'string') return false;
      const trimmed = val.trim();
      if (!trimmed) return false;
      return !/^(n\/a|na|none|null|undefined|not specified|unknown|-+)$/i.test(trimmed);
    };

    const normalizeUrl = (val: any): string | null => {
      if (!isMeaningfulString(val)) return null;
      const trimmed = val.trim();
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      if (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(trimmed)) return `https://${trimmed}`;
      return null;
    };

    if (request.applyHeadlineBio) {
      const headline = isMeaningfulString(data.headline) ? data.headline.trim() : '';
      const bio = isMeaningfulString(data.bio) ? data.bio.trim() : '';
      const combined = headline && bio && !bio.toLowerCase().includes(headline.toLowerCase())
        ? `${headline} — ${bio}`
        : (bio || headline);
      if (combined) {
        updates.bio = combined;
        if (headline && !current.preferredDomain) {
          updates.preferredDomain = headline;
        }
        appliedSections.push('Summary / Bio');
      }
    }

    if (request.applyPhone && isMeaningfulString(data.phone)) {
      const digits = data.phone.replace(/\D/g, '');
      if (digits.length >= 7 && digits.length <= 15) {
        updates.phone = data.phone.trim();
        appliedSections.push('Phone');
      }
    }

    if (request.applyLinks) {
      let linked = false;
      const gh = normalizeUrl(data.githubUrl);
      const li = normalizeUrl(data.linkedinUrl);
      const pf = normalizeUrl(data.portfolioUrl);
      if (gh) {
        updates.githubUrl = gh;
        linked = true;
      }
      if (li) {
        updates.linkedinUrl = li;
        linked = true;
      }
      if (pf) {
        updates.portfolioUrl = pf;
        linked = true;
      }
      if (linked) appliedSections.push('Profile Links');
    }

    if (request.applyEducation) {
      let eduChanged = false;
      if (isMeaningfulString(data.department)) {
        updates.department = data.department.trim();
        eduChanged = true;
      }
      if (data.graduationYear !== null && data.graduationYear !== undefined) {
        const yr = Number(data.graduationYear);
        if (!isNaN(yr) && yr >= 2000 && yr <= 2040) {
          updates.graduationYear = Math.round(yr);
          eduChanged = true;
        }
      }
      if (data.cgpa !== null && data.cgpa !== undefined) {
        const gpa = Number(data.cgpa);
        if (!isNaN(gpa) && gpa > 0 && gpa <= 10) {
          updates.cgpa = Number(gpa.toFixed(2));
          eduChanged = true;
        }
      }
      if (eduChanged) appliedSections.push('Education & CGPA');
    }

    if (request.applySkills && Array.isArray(data.skills)) {
      const cleanIncoming = data.skills
        .filter(isMeaningfulString)
        .map(s => s.trim());
      if (cleanIncoming.length > 0) {
        const map = new Map<string, string>();
        if (request.skillsMode === 'merge') {
          for (const existing of current.skills || []) {
            if (isMeaningfulString(existing)) map.set(existing.trim().toLowerCase(), existing.trim());
          }
        }
        const newlyAdded: string[] = [];
        for (const incoming of cleanIncoming) {
          const key = incoming.toLowerCase();
          if (!map.has(key)) {
            map.set(key, incoming);
            newlyAdded.push(incoming);
          }
        }
        updates.skills = Array.from(map.values());
        customFields['lastResumeSyncedSkills'] = newlyAdded.length > 0 ? newlyAdded : cleanIncoming;
        appliedSections.push(`Skills (${request.skillsMode === 'replace' ? 'Replaced' : 'Merged'})`);
      }
    }

    if (request.applyProjects && Array.isArray(data.projects)) {
      const incomingProjects: Project[] = data.projects
        .filter(p => isMeaningfulString(p?.title))
        .map((p, idx) => ({
          id: p.id || `proj-${Date.now()}-${idx}`,
          title: p.title.trim(),
          description: isMeaningfulString(p.description) ? p.description.trim() : 'Documented in uploaded resume.',
          technologies: Array.isArray(p.technologies)
            ? p.technologies.filter(isMeaningfulString).map(t => t.trim())
            : []
        }));

      if (incomingProjects.length > 0) {
        const resultProjects: Project[] = request.projectsMode === 'merge' ? [...(current.projects || [])] : [];
        const syncedTitles: string[] = [];
        for (const np of incomingProjects) {
          const exists = resultProjects.some(
            ep => (ep.title || '').trim().toLowerCase() === np.title.toLowerCase()
          );
          if (!exists) {
            resultProjects.push(np);
            syncedTitles.push(np.title);
          }
        }
        updates.projects = resultProjects;
        customFields['lastResumeSyncedProjects'] = syncedTitles.length > 0 ? syncedTitles : incomingProjects.map(p => p.title);
        appliedSections.push(`Projects (${request.projectsMode === 'replace' ? 'Replaced' : 'Merged'})`);
      }
    }

    if (request.applyCertifications && Array.isArray(data.certifications)) {
      const incomingCerts: Certification[] = data.certifications
        .filter(c => isMeaningfulString(c?.title))
        .map((c, idx) => ({
          id: c.id || `cert-${Date.now()}-${idx}`,
          title: c.title.trim(),
          issuer: isMeaningfulString(c.issuer) ? c.issuer.trim() : 'Verified Issuer',
          issueDate: isMeaningfulString(c.issueDate) ? c.issueDate.trim() : new Date().toISOString().slice(0, 10),
          credentialUrl: normalizeUrl(c.credentialUrl) || undefined
        }));

      if (incomingCerts.length > 0) {
        const resultCerts: Certification[] = request.certificationsMode === 'merge' ? [...(current.certifications || [])] : [];
        for (const nc of incomingCerts) {
          const exists = resultCerts.some(
            ec =>
              (ec.title || '').trim().toLowerCase() === nc.title.toLowerCase() &&
              (ec.issuer || '').trim().toLowerCase() === nc.issuer.toLowerCase()
          );
          if (!exists) resultCerts.push(nc);
        }
        updates.certifications = resultCerts;
        appliedSections.push(`Certifications (${request.certificationsMode === 'replace' ? 'Replaced' : 'Merged'})`);
      }
    }

    if (request.applyExperienceAchievements) {
      const exp = (data.experience || []).filter(isMeaningfulString).map(e => e.trim());
      const ach = (data.achievements || []).filter(isMeaningfulString).map(a => a.trim());
      if (exp.length > 0 || ach.length > 0) {
        if (exp.length > 0) customFields['resumeExperience'] = exp;
        if (ach.length > 0) customFields['resumeAchievements'] = ach;
        appliedSections.push('Experience & Achievements');
      }
    }

    if (appliedSections.length === 0) {
      this.toast.info('Nothing Selected to Apply', 'Select at least one non-empty section from your resume to update.');
      return { success: true, appliedSections: [] };
    }

    updates.customFields = customFields;
    this.isResumeSyncing.set(true);
    try {
      const saveRes = await this.persistCurrentStudent(updates);
      if (!saveRes.success) {
        this.toast.error('Profile Sync Failed', saveRes.error || 'Could not save synced resume data.');
        return { success: false, appliedSections: [], error: saveRes.error };
      }

      if (updates.phone || updates.department) {
        this.authService.updateUserSessionData({
          ...(updates.phone ? { phone: updates.phone } : {}),
          ...(updates.department ? { department: updates.department } : {})
        });
      }

      const refreshedReport = this.careerService.analyzeResume(saveRes.student, undefined, data);
      refreshedReport.parseStatus = 'parsed';
      this.latestResumeReport.set(refreshedReport);
      this.pendingSyncBanner.set(false);
      await this.persistCurrentStudent({ resumeAnalysis: refreshedReport });

      this.toast.success(
        'Profile Updated from Resume',
        `Applied ${appliedSections.join(', ')} to your live AXIOM profile.`
      );
      return { success: true, appliedSections };
    } catch (err: any) {
      const msg = err?.message || 'Unexpected sync error.';
      this.toast.error('Sync Failed', msg);
      return { success: false, appliedSections: [], error: msg };
    } finally {
      this.isResumeSyncing.set(false);
    }
  }

  private async runResumeParseAndReport(
    student: Student,
    storagePath: string,
    fileName: string,
    fileSize: number | undefined,
    mimeType: string | undefined,
    fileOrBlob: File | Blob | undefined,
    targetJob?: Job
  ): Promise<{
    parsedData: ParsedResumeData;
    report: ResumeAnalysisReport;
    parseStatus: 'parsed' | 'partial' | 'failed';
    parseError?: string;
  }> {
    let parsedData: ParsedResumeData | null = null;
    let parseStatus: 'parsed' | 'partial' | 'failed' = 'parsed';
    let parseError: string | undefined;

    try {
      const { data: edgeData, error: edgeError } = await this.supabase.invokeFunction<{
        success: boolean;
        data?: ParsedResumeData;
        error?: string;
      }>('parse-resume', {
        file_path: storagePath,
        file_name: fileName,
        mime_type: mimeType || 'application/pdf',
        skip_profile_write: true
      });

      if (!edgeError && edgeData?.success && edgeData?.data) {
        parsedData = { ...edgeData.data, filePath: storagePath };
      } else {
        parseError = edgeError?.message || edgeData?.error || 'Edge parser unreachable.';
      }
    } catch (invokeErr: any) {
      parseError = invokeErr?.message || 'Resume parser request failed.';
    }

    if (!parsedData && fileOrBlob) {
      const localParsed = await this.extractResumeLocally(fileOrBlob, fileName, storagePath);
      if (localParsed.extractedAnyText) {
        parsedData = localParsed.data;
        parseStatus = 'partial';
        parseError = parseError
          ? `${parseError} Used on-device text extraction for preview.`
          : undefined;
      } else {
        parseStatus = 'failed';
        parseError = parseError || 'Could not extract structured fields from this document.';
      }
    } else if (!parsedData) {
      parseStatus = 'failed';
    }

    const safeParsedData: ParsedResumeData = parsedData || {
      skills: [],
      cgpa: null,
      phone: null,
      projects: [],
      certifications: [],
      experience: [],
      achievements: [],
      filePath: storagePath
    };

    const report = this.careerService.analyzeResume(
      {
        ...student,
        resumeUrl: storagePath,
        resumeFileName: fileName,
        resumeFileSize: fileSize,
        resumeMimeType: mimeType
      },
      targetJob,
      safeParsedData
    );
    report.parseStatus = parseStatus;
    report.parseError = parseError;

    return { parsedData: safeParsedData, report, parseStatus, parseError };
  }

  /**
   * Deterministic browser-side text extractor for DOCX/DOC/plain-text PDF streams
   * used only when Edge Function is unavailable. Never invents fields not present in the file.
   */
  private async extractResumeLocally(
    fileOrBlob: File | Blob,
    fileName: string,
    storagePath: string
  ): Promise<{ extractedAnyText: boolean; data: ParsedResumeData }> {
    let text = '';
    const lowerName = (fileName || '').toLowerCase();

    try {
      const buffer = await fileOrBlob.arrayBuffer();
      if (lowerName.endsWith('.docx')) {
        text = await this.extractTextFromDocxBuffer(buffer);
      }
      if (!text) {
        const bytes = new Uint8Array(buffer);
        const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        if (lowerName.endsWith('.pdf')) {
          const literalMatches = decoded.match(/\(([^()\\]{3,120})\)/g) || [];
          text = literalMatches.map(m => m.slice(1, -1)).join(' ');
        } else {
          text = decoded.replace(/[^\x20-\x7E\r\n]+/g, ' ');
        }
      }
    } catch {
      text = '';
    }

    const cleanText = text.replace(/\s+/g, ' ').trim();
    const extractedAnyText = cleanText.length >= 25;

    if (!extractedAnyText) {
      return {
        extractedAnyText: false,
        data: { skills: [], cgpa: null, phone: null, projects: [], certifications: [], filePath: storagePath }
      };
    }

    const knownSkills = [
      'Angular', 'TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Express',
      'Python', 'Java', 'Spring Boot', 'C++', 'C#', 'Go', 'SQL', 'PostgreSQL', 'MySQL',
      'MongoDB', 'Supabase', 'Firebase', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP',
      'Tailwind CSS', 'HTML', 'CSS', 'Git', 'REST API', 'GraphQL', 'Redis', 'Linux',
      'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Figma', 'Flutter', 'Dart'
    ];
    const skills = knownSkills.filter(sk => {
      const escaped = sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(cleanText);
    });

    const cgpaMatch = cleanText.match(/(?:cgpa|gpa)\s*[:-]?\s*(\d(?:\.\d{1,2})?)/i);
    const parsedCgpa = cgpaMatch ? parseFloat(cgpaMatch[1]) : null;
    const validCgpa = parsedCgpa && parsedCgpa > 0 && parsedCgpa <= 10 ? parsedCgpa : null;

    const phoneMatch = cleanText.match(/(?:\+91[\s.-]?|\+\d{1,3}[\s.-]?)?\b[6-9]\d{9}\b|\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}/);
    const githubMatch = cleanText.match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i);
    const linkedinMatch = cleanText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i);

    const gradMatch = cleanText.match(/(?:class of|graduation|batch|expected)\s*[:-]?\s*(20\d{2})/i);
    const gradYear = gradMatch ? parseInt(gradMatch[1], 10) : null;

    return {
      extractedAnyText: true,
      data: {
        skills,
        cgpa: validCgpa,
        phone: phoneMatch ? phoneMatch[0].trim() : null,
        githubUrl: githubMatch ? githubMatch[0] : null,
        linkedinUrl: linkedinMatch ? linkedinMatch[0] : null,
        graduationYear: gradYear && gradYear >= 2000 && gradYear <= 2040 ? gradYear : null,
        projects: [],
        certifications: [],
        rawSummary: cleanText.slice(0, 260),
        filePath: storagePath
      }
    };
  }

  private async extractTextFromDocxBuffer(buffer: ArrayBuffer): Promise<string> {
    if (typeof DecompressionStream === 'undefined') return '';
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const decoder = new TextDecoder('utf-8', { fatal: false });
    let offset = 0;

    while (offset + 30 < bytes.length) {
      if (view.getUint32(offset, true) !== 0x04034b50) {
        offset++;
        continue;
      }
      const compressionMethod = view.getUint16(offset + 8, true);
      const compressedSize = view.getUint32(offset + 18, true);
      const fileNameLength = view.getUint16(offset + 26, true);
      const extraLength = view.getUint16(offset + 28, true);
      const nameStart = offset + 30;
      const nameEnd = nameStart + fileNameLength;
      const entryName = decoder.decode(bytes.slice(nameStart, nameEnd));
      const dataStart = nameEnd + extraLength;
      const dataEnd = compressedSize > 0 ? dataStart + compressedSize : dataStart;

      if (entryName === 'word/document.xml' && dataEnd <= bytes.length && compressedSize > 0) {
        const compressedBytes = bytes.slice(dataStart, dataEnd);
        let xml = '';
        if (compressionMethod === 0) {
          xml = decoder.decode(compressedBytes);
        } else if (compressionMethod === 8) {
          const ds = new DecompressionStream('deflate-raw');
          const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
          xml = await new Response(stream).text();
        }
        return xml
          .replace(/<w:p[^>]*>/g, '\n')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/\s+/g, ' ')
          .trim();
      }
      offset = Math.max(offset + 4, dataEnd);
    }
    return '';
  }

  // Backwards-compatible delegates
  async uploadResumeFile(file: File): Promise<string | null> {
    const res = await this.uploadOrReplaceResume(file);
    return res.success ? (res.filePath || this.currentStudent().resumeUrl || null) : null;
  }

  async parseResumeWithAi(file: File): Promise<{
    filePath: string;
    parsedData: ParsedResumeData;
  } | null> {
    const res = await this.uploadOrReplaceResume(file);
    if (!res.success || !res.filePath) return null;
    return {
      filePath: res.filePath,
      parsedData: res.parsedData || { skills: [], cgpa: null, phone: null, projects: [], filePath: res.filePath }
    };
  }

  async applyParsedResumeData(data: ParsedResumeData, _filePath: string, _originalFileName: string) {
    await this.syncProfileFromResume({
      editedData: data,
      applyHeadlineBio: Boolean(data.bio || data.headline),
      applyPhone: Boolean(data.phone),
      applyLinks: Boolean(data.githubUrl || data.linkedinUrl || data.portfolioUrl),
      applyEducation: Boolean(data.cgpa || data.department || data.graduationYear),
      applySkills: (data.skills || []).length > 0,
      skillsMode: 'merge',
      applyProjects: (data.projects || []).length > 0,
      projectsMode: 'merge',
      applyCertifications: (data.certifications || []).length > 0,
      certificationsMode: 'merge',
      applyExperienceAchievements: Boolean((data.experience || []).length || (data.achievements || []).length)
    });
  }

  async addProject(project: Omit<Project, 'id'>) {
    const newProj: Project = {
      ...project,
      id: `p-${Date.now()}`
    };
    const current = this.currentStudent();
    const projects = [...(current.projects || []), newProj];
    await this.updateCurrentStudentProfile({ projects });
    this.toast.success('Project Added', `"${newProj.title}" added to your profile showcase.`);
  }

  async removeProject(id: string) {
    const current = this.currentStudent();
    const projects = (current.projects || []).filter(p => p.id !== id);
    await this.updateCurrentStudentProfile({ projects });
    this.toast.info('Project Removed', 'The project has been removed from your showcase.');
  }

  async addCertification(cert: Omit<Certification, 'id'>) {
    const newCert: Certification = {
      ...cert,
      id: `cert-${Date.now()}`
    };
    const current = this.currentStudent();
    const certifications = [...(current.certifications || []), newCert];
    await this.updateCurrentStudentProfile({ certifications });
    this.toast.success('Certification Added', `"${newCert.title}" added to your verified credentials.`);
  }

  calculateProfileCompletion(s: Student): number {
    let score = 0;
    if (s.fullName) score += 10;
    if (s.profilePhoto) score += 10;
    if (s.phone) score += 5;
    if (s.bio) score += 10;
    if (s.skills && s.skills.length >= 3) score += 15;
    if (s.githubUrl) score += 10;
    if (s.linkedinUrl) score += 10;
    if (s.portfolioUrl) score += 5;
    if (s.resumeUrl || s.resumeFileName) score += 15;
    if (s.projects && s.projects.length >= 1) score += 10;
    if (s.certifications && s.certifications.length >= 1) score += 10;
    return Math.min(100, score);
  }
}
