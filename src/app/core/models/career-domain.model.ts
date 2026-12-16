export type SkillCategory = 'Core' | 'Tools & Frameworks' | 'Aptitude & Soft Skills';
export type SkillPriority = 'Must-Have' | 'Good-to-Have';
export type QuestionDifficulty = 'Easy' | 'Medium' | 'Hard';
export type ProjectDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface RoadmapPhase {
  id: string;
  title: string;
  duration: string;
  topics: string[];
  deliverable: string;
}

export interface DomainSkill {
  name: string;
  category: SkillCategory;
  priority: SkillPriority;
}

export interface MockQuestion {
  id: string;
  question: string;
  difficulty: QuestionDifficulty;
  keyPoints: string[];
}

export interface MockQuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MockPrepConfig {
  codingFocus: string;
  quizTopics: string[];
  interviewQuestions: MockQuestion[];
  quizQuestions?: MockQuizQuestion[];
}

export interface CapstoneProject {
  title: string;
  difficulty: ProjectDifficulty;
  techStack: string[];
  description: string;
}

export interface CareerDomain {
  id: string;
  slug: string;
  title: string;
  category: string;
  tagline: string;
  avgCtcRange: string;
  targetRoles: string[];
  isActive: boolean;
  sortOrder: number;
  roadmapPhases: RoadmapPhase[];
  skills: DomainSkill[];
  mockPrep: MockPrepConfig;
  projects: CapstoneProject[];
  certifications: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CareerDomainRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  tagline: string;
  avg_ctc_range: string;
  target_roles: string[];
  is_active: boolean;
  sort_order: number;
  roadmap_phases: RoadmapPhase[];
  skills: DomainSkill[];
  mock_prep: MockPrepConfig;
  projects: CapstoneProject[];
  certifications: string[];
  created_at?: string;
  updated_at?: string;
}

export function slugifyDomainTitle(title: string): string {
  return (title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `domain-${Date.now()}`;
}

export function mapRowToCareerDomain(row: Partial<CareerDomainRow> & { id: string }): CareerDomain {
  return {
    id: row.id,
    slug: row.slug || slugifyDomainTitle(row.title || row.id),
    title: row.title || 'Untitled Domain',
    category: row.category || 'Software & Engineering',
    tagline: row.tagline || '',
    avgCtcRange: row.avg_ctc_range || '₹6 - 14 LPA',
    targetRoles: Array.isArray(row.target_roles) ? row.target_roles : [],
    isActive: row.is_active ?? true,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
    roadmapPhases: Array.isArray(row.roadmap_phases) ? row.roadmap_phases : [],
    skills: Array.isArray(row.skills) ? row.skills : [],
    mockPrep: row.mock_prep || { codingFocus: '', quizTopics: [], interviewQuestions: [] },
    projects: Array.isArray(row.projects) ? row.projects : [],
    certifications: Array.isArray(row.certifications) ? row.certifications : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function mapCareerDomainToRow(domain: CareerDomain): CareerDomainRow {
  return {
    id: domain.id,
    slug: domain.slug || slugifyDomainTitle(domain.title),
    title: domain.title,
    category: domain.category,
    tagline: domain.tagline,
    avg_ctc_range: domain.avgCtcRange,
    target_roles: domain.targetRoles || [],
    is_active: domain.isActive ?? true,
    sort_order: typeof domain.sortOrder === 'number' ? domain.sortOrder : 0,
    roadmap_phases: domain.roadmapPhases || [],
    skills: domain.skills || [],
    mock_prep: domain.mockPrep || { codingFocus: '', quizTopics: [], interviewQuestions: [] },
    projects: domain.projects || [],
    certifications: domain.certifications || []
  };
}
