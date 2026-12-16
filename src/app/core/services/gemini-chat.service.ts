import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { CareerDomainService } from './career-domain.service';
import { JobService } from './job.service';
import { ApplicationService } from './application.service';
import { StudentService } from './student.service';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isStreaming?: boolean;
}

export interface GroundingDriveSummary {
  title: string;
  company: string;
  salary: string;
  status: string;
  location: string;
  employmentType: string;
  deadline: string;
  applicantsCount: number;
  skills: string[];
}

@Injectable({
  providedIn: 'root'
})
export class GeminiChatService {
  private authService = inject(AuthService);
  private supabaseService = inject(SupabaseService);
  private domainService = inject(CareerDomainService);
  private jobService = inject(JobService);
  private applicationService = inject(ApplicationService);
  private studentService = inject(StudentService);

  private activeUserId: string | null = null;
  private activeAbortController: AbortController | null = null;
  private userAborted = false;

  readonly messages = signal<CopilotMessage[]>([]);
  readonly isGenerating = signal<boolean>(false);
  readonly lastError = signal<string | null>(null);

  private lastFailedPromptSignal = signal<string | null>(null);
  readonly canRetry = computed(() => Boolean(this.lastError() && this.lastFailedPromptSignal()));
  readonly isStreamingText = computed(() =>
    this.messages().some(m => m.isStreaming && m.text.length > 0)
  );

  constructor() {
    // Isolate and restore chat thread per authenticated user via sessionStorage
    effect(
      () => {
        const uid = this.authService.currentUser()?.id || null;
        if (uid !== this.activeUserId) {
          this.stopStreaming(true);
          this.activeUserId = uid;
          this.lastError.set(null);
          this.lastFailedPromptSignal.set(null);
          this.messages.set(uid ? this.loadSessionMessages(uid) : []);
        }
      },
      { allowSignalWrites: true }
    );
  }

  private getSessionStorageKey(userId: string): string {
    return `careernexus_copilot_${userId}`;
  }

  private loadSessionMessages(userId: string): CopilotMessage[] {
    try {
      const raw = sessionStorage.getItem(this.getSessionStorageKey(userId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (m: any) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .map((m: any) => ({
          id: String(m.id || `m-${Date.now()}`),
          role: m.role,
          text: m.text,
          timestamp: String(m.timestamp || new Date().toISOString()),
          isStreaming: false
        }));
    } catch {
      return [];
    }
  }

  private persistSessionMessages(list: CopilotMessage[]): void {
    const uid = this.authService.currentUser()?.id || this.activeUserId;
    if (!uid) return;
    try {
      const sanitized = list
        .filter(m => m.text.trim().length > 0)
        .slice(-30)
        .map(({ isStreaming, ...rest }) => ({ ...rest, isStreaming: false }));
      sessionStorage.setItem(this.getSessionStorageKey(uid), JSON.stringify(sanitized));
    } catch {
      // ignore storage quota errors
    }
  }

  clearChat(): void {
    this.stopStreaming(true);
    this.lastError.set(null);
    this.lastFailedPromptSignal.set(null);
    this.messages.set([]);
    const uid = this.authService.currentUser()?.id || this.activeUserId;
    if (uid) {
      try {
        sessionStorage.removeItem(this.getSessionStorageKey(uid));
      } catch {
        // ignore
      }
    }
  }

  stopStreaming(silent = false): void {
    if (this.activeAbortController) {
      this.userAborted = true;
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }

    if (!silent) {
      this.finalizeStreamingMessages();
      this.isGenerating.set(false);
    }
  }

  private finalizeStreamingMessages(): void {
    let changed = false;
    const cleaned: CopilotMessage[] = [];
    for (const msg of this.messages()) {
      if (msg.isStreaming) {
        changed = true;
        if (msg.text.trim().length > 0) {
          cleaned.push({ ...msg, isStreaming: false });
        }
      } else {
        cleaned.push(msg);
      }
    }
    if (changed) {
      this.messages.set(cleaned);
      this.persistSessionMessages(cleaned);
    }
  }

  async retryLastPrompt(): Promise<void> {
    const prompt = this.lastFailedPromptSignal();
    if (!prompt || this.isGenerating()) return;
    await this.sendMessage(prompt, true);
  }

  private async getAccessToken(): Promise<string> {
    const auth = this.supabaseService.auth;
    if (!auth) {
      throw new Error('Authentication client is not configured.');
    }

    const sessionRes = await auth.getSession();
    let token = sessionRes?.data?.session?.access_token || '';

    if (!token) {
      const refreshRes = await auth.refreshSession();
      token = refreshRes?.data?.session?.access_token || '';
    }

    if (!token) {
      throw new Error('Your session has expired. Please sign in again to continue.');
    }

    return token;
  }

  /**
   * Builds a live, deduplicated Workspace Grounding Snapshot for systemInstruction.
   */
  async buildGroundingSnapshot(): Promise<{
    promptContext: string;
    role: string;
    domainTitle: string | null;
    readinessPct: number;
    activeJobsSummary: GroundingDriveSummary[];
  }> {
    const user = this.authService.currentUser();
    const role = this.authService.activeRole();
    const student = this.studentService.currentStudent();
    const selectedDomain = this.domainService.selectedDomain();
    const activeDomains = await firstValueFrom(this.domainService.activeDomains$);

    const profileSkills = (student?.skills || []).map(s => s.trim()).filter(Boolean);
    const completedSet = new Set(this.domainService.completedSkills().map(s => s.toLowerCase().trim()));
    const profileSkillsLower = profileSkills.map(s => s.toLowerCase());

    const completedSkills: string[] = [];
    const missingMustHaveSkills: string[] = [];
    const missingOtherSkills: string[] = [];

    if (selectedDomain) {
      for (const sk of selectedDomain.skills || []) {
        const lower = sk.name.toLowerCase().trim();
        const isDone =
          completedSet.has(lower) ||
          profileSkillsLower.some(ps => lower.includes(ps) || ps.includes(lower));
        if (isDone) {
          completedSkills.push(sk.name);
        } else if (sk.priority === 'Must-Have') {
          missingMustHaveSkills.push(sk.name);
        } else {
          missingOtherSkills.push(sk.name);
        }
      }
    }

    const readinessPct = this.domainService.getDomainReadinessPct(selectedDomain, profileSkills);

    const rawDrives = this.jobService.jobs() || this.jobService.activeJobs() || [];
    const seenDriveIds = new Set<string>();
    const seenTitleCompany = new Set<string>();
    const deduplicatedDrives = rawDrives
      .filter(j => {
        if (!j) return false;
        const id = (j.id || '').trim();
        const titleCompanyKey = `${(j.title || '').trim().toLowerCase()}-${(j.companyName || '').trim().toLowerCase()}`;
        if ((id && seenDriveIds.has(id)) || seenTitleCompany.has(titleCompanyKey)) {
          return false;
        }
        if (id) seenDriveIds.add(id);
        seenTitleCompany.add(titleCompanyKey);
        return true;
      })
      .slice(0, 12);

    const formatDeadline = (iso?: string): string => {
      if (!iso) return 'Not specified';
      const parsed = new Date(iso);
      if (Number.isNaN(parsed.getTime())) return iso;
      return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const activeJobsSummary: GroundingDriveSummary[] = deduplicatedDrives.map(j => ({
      title: j.title,
      company: j.companyName,
      salary: j.salary || 'Competitive',
      status: j.status || 'Active',
      location: j.location || 'Remote / Hybrid',
      employmentType: j.employmentType || 'Full Time',
      deadline: formatDeadline(j.applicationDeadline),
      applicantsCount: typeof j.applicantsCount === 'number' ? j.applicantsCount : 0,
      skills: (j.requiredSkills || []).slice(0, 6)
    }));

    const userApps =
      role === 'student'
        ? this.applicationService.studentApplications()
        : this.applicationService.applications();

    const roadmapPhases = (selectedDomain?.roadmapPhases || []).map(p => ({
      title: p.title,
      duration: p.duration,
      deliverable: p.deliverable
    }));

    const mockTopics = selectedDomain?.mockPrep?.quizTopics || [];
    const sampleQuestions = (selectedDomain?.mockPrep?.interviewQuestions || [])
      .slice(0, 4)
      .map(q => `[${q.difficulty}] ${q.question}`);

    const snapshotLines = [
      `USER PROFILE: ${user?.fullName || 'User'} (${user?.email || 'N/A'}) | Active Role: ${role.toUpperCase()}`,
      role === 'student'
        ? `STUDENT RECORD: CGPA=${student?.cgpa ?? 'N/A'}, Dept=${student?.department || 'N/A'}, Skills=[${profileSkills.join(', ')}], Applications=${userApps.length}`
        : `PORTAL RECORDS: Total Applications Visible=${userApps.length}`,
      `AVAILABLE CAREER DOMAINS (${activeDomains.length}): ${activeDomains.map(d => d.title).join(', ')}`,
      selectedDomain
        ? [
            `ACTIVE CAREER HUB STREAM: ${selectedDomain.title} (${selectedDomain.category}) | Avg CTC: ${selectedDomain.avgCtcRange}`,
            `TAGLINE: ${selectedDomain.tagline}`,
            `TARGET ROLES: ${selectedDomain.targetRoles.join(', ')}`,
            `SKILL READINESS: ${readinessPct}%`,
            `COMPLETED SKILLS (${completedSkills.length}): ${completedSkills.join(', ') || 'None yet'}`,
            `MISSING MUST-HAVE SKILLS (${missingMustHaveSkills.length}): ${missingMustHaveSkills.join(', ') || 'None'}`,
            `MISSING GOOD-TO-HAVE SKILLS (${missingOtherSkills.length}): ${missingOtherSkills.join(', ') || 'None'}`,
            `ROADMAP PHASES: ${roadmapPhases.map(p => `${p.title} (${p.duration}) -> ${p.deliverable}`).join(' | ')}`,
            `MOCK PREP TOPICS: ${mockTopics.join(', ')}`,
            `SAMPLE INTERVIEW QUESTIONS: ${sampleQuestions.join(' || ')}`
          ].join('\n')
        : 'ACTIVE CAREER HUB STREAM: None selected yet in Career Hub.',
      `PLACEMENT DRIVES (${activeJobsSummary.length} unique): ${
        activeJobsSummary
          .map(
            j =>
              `${j.title} @ ${j.company} | Status: ${j.status} | CTC: ${j.salary} | ${j.location} (${j.employmentType}) | Deadline: ${j.deadline} | Applicants: ${j.applicantsCount} | Required Skills: [${j.skills.join(', ')}]`
          )
          .join(' || ') || 'None loaded'
      }`
    ];

    return {
      promptContext: snapshotLines.join('\n'),
      role,
      domainTitle: selectedDomain?.title || null,
      readinessPct,
      activeJobsSummary
    };
  }

  async sendMessage(userText: string, isRetry = false): Promise<void> {
    const cleanText = (userText || '').trim();
    if (!cleanText || this.isGenerating()) return;

    this.userAborted = false;
    this.lastError.set(null);

    let conversationHistory = this.messages().filter(m => !m.isStreaming && m.text.trim().length > 0);
    const lastMessage = conversationHistory[conversationHistory.length - 1];

    if (!isRetry || !lastMessage || lastMessage.role !== 'user' || lastMessage.text !== cleanText) {
      const userMsg: CopilotMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cleanText,
        timestamp: new Date().toISOString()
      };
      conversationHistory = [...conversationHistory, userMsg];
      this.messages.set(conversationHistory);
      this.persistSessionMessages(conversationHistory);
    }

    this.isGenerating.set(true);
    const assistantId = `a-${Date.now()}`;
    let insertedAssistant = false;
    let streamedTextLength = 0;

    try {
      const accessToken = await this.getAccessToken();
      const snapshot = await this.buildGroundingSnapshot();

      const systemInstruction =
        `You are CareerNexus AI Copilot, a warm, helpful, and versatile conversational AI assistant (just like ChatGPT or Gemini).\n\n` +
        `HOW TO RESPOND:\n` +
        `- Open to Every Topic: Help naturally and thoroughly with anything the user brings up—casual conversations, general knowledge, coding and debugging, study topics, writing or email drafts, brainstorming, mock interview prep, and career advice.\n` +
        `- Clear, Easy-to-Understand Style: Explain answers in plain, friendly, everyday language like a smart mentor helping a friend. Break complex ideas down step-by-step using short paragraphs, clear bullet points, and runnable examples for code questions.\n` +
        `- Multi-Turn Awareness: Keep full continuity with earlier messages in the conversation when answering follow-up questions.\n\n` +
        `OPTIONAL CAREERNEXUS REFERENCE DATA:\n` +
        `- The snapshot below contains the user's live CareerNexus profile, active Career Hub stream, skill readiness, roadmap, and placement drives purely as background context.\n` +
        `- Do NOT bring up CareerNexus stats, domains, or drives during general, coding, or casual chats unless relevant or asked.\n` +
        `- When the user DOES ask about their career stream, skills, roadmap, mock prep, or placement drives, answer accurately using ONLY the live records listed below—never invent companies, drives, statuses, or metrics.\n\n` +
        `--- LIVE CAREERNEXUS REFERENCE SNAPSHOT ---\n${snapshot.promptContext}`;

      const recentTurns = conversationHistory
        .filter(m => m.id !== 'welcome')
        .slice(-20)
        .map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }]
        }));

      this.activeAbortController = new AbortController();

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          contents: recentTurns,
          systemInstruction
        }),
        signal: this.activeAbortController.signal
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      if (!response.ok) {
        let errorMessage = `Request failed (HTTP ${response.status}).`;
        if (contentType.includes('application/json')) {
          const errJson = await response.json().catch(() => null);
          if (errJson?.error) {
            errorMessage = errJson.error;
          }
        } else if (response.status === 404) {
          errorMessage = 'AI streaming endpoint (/api/gemini) was not found in this environment.';
        }
        throw new Error(errorMessage);
      }

      if (!contentType.includes('text/event-stream')) {
        if (contentType.includes('application/json')) {
          const json = await response.json().catch(() => null);
          if (json?.text) {
            const finalizedMsg: CopilotMessage = {
              id: assistantId,
              role: 'assistant',
              text: json.text,
              timestamp: new Date().toISOString(),
              isStreaming: false
            };
            const next = [...conversationHistory, finalizedMsg];
            this.messages.set(next);
            this.persistSessionMessages(next);
            this.lastFailedPromptSignal.set(null);
            return;
          }
        }
        throw new Error('AI streaming endpoint (/api/gemini) is unavailable in this environment.');
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const assistantPlaceholder: CopilotMessage = {
        id: assistantId,
        role: 'assistant',
        text: '',
        timestamp: new Date().toISOString(),
        isStreaming: true
      };
      this.messages.set([...conversationHistory, assistantPlaceholder]);
      insertedAssistant = true;

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let streamError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const dataStr = line.slice(5).trim();
          if (!dataStr || dataStr === '[DONE]') continue;

          let parsed: any = null;
          try {
            parsed = JSON.parse(dataStr);
          } catch {
            continue;
          }

          if (parsed?.error) {
            streamError = parsed.error;
            break;
          }

          if (typeof parsed?.text === 'string' && parsed.text.length > 0) {
            streamedTextLength += parsed.text.length;
            this.messages.update(list =>
              list.map(m => (m.id === assistantId ? { ...m, text: m.text + parsed.text } : m))
            );
          }
        }

        if (streamError) {
          throw new Error(streamError);
        }
      }

      if (streamedTextLength === 0 && !this.userAborted) {
        throw new Error('No response content was streamed from Gemini.');
      }

      this.finalizeStreamingMessages();
      this.lastFailedPromptSignal.set(null);
    } catch (err: any) {
      if (insertedAssistant) {
        this.finalizeStreamingMessages();
      }

      if (this.userAborted || err?.name === 'AbortError') {
        if (this.userAborted) {
          return;
        }
        this.lastFailedPromptSignal.set(cleanText);
        this.lastError.set('Request was cancelled or timed out. Please retry.');
        return;
      }

      this.lastFailedPromptSignal.set(cleanText);
      this.lastError.set(err?.message || 'Unable to reach CareerNexus AI Copilot. Please retry.');
    } finally {
      this.activeAbortController = null;
      this.isGenerating.set(false);
    }
  }
}
