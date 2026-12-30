import { Injectable, signal, computed, inject } from '@angular/core';
import { 
  CareerRecommendation, 
  PersonalizedRoadmap, 
  RoadmapPhase 
} from '../models/career.model';
import { 
  ResumeAnalysisReport, 
  ResumeAnalysisScore, 
  ResumeGapItem 
} from '../models/resume.model';
import { 
  MockInterviewSession, 
  InterviewQuestion, 
  InterviewQuestionCategory,
  UserInterviewAnswer 
} from '../models/mock-interview.model';
import { Student } from '../models/student.model';
import { Job } from '../models/job.model';
import { Application } from '../models/application.model';
import { ToastService } from './toast.service';

const QUESTION_BANK: { [category: string]: { question: string; tips: string; criteria: string[]; strongPoints: string[] }[] } = {
  Technical: [
    {
      question: 'Explain the difference between indexing using B-Trees vs Hash Tables in PostgreSQL and when you would use each.',
      tips: 'Mention range queries vs point lookups, memory overhead, and disk page alignment.',
      criteria: ['Understands B-Tree log(N) range search', 'Knows Hash O(1) equality only limitation', 'Mentions disk page I/O efficiency'],
      strongPoints: ['B-Trees support range operators (<, <=, BETWEEN)', 'Hash indexes require exact equality']
    },
    {
      question: 'How do you design an idempotent payment processing API to handle network retries without double charging?',
      tips: 'Explain idempotency keys, database unique constraints, atomic transactions, and distributed locks.',
      criteria: ['Idempotency key in request header', 'Database locking or redis cache layer', 'Handling race conditions'],
      strongPoints: ['Atomic check-and-insert with UUID idempotency token', 'Two-phase commit or saga pattern for third-party gateways']
    },
    {
      question: 'Explain how Node.js event loop handles microtasks (Promises) vs macrotasks (setTimeout, I/O callbacks).',
      tips: 'Discuss microtask queue drain after every phase of the event loop.',
      criteria: ['Distinguishes Promise.then queue from timers', 'Explains process.nextTick priority', 'Understands non-blocking I/O'],
      strongPoints: ['Microtasks run immediately after current synchronous script completes', 'Timer callbacks run in timer phase']
    }
  ],
  HR: [
    {
      question: 'Why do you want to join our engineering team over other tech companies, and where do you see yourself contributing most in your first 90 days?',
      tips: 'Show alignment with company culture, engineering values, and eagerness to ship reliable code.',
      criteria: ['Researched company mission and products', 'Realistic 30-60-90 day goal', 'Team collaboration mindset'],
      strongPoints: ['First 30 days: Onboarding, reading codebase, fixing first bug', '60-90 days: Owning independent feature sprints']
    },
    {
      question: 'Describe a situation where you had a tight deadline and had to prioritize features or negotiate scope with your team.',
      tips: 'Use the STAR method (Situation, Task, Action, Result) with quantified impact.',
      criteria: ['Clear structured narrative', 'Constructive communication', 'Positive outcome without burnout'],
      strongPoints: ['Categorized features using MoSCoW prioritization', 'Shipped MVP on time with zero regressions']
    }
  ],
  Behavioral: [
    {
      question: 'Tell me about a time you disagreed with a senior engineer or peer about an architectural decision. How did you resolve it?',
      tips: 'Focus on objective benchmarking, data-backed discussions, and disagree-and-commit maturity.',
      criteria: ['Maintained professional respect', 'Used benchmarks/prototyping rather than opinions', 'Aligned on shared project goal'],
      strongPoints: ['Created quick spike benchmarks comparing Redis vs Memcached latency', 'Reached consensus based on empirical results']
    }
  ],
  'Project-based': [
    {
      question: 'Walk me through the most technically challenging project on your profile. What was the bottleneck and how did you diagnose it?',
      tips: 'Highlight technical architecture, profiling tools used, and metrics achieved.',
      criteria: ['Clear architectural explanation', 'Diagnostic approach (metrics/logs)', 'Measured improvement (latency, memory)'],
      strongPoints: ['Identified N+1 database queries using APM profiler', 'Reduced response latency from 850ms to 45ms using Redis caching']
    }
  ]
};

@Injectable({
  providedIn: 'root'
})
export class CareerService {
  private toast = inject(ToastService);

  private readonly INTERVIEWS_CACHE_KEY = 'careernexus_mock_interviews_cache';

  interviewSessionsSignal = signal<MockInterviewSession[]>(this.loadInitialInterviews());
  interviewSessions = computed(() => this.interviewSessionsSignal());

  private loadInitialInterviews(): MockInterviewSession[] {
    try {
      const stored = localStorage.getItem(this.INTERVIEWS_CACHE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return [];
  }

  private saveInterviewsToCache(list: MockInterviewSession[]) {
    try {
      localStorage.setItem(this.INTERVIEWS_CACHE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  /**
   * Transparent Career Recommendation Engine based on student skills and available jobs.
   */
  getCareerRecommendations(student: Student, jobs: Job[]): CareerRecommendation[] {
    const studentSkillsLower = (student.skills || []).map(s => s.toLowerCase().trim());

    return jobs.map(job => {
      const required = job.requiredSkills || [];
      const matched = required.filter(r => studentSkillsLower.includes(r.toLowerCase().trim()));
      const missing = required.filter(r => !studentSkillsLower.includes(r.toLowerCase().trim()));
      const matchPct = required.length > 0 ? Math.round((matched.length / required.length) * 100) : 80;

      const isCgpaEligible = student.cgpa >= job.minimumCgpa;
      const eligibilityStatus: 'Eligible' | 'Criteria Review Needed' = isCgpaEligible ? 'Eligible' : 'Criteria Review Needed';

      const recommendedTasks: string[] = [];
      if (missing.length > 0) {
        recommendedTasks.push(`Complete ${missing[0]} mastery challenge`);
      }
      recommendedTasks.push(`${job.companyName} Mock Assessment`);
      recommendedTasks.push(`Targeted Project in ${job.domain}`);

      let hiringTrends = 'High hiring surge this placement season across top engineering institutes.';
      if (job.salary.includes('30') || job.salary.includes('40')) {
        hiringTrends = 'Tier-1 Super Dream package with premium hiring volume.';
      }

      return {
        id: `rec-${job.id}`,
        roleTitle: job.title,
        domain: job.domain,
        companyName: job.companyName,
        companyLogo: job.companyLogo,
        averageSalary: job.salary,
        skillMatchPercentage: matchPct,
        matchedSkills: matched,
        missingSkills: missing,
        eligibilityStatus,
        recommendedTasks,
        hiringTrends
      };
    }).sort((a, b) => b.skillMatchPercentage - a.skillMatchPercentage);
  }

  /**
   * Builds a personalized multi-phase learning roadmap.
   */
  getPersonalizedRoadmap(student: Student, applications: Application[], jobs: Job[]): PersonalizedRoadmap {
    const studentSkills = student.skills || [];
    const studentSkillsLower = studentSkills.map(s => s.toLowerCase().trim());

    // Extract all required skills from applied or recommended jobs
    const targetSkills = new Set<string>();
    jobs.forEach(j => (j.requiredSkills || []).forEach(s => targetSkills.add(s)));
    const missing = Array.from(targetSkills).filter(s => !studentSkillsLower.includes(s.toLowerCase().trim()));

    const phase1: RoadmapPhase = {
      phaseNumber: 1,
      title: 'Phase 1: Algorithmic Problem Solving & Data Structures',
      focusArea: 'Core CS Foundations',
      status: 'Completed',
      milestones: [
        {
          id: 'm1-1',
          title: 'Master Trie, Graph BFS/DFS & Dynamic Programming',
          description: 'Solve 30 top-interview algorithmic problems with optimal time complexity.',
          skillTarget: 'Data Structures',
          estimatedHours: 20,
          status: 'Completed',
          resourceLinks: [{ title: 'DSA Practice Guide', url: 'https://leetcode.com' }]
        },
        {
          id: 'm1-2',
          title: 'Database Schema Design & Query Indexing Optimization',
          description: 'Practice multi-table JOINs, B-Tree indexes, and transaction isolation.',
          skillTarget: 'SQL & PostgreSQL',
          estimatedHours: 15,
          status: 'Completed',
          resourceLinks: [{ title: 'Use The Index, Luke!', url: 'https://use-the-index-luke.com' }]
        }
      ]
    };

    const phase2: RoadmapPhase = {
      phaseNumber: 2,
      title: 'Phase 2: High-Performance Backend & Microservices',
      focusArea: 'Backend & Cloud Architecture',
      status: 'In Progress',
      milestones: [
        {
          id: 'm2-1',
          title: `Bridge Skill Gap: ${missing[0] || 'Spring Boot & Redis'}`,
          description: `Build a real-world microservice utilizing caching, rate-limiting, and async message queues.`,
          skillTarget: missing[0] || 'Spring Boot',
          estimatedHours: 25,
          status: 'In Progress',
          resourceLinks: [{ title: 'Architecture Best Practices', url: 'https://spring.io/guides' }]
        },
        {
          id: 'm2-2',
          title: `Containerization with Docker & Cloud Deployment`,
          description: 'Create multi-stage Dockerfiles and deploy sample services on Cloud Run / Azure.',
          skillTarget: 'Docker',
          estimatedHours: 12,
          status: 'Upcoming',
          resourceLinks: [{ title: 'Docker Official Docs', url: 'https://docs.docker.com' }]
        }
      ]
    };

    const phase3: RoadmapPhase = {
      phaseNumber: 3,
      title: 'Phase 3: System Design & Scalability Deep-Dive',
      focusArea: 'Distributed Systems',
      status: 'Upcoming',
      milestones: [
        {
          id: 'm3-1',
          title: 'High-Level Architecture for Tier-1 Drives',
          description: 'Design distributed caching, CDN integration, and database sharding strategies.',
          skillTarget: 'System Design',
          estimatedHours: 30,
          status: 'Upcoming',
          resourceLinks: [{ title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' }]
        }
      ]
    };

    const phase4: RoadmapPhase = {
      phaseNumber: 4,
      title: 'Phase 4: Behavioral Alignment & Mock Interview Clearing',
      focusArea: 'Interview Preparation',
      status: 'Upcoming',
      milestones: [
        {
          id: 'm4-1',
          title: 'STAR Method Behavioral Responses & Leadership Checklist',
          description: 'Formulate and rehearse 6 core leadership stories for Googliness & HR rounds.',
          skillTarget: 'Communication & Leadership',
          estimatedHours: 10,
          status: 'Upcoming',
          resourceLinks: [{ title: 'STAR Framework Kit', url: 'https://indiabix.com' }]
        }
      ]
    };

    return {
      studentId: student.id,
      targetRole: student.preferredDomain || 'Software Development Engineer',
      currentReadiness: 88,
      phases: [phase1, phase2, phase3, phase4],
      generatedAt: '2026-09-01T00:00:00Z',
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Live Resume Analyzer comparing real student & parsed resume data against hiring standards.
   */
  analyzeResume(student: Student, targetJob?: Job, parsedData?: any): ResumeAnalysisReport {
    const profileSkills = Array.isArray(student.skills) ? student.skills : [];
    const parsedSkills: string[] = Array.isArray(parsedData?.skills) ? parsedData.skills : [];
    const skillMap = new Map<string, string>();
    for (const s of [...profileSkills, ...parsedSkills]) {
      const clean = typeof s === 'string' ? s.trim() : '';
      if (clean) skillMap.set(clean.toLowerCase(), clean);
    }
    const combinedSkills = Array.from(skillMap.values());
    const combinedSkillsLower = combinedSkills.map(s => s.toLowerCase());

    const defaultDomainSkills = ['Data Structures', 'Algorithms', 'SQL', 'Git', 'REST API', 'Problem Solving'];
    const targetSkills = targetJob?.requiredSkills?.length ? targetJob.requiredSkills : defaultDomainSkills;

    const foundKeywords = targetSkills.filter(req =>
      combinedSkillsLower.some(sk => sk === req.toLowerCase().trim() || sk.includes(req.toLowerCase().trim()))
    );
    const localMissing = targetSkills.filter(
      req => !combinedSkillsLower.some(sk => sk === req.toLowerCase().trim() || sk.includes(req.toLowerCase().trim()))
    );

    const geminiMissing: string[] = Array.isArray(parsedData?.missingKeywords)
      ? parsedData.missingKeywords.filter((k: any) => typeof k === 'string' && k.trim().length > 0)
      : [];
    const missingMap = new Map<string, string>();
    for (const m of (targetJob ? [...localMissing, ...geminiMissing] : (geminiMissing.length > 0 ? geminiMissing : localMissing))) {
      const clean = m.trim();
      if (clean && !combinedSkillsLower.some(sk => sk === clean.toLowerCase())) {
        missingMap.set(clean.toLowerCase(), clean);
      }
    }
    const missingKeywords = Array.from(missingMap.values()).slice(0, 12);

    const hasUploadedResume = Boolean(student.resumeUrl || student.resumeFileName);
    const combinedProjectsCount = Math.max(
      (student.projects || []).length,
      Array.isArray(parsedData?.projects) ? parsedData.projects.length : 0
    );
    const combinedCertsCount = Math.max(
      (student.certifications || []).length,
      Array.isArray(parsedData?.certifications) ? parsedData.certifications.length : 0
    );
    const hasGithub = Boolean(student.githubUrl || parsedData?.githubUrl);
    const hasLinkedin = Boolean(student.linkedinUrl || parsedData?.linkedinUrl);
    const hasPhone = Boolean(student.phone || parsedData?.phone);
    const effectiveCgpa = Number(parsedData?.cgpa ?? student.cgpa ?? 0);
    const geminiAts = Number(parsedData?.atsScore ?? 0);

    const computedAtsReadiness = hasUploadedResume
      ? Math.min(100, 60 + (combinedSkills.length >= 4 ? 15 : combinedSkills.length * 3) + (combinedProjectsCount > 0 ? 15 : 0) + (hasPhone ? 10 : 0))
      : 0;
    const atsReadiness =
      hasUploadedResume && geminiAts > 0
        ? Math.min(100, Math.max(0, Math.round(geminiAts * 0.65 + computedAtsReadiness * 0.35)))
        : computedAtsReadiness;

    const skillsComp = targetSkills.length > 0
      ? Math.round((foundKeywords.length / targetSkills.length) * 100)
      : Math.min(100, combinedSkills.length * 15);

    const projectEvidence = combinedProjectsCount >= 2 ? 95 : combinedProjectsCount === 1 ? 75 : 25;
    const structureContact = Math.min(
      100,
      (hasUploadedResume ? 40 : 0) + (hasPhone ? 20 : 0) + (hasGithub ? 20 : 0) + (hasLinkedin ? 20 : 0)
    );

    const heuristicOverall = hasUploadedResume
      ? Math.round(
          atsReadiness * 0.3 +
          skillsComp * 0.3 +
          projectEvidence * 0.25 +
          structureContact * 0.15
        )
      : 0;
    const overall =
      hasUploadedResume && geminiAts > 0 && !targetJob
        ? Math.min(100, Math.max(0, Math.round(geminiAts * 0.6 + heuristicOverall * 0.4)))
        : heuristicOverall;

    const scores: ResumeAnalysisScore = {
      overallScore: Math.min(100, Math.max(0, overall)),
      atsReadinessScore: atsReadiness,
      skillsCompleteness: skillsComp,
      projectEvidenceScore: projectEvidence,
      structureAndContactScore: structureContact,
      matchedKeywordsCount: foundKeywords.length,
      missingKeywordsCount: missingKeywords.length
    };

    const gaps: ResumeGapItem[] = [];
    if (!hasUploadedResume) {
      gaps.push({
        category: 'Format / ATS',
        severity: 'Critical',
        title: 'No Verified Resume Uploaded',
        description: 'Upload a machine-readable PDF or DOCX resume to unlock live ATS scoring and recruiter downloads.',
        actionableStep: 'Upload your resume above to generate keyword matching and profile sync.'
      });
    }

    const aiImprovements: string[] = Array.isArray(parsedData?.improvements)
      ? parsedData.improvements.filter((imp: any) => typeof imp === 'string' && imp.trim().length > 0)
      : [];
    for (const imp of aiImprovements.slice(0, 4)) {
      gaps.push({
        category: 'Relevant Keyword',
        severity: 'Recommended',
        title: 'AI Resume Improvement',
        description: imp.trim(),
        actionableStep: imp.trim()
      });
    }

    if (missingKeywords.length > 0) {
      gaps.push({
        category: 'Required Skill',
        severity: 'Critical',
        title: `Missing Target Keywords: ${missingKeywords.slice(0, 3).join(', ')}`,
        description: `${targetJob ? targetJob.companyName : 'Industry benchmarks'} expect proficiency in ${missingKeywords.slice(0, 3).join(', ')}.`,
        actionableStep: `Build hands-on proof or add verified skills (${missingKeywords.slice(0, 2).join(', ')}) to your profile.`
      });
    }

    if (combinedProjectsCount === 0) {
      gaps.push({
        category: 'Project Evidence',
        severity: 'Recommended',
        title: 'Add Technical Projects with Architecture Details',
        description: 'Resumes with 2+ quantified engineering projects pass initial technical screening at higher rates.',
        actionableStep: 'Include measurable project outcomes and tech stacks in your resume or profile.'
      });
    }

    if (combinedCertsCount === 0) {
      gaps.push({
        category: 'Certification',
        severity: 'Good to Have',
        title: 'Add Industry Credentials',
        description: 'Verified cloud, language, or domain certifications strengthen recruiter confidence.',
        actionableStep: 'Sync or log relevant credentials in Certifications.'
      });
    }

    if (!hasGithub || !hasLinkedin) {
      gaps.push({
        category: 'Format / ATS',
        severity: 'Recommended',
        title: !hasGithub ? 'Attach GitHub Profile URL' : 'Attach LinkedIn Profile URL',
        description: 'Direct engineering links improve recruiter verification speed.',
        actionableStep: 'Add your GitHub and LinkedIn links in Profile or via Resume Sync.'
      });
    }

    const positives: string[] = [];
    const aiStrengths: string[] = Array.isArray(parsedData?.strengths)
      ? parsedData.strengths.filter((st: any) => typeof st === 'string' && st.trim().length > 0)
      : [];
    for (const st of aiStrengths.slice(0, 4)) {
      positives.push(st.trim());
    }
    if (hasUploadedResume) {
      positives.push(`Active resume indexed (${student.resumeFileName || 'Stored Document'}) for campus drive applications.`);
    }
    if (effectiveCgpa > 0) {
      positives.push(`Academic score of ${effectiveCgpa.toFixed(2)} CGPA ready for eligibility screening.`);
    }
    if (combinedSkills.length > 0) {
      positives.push(`${combinedSkills.length} technical skills identified across resume and profile.`);
    }
    if (combinedProjectsCount > 0) {
      positives.push(`${combinedProjectsCount} technical ${combinedProjectsCount === 1 ? 'project' : 'projects'} documented for technical rounds.`);
    }
    if (foundKeywords.length > 0) {
      positives.push(`Matches ${foundKeywords.length} of ${targetSkills.length} target keywords${targetJob ? ` for ${targetJob.companyName}` : ''}.`);
    }

    return {
      studentId: student.id,
      fileName: student.resumeFileName || '',
      fileSize: student.resumeFileSize,
      mimeType: student.resumeMimeType,
      targetCompany: targetJob?.companyName || student.preferredDomain || 'Target Role Benchmark',
      targetRole: targetJob?.title || student.preferredDomain || 'Software & Engineering Roles',
      targetJobId: targetJob?.id,
      scores,
      foundKeywords,
      missingKeywords,
      gaps,
      positives: Array.from(new Set(positives)),
      parsedData,
      analyzedAt: new Date().toISOString()
    };
  }

  /**
   * Generates mock interview questions based on company, role, and student skills.
   */
  generateMockInterview(student: Student, companyName = 'Google', jobRole = 'Software Development Engineer'): MockInterviewSession {
    const questions: InterviewQuestion[] = [];
    let idCounter = 1;

    Object.keys(QUESTION_BANK).forEach(cat => {
      const bank = QUESTION_BANK[cat];
      bank.forEach(item => {
        questions.push({
          id: `q-${idCounter++}`,
          category: cat as InterviewQuestionCategory,
          question: item.question,
          recommendedDurationSeconds: 180,
          evaluationCriteria: item.criteria,
          tips: item.tips,
          sampleStrongPoints: item.strongPoints
        });
      });
    });

    const session: MockInterviewSession = {
      id: `mock-${Date.now()}`,
      studentId: student.id,
      companyName,
      jobRole,
      sessionTitle: `${companyName} ${jobRole} Technical & Behavioral Mock Simulation`,
      totalQuestions: questions.length,
      completedQuestions: 0,
      answers: [],
      weakAreasIdentified: [],
      strongAreasIdentified: ['Algorithmic fundamentals', 'Clean explanation'],
      createdAt: new Date().toISOString()
    };

    return session;
  }

  async recordInterviewAnswer(
    sessionId: string,
    question: InterviewQuestion,
    userAnswer: string,
    confidenceScore: number
  ): Promise<void> {
    const existing = this.interviewSessionsSignal().find(s => s.id === sessionId);
    if (!existing) return;

    const answerRecord: UserInterviewAnswer = {
      questionId: question.id,
      questionText: question.question,
      category: question.category,
      userNotesOrAnswer: userAnswer,
      selfConfidenceScore: confidenceScore,
      feedbackNotes: confidenceScore >= 4 ? 'Solid confident delivery.' : 'Review recommended strong points and retry.',
      recordedAt: new Date().toISOString()
    };

    const updatedSession: MockInterviewSession = {
      ...existing,
      completedQuestions: existing.completedQuestions + 1,
      answers: [...existing.answers.filter(a => a.questionId !== question.id), answerRecord],
      completedAt: new Date().toISOString()
    };

    this.interviewSessionsSignal.update(list => list.map(s => s.id === sessionId ? updatedSession : s));
    this.saveInterviewsToCache(this.interviewSessionsSignal());
    this.toast.success('Answer Recorded', 'Your mock response has been saved with structured feedback tips.');
  }
}
