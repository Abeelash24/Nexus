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

  private apiKeySignal = signal<string>(this.loadInitialApiKey());
  readonly messages = signal<CopilotMessage[]>(this.loadInitialMessages());
  readonly isGenerating = signal<boolean>(false);

  readonly hasApiKey = computed(() => this.apiKeySignal().trim().length > 0);

  private loadInitialApiKey(): string {
    try {
      const stored = localStorage.getItem(this.API_KEY_STORAGE);
      if (stored && stored.trim()) {
        return stored.trim();
      }
    } catch {
      // ignore storage errors
    }
    return (environment.geminiApiKey || '').trim();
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
    const clean = (key || '').trim();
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
    activeJobsSummary: { title: string; company: string; salary: string; skills: string[] }[];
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

    const activeJobs = (this.jobService.activeJobs() || []).slice(0, 10);
    const activeJobsSummary = activeJobs.map(j => ({
      title: j.title,
      company: j.companyName,
      salary: j.salary,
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
      `RECENT ACTIVE JOBS (${activeJobsSummary.length}): ${
        activeJobsSummary.map(j => `${j.title} @ ${j.company} (${j.salary}) [${j.skills.join('/')}]`).join(' | ') || 'None loaded'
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

    try {
      const snapshot = await this.buildGroundingSnapshot();
      const apiKey = this.apiKeySignal().trim();

      if (!apiKey) {
        const fallbackReply = this.buildOfflineFallbackResponse(cleanText, snapshot, false);
        this.appendAssistantMessage(fallbackReply, true);
        return;
      }

      const systemInstruction =
        `You are CareerNexus AI Copilot, a concise, helpful career & placement assistant embedded inside the CareerNexus web app.\n` +
        `Ground every answer strictly in the live CareerNexus data snapshot below. Use bullet points and **bold** labels for clarity. Keep responses under 220 words unless asked for mock questions.\n\n` +
        `--- LIVE CAREERNEXUS DATA SNAPSHOT ---\n${snapshot.promptContext}`;

      // Include last 10 chat turns in Gemini contents format
      const recentTurns = updatedHistory.slice(-10).map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

      const replyText = await this.callGeminiWithRetry(apiKey, systemInstruction, recentTurns);
      this.appendAssistantMessage(replyText, false);
    } catch (err: any) {
      console.warn('[GeminiChatService] Falling back to offline snapshot response:', err?.message || err);
      const snapshot = await this.buildGroundingSnapshot();
      const fallbackReply = this.buildOfflineFallbackResponse(cleanText, snapshot, true);
      this.appendAssistantMessage(fallbackReply, true);
    } finally {
      this.isGenerating.set(false);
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
    const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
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
              temperature: 0.5,
              maxOutputTokens: 700
            }
          }),
          signal: controller.signal
        });

        clearTimeout(timer);

        if (response.status === 404 && i < models.length - 1) {
          continue;
        }

        if (!response.ok) {
          const errBody = await response.text().catch(() => '');
          throw new Error(`Gemini API HTTP ${response.status}: ${errBody.slice(0, 180)}`);
        }

        const json = await response.json();
        const candidateText = json?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || '')
          .join('')
          .trim();

        if (!candidateText) {
          throw new Error('Empty Gemini response payload');
        }

        return candidateText;
      } catch (err) {
        clearTimeout(timer);
        if (i < models.length - 1 && String(err).includes('404')) {
          continue;
        }
        throw err;
      }
    }

    throw new Error('All Gemini model attempts failed.');
  }

  private buildOfflineFallbackResponse(
    query: string,
    snapshot: Awaited<ReturnType<GeminiChatService['buildGroundingSnapshot']>>,
    wasRateOrNetworkError: boolean
  ): string {
    const q = query.toLowerCase();
    const headerNote = wasRateOrNetworkError
      ? '*Live Gemini quota/network limit reached — generated from your live CareerNexus workspace snapshot:*\n\n'
      : '*Using live CareerNexus workspace data (paste a free Google AI Studio key in Settings for full Gemini AI):*\n\n';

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

    if (q.includes('job') || q.includes('drive') || q.includes('match') || q.includes('company')) {
      if (snapshot.activeJobsSummary.length > 0) {
        return (
          headerNote +
          `**Active Placement Drives (${snapshot.activeJobsSummary.length}):**\n` +
          snapshot.activeJobsSummary
            .slice(0, 4)
            .map(j => `- **${j.title}** at **${j.company}** (${j.salary}) — Skills: ${j.skills.join(', ')}`)
            .join('\n')
        );
      }
      return headerNote + `No active placement drives are currently loaded in your workspace.`;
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
      `- **Active Drives Loaded:** ${snapshot.activeJobsSummary.length}\n` +
      `- **Tip:** Ask me about missing skills, roadmap phases, mock interview questions, or active job matches!`
    );
  }
}
