import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { CareerDomainService } from './career-domain.service';
import { JobService } from './job.service';
import { ApplicationService } from './application.service';
import { StudentService } from './student.service';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isFallback?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class GeminiChatService {
  private authService = inject(AuthService);
  private domainService = inject(CareerDomainService);
  private jobService = inject(JobService);
  private applicationService = inject(ApplicationService);
  private studentService = inject(StudentService);

  private readonly API_KEY_STORAGE = 'careernexus_gemini_api_key';
  private readonly MESSAGES_STORAGE = 'careernexus_copilot_messages';
  private readonly DEFAULT_MODELS = [
    'gemini-3.8-flash',
    'gemini-3.8-flash-lite',
    'gemini-3.5-flash'
  ];
  private discoveredFlashModel: string | null = null;

  private apiKeySignal = signal<string>(this.loadInitialApiKey());
  readonly messages = signal<CopilotMessage[]>(this.loadInitialMessages());
  readonly isGenerating = signal<boolean>(false);

  readonly hasApiKey = computed(() => this.apiKeySignal().trim().length > 0);

  private sanitizeApiKey(key?: string | null): string {
    if (!key) return '';
    return key.trim().replace(/^['"]+|['"]+$/g, '').trim();
  }

  private loadInitialApiKey(): string {
    try {
      const stored = this.sanitizeApiKey(localStorage.getItem(this.API_KEY_STORAGE));
      if (stored) {
        return stored;
      }
    } catch {
      // ignore storage errors
    }
    return this.sanitizeApiKey(environment.geminiApiKey);
  }

  private loadInitialMessages(): CopilotMessage[] {
    try {
      const raw = localStorage.getItem(this.MESSAGES_STORAGE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  }

  private persistMessages(list: CopilotMessage[]) {
    try {
      localStorage.setItem(this.MESSAGES_STORAGE, JSON.stringify(list.slice(-30)));
    } catch {
      // ignore
    }
  }

  setApiKey(key: string): void {
    const clean = this.sanitizeApiKey(key);
    this.apiKeySignal.set(clean);
    try {
      if (clean) {
        localStorage.setItem(this.API_KEY_STORAGE, clean);
      } else {
        localStorage.removeItem(this.API_KEY_STORAGE);
      }
    } catch {
      // ignore
    }
  }

  clearApiKey(): void {
    this.setApiKey('');
  }

  clearChat(): void {
    this.messages.set([]);
    try {
      localStorage.removeItem(this.MESSAGES_STORAGE);
    } catch {
      // ignore
    }
  }

  /**
   * Lightweight live Website Data Grounding Snapshot from existing services.
   */
  async buildGroundingSnapshot(): Promise<{
    promptContext: string;
    role: string;
    domainTitle: string | null;
    readinessPct: number;
    missingMustHaveSkills: string[];
    missingOtherSkills: string[];
    completedSkills: string[];
    activeJobsSummary: {
      title: string;
      company: string;
      salary: string;
      status: string;
      location: string;
      employmentType: string;
      deadline: string;
      applicantsCount: number;
      skills: string[];
    }[];
    mockTopics: string[];
    sampleQuestions: string[];
    roadmapPhases: { title: string; duration: string; deliverable: string }[];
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

    const activeJobsSummary = deduplicatedDrives.map(j => ({
      title: j.title,
      company: j.companyName,
      salary: j.salary || 'Competitive',
      status: j.status || 'Active',
      location: j.location || 'Remote / Hybrid',
      employmentType: j.employmentType || 'Full Time',
      deadline: formatDeadline(j.applicationDeadline),
      applicantsCount: typeof j.applicantsCount === 'number' ? j.applicantsCount : 0,
      skills: (j.requiredSkills || []).slice(0, 5)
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
      `USER: ${user?.fullName || 'Guest'} (${user?.email || 'N/A'}) | Active Role: ${role.toUpperCase()}`,
      role === 'student'
        ? `STUDENT PROFILE: CGPA=${student?.cgpa ?? 'N/A'}, Dept=${student?.department || 'N/A'}, ResumeSkills=[${profileSkills.join(', ')}], Applications=${userApps.length}`
        : `PORTAL RECORDS: Total Applications Visible=${userApps.length}`,
      `AVAILABLE CAREER DOMAINS (${activeDomains.length}): ${activeDomains.map(d => d.title).join(', ')}`,
      selectedDomain
        ? [
            `SELECTED CAREER STREAM: ${selectedDomain.title} (${selectedDomain.category}) | Avg CTC: ${selectedDomain.avgCtcRange}`,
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
        : 'SELECTED CAREER STREAM: None selected yet in Career Hub.',
      `PLACEMENT DRIVES (${activeJobsSummary.length} unique): ${
        activeJobsSummary
          .map(
            j =>
              `${j.title} @ ${j.company} | Status: ${j.status} | Package: ${j.salary} | ${j.location} (${j.employmentType}) | Deadline: ${j.deadline} | Applicants: ${j.applicantsCount} | Skills: [${j.skills.join(', ')}]`
          )
          .join(' || ') || 'None loaded'
      }`
    ];

    return {
      promptContext: snapshotLines.join('\n'),
      role,
      domainTitle: selectedDomain?.title || null,
      readinessPct,
      missingMustHaveSkills,
      missingOtherSkills,
      completedSkills,
      activeJobsSummary,
      mockTopics,
      sampleQuestions,
      roadmapPhases
    };
  }

  async sendMessage(userText: string): Promise<void> {
    const cleanText = (userText || '').trim();
    if (!cleanText || this.isGenerating()) return;

    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanText,
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [...this.messages(), userMsg];
    this.messages.set(updatedHistory);
    this.persistMessages(updatedHistory);
    this.isGenerating.set(true);

    let snapshot: Awaited<ReturnType<GeminiChatService['buildGroundingSnapshot']>> | null = null;

    try {
      snapshot = await this.buildGroundingSnapshot();

      const systemInstruction =
        `You are CareerNexus AI Copilot, a friendly, versatile, and knowledgeable AI assistant embedded inside the CareerNexus web application.\n` +
        `You can help the user with ANY topic they bring up—including programming, debugging, academic/study concepts, writing, brainstorming, interview preparation, career strategy, and general questions.\n\n` +
        `Below is the user's live CareerNexus Context Snapshot for reference:\n` +
        `- When the user asks about their profile, Career Hub stream, roadmap, skills, readiness, jobs, or portal activity, use the live snapshot accurately and do not invent records that are not listed.\n` +
        `- When the user asks general, technical, or off-domain questions, answer freely, clearly, and thoroughly without forcing the answer back to CareerNexus unless it adds natural value.\n` +
        `- Format answers cleanly using short paragraphs, bullet points, numbered lists, **bold** highlights, and fenced code blocks (\`\`\`) when helpful.\n\n` +
        `--- LIVE CAREERNEXUS CONTEXT SNAPSHOT ---\n${snapshot.promptContext}`;

      // Include last 10 chat turns in Gemini contents format
      const recentTurns = updatedHistory.slice(-10).map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

      // 1. Primary path: zero-config Vercel serverless proxy (/api/gemini)
      const proxyResult = await this.callServerlessProxy(systemInstruction, recentTurns);
      if (proxyResult.text) {
        this.appendAssistantMessage(proxyResult.text, false);
        return;
      }

      // 2. Optional local fallback when /api/gemini returns 404 or 503 (e.g. local ng serve)
      if (proxyResult.allowLocalFallback) {
        const localApiKey = this.sanitizeApiKey(this.apiKeySignal());
        if (localApiKey) {
          const directReply = await this.callGeminiWithRetry(localApiKey, systemInstruction, recentTurns);
          this.appendAssistantMessage(directReply, false);
          return;
        }
      }

      // 3. Final fallback: structured live workspace snapshot answer
      const fallbackReply = this.buildOfflineFallbackResponse(
        cleanText,
        snapshot,
        proxyResult.error || null
      );
      this.appendAssistantMessage(fallbackReply, true);
    } catch (err: any) {
      const reason = err?.message || 'Network or timeout error';
      console.warn('[GeminiChatService] Falling back to offline snapshot response:', reason);
      const resolvedSnapshot = snapshot || (await this.buildGroundingSnapshot());
      const fallbackReply = this.buildOfflineFallbackResponse(cleanText, resolvedSnapshot, reason);
      this.appendAssistantMessage(fallbackReply, true);
    } finally {
      this.isGenerating.set(false);
    }
  }

  private async callServerlessProxy(
    systemInstruction: string,
    contents: { role: string; parts: { text: string }[] }[]
  ): Promise<{ text?: string; error?: string; allowLocalFallback?: boolean }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents, systemInstruction }),
        signal: controller.signal
      });

      clearTimeout(timer);

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const rawText = await response.text().catch(() => '');

      // During local `ng serve`, unmatched `/api/*` paths can return SPA HTML (200 or 404)
      if (!contentType.includes('application/json')) {
        const isProxyUnavailable = response.status === 404 || response.status === 503 || response.ok;
        return {
          allowLocalFallback: isProxyUnavailable,
          error: `HTTP ${response.status}: /api/gemini endpoint unavailable`
        };
      }

      let payload: any = null;
      try {
        payload = rawText ? JSON.parse(rawText) : null;
      } catch {
        return {
          allowLocalFallback: response.status === 404 || response.status === 503,
          error: `HTTP ${response.status}: Invalid JSON from /api/gemini`
        };
      }

      if (!response.ok) {
        const msg = payload?.error || response.statusText || 'Serverless proxy error';
        return {
          allowLocalFallback: response.status === 404 || response.status === 503,
          error: `HTTP ${response.status}: ${msg}`
        };
      }

      const replyText = typeof payload?.text === 'string' ? payload.text.trim() : '';
      if (!replyText) {
        return {
          allowLocalFallback: false,
          error: 'Empty response from /api/gemini'
        };
      }

      return { text: replyText };
    } catch (err: any) {
      clearTimeout(timer);
      const isTimeout = err?.name === 'AbortError';
      return {
        allowLocalFallback: !isTimeout,
        error: isTimeout ? 'Request timed out after 25s' : err?.message || 'Network error reaching /api/gemini'
      };
    }
  }

  private appendAssistantMessage(text: string, isFallback: boolean) {
    const msg: CopilotMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: new Date().toISOString(),
      isFallback
    };
    const next = [...this.messages(), msg];
    this.messages.set(next);
    this.persistMessages(next);
  }

  private async callGeminiWithRetry(
    apiKey: string,
    systemInstruction: string,
    contents: { role: string; parts: { text: string }[] }[]
  ): Promise<string> {
    const models = this.discoveredFlashModel
      ? [this.discoveredFlashModel, ...this.DEFAULT_MODELS.filter(m => m !== this.discoveredFlashModel)]
      : [...this.DEFAULT_MODELS];

    let lastError = 'All Gemini model attempts failed.';
    let saw404 = false;

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const result = await this.invokeGenerateContent(model, apiKey, systemInstruction, contents);
      if (result.text) {
        return result.text;
      }

      lastError = result.error || lastError;
      if (result.status === 404) {
        saw404 = true;
      }

      const canRetryNext =
        i < models.length - 1 &&
        (result.status === 404 || result.status === 429 || result.isEmptyPayload);

      if (!canRetryNext) {
        break;
      }
    }

    // Automatic ListModels discovery if hardcoded model IDs returned 404
    if (saw404) {
      const discovered = await this.discoverTopFlashModel(apiKey, models);
      if (discovered) {
        this.discoveredFlashModel = discovered;
        const retryResult = await this.invokeGenerateContent(discovered, apiKey, systemInstruction, contents);
        if (retryResult.text) {
          return retryResult.text;
        }
        lastError = retryResult.error || lastError;
      }
    }

    throw new Error(lastError);
  }

  private async invokeGenerateContent(
    model: string,
    apiKey: string,
    systemInstruction: string,
    contents: { role: string; parts: { text: string }[] }[]
  ): Promise<{ text?: string; status?: number; error?: string; isEmptyPayload?: boolean }> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }]
          },
          contents,
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 1200
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timer);

      if (!response.ok) {
        const rawErr = await response.text().catch(() => '');
        let parsedMsg = '';
        try {
          const errJson = JSON.parse(rawErr);
          parsedMsg = errJson?.error?.message || '';
        } catch {
          parsedMsg = rawErr.slice(0, 160);
        }
        return {
          status: response.status,
          error: `HTTP ${response.status}: ${parsedMsg || response.statusText || 'Request failed'}`
        };
      }

      const json = await response.json();
      const candidateText = json?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text || '')
        .join('')
        .trim();

      if (!candidateText) {
        return { isEmptyPayload: true, error: 'Empty Gemini response payload' };
      }

      return { text: candidateText };
    } catch (err: any) {
      clearTimeout(timer);
      const msg =
        err?.name === 'AbortError'
          ? 'Request timed out after 20s'
          : err?.message || 'Network error';
      return { error: msg };
    }
  }

  private async discoverTopFlashModel(apiKey: string, alreadyTried: string[]): Promise<string | null> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, { method: 'GET', signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) return null;

      const data = await response.json();
      const modelsList: any[] = Array.isArray(data?.models) ? data.models : [];

      const flashModels = modelsList
        .filter(
          m =>
            Array.isArray(m?.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent') &&
            typeof m?.name === 'string' &&
            m.name.toLowerCase().includes('flash')
        )
        .map(m => String(m.name).replace(/^models\//, ''))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }));

      const untried = flashModels.find(id => !alreadyTried.includes(id));
      return untried || flashModels[0] || null;
    } catch {
      clearTimeout(timer);
      return null;
    }
  }

  private buildOfflineFallbackResponse(
    query: string,
    snapshot: Awaited<ReturnType<GeminiChatService['buildGroundingSnapshot']>>,
    errorDetail: string | null
  ): string {
    const q = query.toLowerCase();
    const headerNote = errorDetail
      ? `*Gemini fallback (${errorDetail}) — answered from your live CareerNexus workspace snapshot:*\n\n`
      : `*Live CareerNexus workspace snapshot fallback:*\n\n`;

    const driveStopWords = new Set([
      'the',
      'and',
      'for',
      'with',
      'from',
      'that',
      'this',
      'what',
      'which',
      'when',
      'where',
      'how',
      'are',
      'can',
      'you',
      'tell',
      'show',
      'give',
      'check',
      'find',
      'ask',
      'status',
      'drive',
      'drives',
      'job',
      'jobs',
      'company',
      'companies',
      'details',
      'info',
      'about',
      'deadline',
      'open',
      'active',
      'closed',
      'upcoming',
      'applicants',
      'package',
      'salary',
      'placement',
      'mock',
      'interview',
      'question',
      'questions',
      'stream',
      'roadmap',
      'phase',
      'skill',
      'skills',
      'missing',
      'gap',
      'readiness'
    ]);

    const queryTokens = q
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length >= 3 && !driveStopWords.has(token));

    const matchingDrives = snapshot.activeJobsSummary.filter(j => {
      const companyLower = j.company.toLowerCase();
      const titleLower = j.title.toLowerCase();
      return (
        (companyLower.length >= 2 && q.includes(companyLower)) ||
        (titleLower.length >= 3 && q.includes(titleLower)) ||
        queryTokens.some(token => companyLower.includes(token) || titleLower.includes(token))
      );
    });

    if (matchingDrives.length > 0 && !q.includes('interview') && !q.includes('roadmap')) {
      return (
        headerNote +
        `**Matching Placement Drive${matchingDrives.length > 1 ? 's' : ''} (${matchingDrives.length}):**\n` +
        matchingDrives
          .map(
            j =>
              `- **${j.title}** at **${j.company}** — **Status: ${j.status}**\n` +
              `  Package: ${j.salary} · ${j.location} (${j.employmentType}) · Deadline: ${j.deadline} · Applicants: ${j.applicantsCount}\n` +
              `  Required Skills: ${j.skills.join(', ') || 'Not specified'}`
          )
          .join('\n')
      );
    }

    if (q.includes('skill') || q.includes('missing') || q.includes('gap') || q.includes('readiness')) {
      if (!snapshot.domainTitle) {
        return (
          headerNote +
          `You haven't selected a target stream in **Career Hub** yet.\n` +
          `- Open **Career Hub** and pick one of the 12 domains to unlock your live Skill Readiness % and gap checklist.`
        );
      }
      return (
        headerNote +
        `**${snapshot.domainTitle}** — Current Readiness: **${snapshot.readinessPct}%**\n` +
        `- **Missing Must-Have Skills:** ${snapshot.missingMustHaveSkills.slice(0, 5).join(', ') || 'All Must-Have skills covered!'}\n` +
        `- **Good-to-Have Skills Next:** ${snapshot.missingOtherSkills.slice(0, 4).join(', ') || 'None remaining'}\n` +
        `- **Mastered So Far:** ${snapshot.completedSkills.slice(0, 5).join(', ') || 'Check off skills in Career Hub to track progress'}`
      );
    }

    if (q.includes('interview') || q.includes('mock') || q.includes('question')) {
      if (snapshot.sampleQuestions.length > 0) {
        return (
          headerNote +
          `**Top Mock Interview Prompts for ${snapshot.domainTitle}:**\n` +
          snapshot.sampleQuestions.map(item => `- ${item}`).join('\n')
        );
      }
      return (
        headerNote +
        `Select a stream in **Career Hub** to unlock 6+ domain-specific mock interview questions, or visit **Mock Assessments** to practice timed aptitude and coding tests.`
      );
    }

    if (
      q.includes('job') ||
      q.includes('drive') ||
      q.includes('match') ||
      q.includes('company') ||
      q.includes('status') ||
      q.includes('deadline') ||
      q.includes('hiring')
    ) {
      if (snapshot.activeJobsSummary.length > 0) {
        return (
          headerNote +
          `**Placement Drives (${snapshot.activeJobsSummary.length} unique):**\n` +
          snapshot.activeJobsSummary
            .slice(0, 6)
            .map(
              j =>
                `- **${j.title}** at **${j.company}** — **Status: ${j.status}** (${j.salary}, ${j.location} · ${j.employmentType}, Deadline: ${j.deadline}, Applicants: ${j.applicantsCount}) — Skills: ${j.skills.join(', ') || 'Not specified'}`
            )
            .join('\n')
        );
      }
      return headerNote + `No placement drives are currently loaded in your workspace.`;
    }

    if (q.includes('roadmap') || q.includes('phase') || q.includes('plan')) {
      if (snapshot.roadmapPhases.length > 0) {
        return (
          headerNote +
          `**${snapshot.domainTitle} Roadmap:**\n` +
          snapshot.roadmapPhases
            .map(p => `- **${p.title}** (${p.duration}): ${p.deliverable}`)
            .join('\n')
        );
      }
    }

    return (
      headerNote +
      `**Workspace Summary (${snapshot.role.toUpperCase()}):**\n` +
      `- **Active Stream:** ${snapshot.domainTitle ? `${snapshot.domainTitle} (${snapshot.readinessPct}% ready)` : 'Not selected yet'}\n` +
      `- **Placement Drives Loaded:** ${snapshot.activeJobsSummary.length} unique\n` +
      `- **Tip:** Ask me about missing skills, roadmap phases, mock interview questions, or drive status & job matches!`
    );
  }
}
