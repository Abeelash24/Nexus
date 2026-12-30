export type PlacementStatus = 'Not Placed' | 'In Progress' | 'Selected' | 'Offer Accepted';

export interface Project {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
  imageUrl?: string;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialUrl?: string;
}

export interface ParsedResumeData {
  fullName?: string | null;
  email?: string | null;
  headline?: string | null;
  summary?: string | null;
  bio?: string | null;
  location?: string | null;
  skills: string[];
  cgpa: number | null;
  phone: string | null;
  department?: string | null;
  degree?: string | null;
  branch?: string | null;
  graduationYear?: number | null;
  education?: Array<{
    institution?: string;
    degree?: string;
    branch?: string;
    graduationYear?: number | null;
    score?: string;
  }>;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  projects: Array<{
    id?: string;
    title: string;
    description: string;
    technologies?: string[];
  }>;
  certifications?: Array<{
    id?: string;
    title: string;
    issuer: string;
    issueDate: string;
    credentialUrl?: string;
  }>;
  experience?: string[];
  experienceEntries?: Array<{
    role: string;
    company: string;
    duration?: string;
    highlights: string[];
  }>;
  achievements?: string[];
  atsScore?: number;
  strengths?: string[];
  missingKeywords?: string[];
  improvements?: string[];
  modelUsed?: string;
  rawSummary?: string;
  filePath?: string;
  mergedSkills?: string[];
}

export type ResumeSyncListMode = 'merge' | 'replace';

export interface ResumeProfileSyncRequest {
  editedData: ParsedResumeData;
  applyHeadlineBio: boolean;
  applyPhone: boolean;
  applyLinks: boolean;
  applyEducation: boolean;
  applySkills: boolean;
  skillsMode: ResumeSyncListMode;
  applyProjects: boolean;
  projectsMode: ResumeSyncListMode;
  applyCertifications: boolean;
  certificationsMode: ResumeSyncListMode;
  applyExperienceAchievements: boolean;
}

export interface Student {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  profilePhoto: string;
  avatarUrl?: string;
  phone: string;
  department: string; // e.g. 'Computer Science & Engineering'
  departmentId?: string;
  programId?: string;
  batchId?: string;
  course?: string; // e.g. 'B.Tech', 'M.Tech', 'MCA'
  batch?: string; // e.g. '2023-2027'
  graduationYear: number;
  rollNumber: string;
  cgpa: number;
  tenthPercentage: number;
  twelfthPercentage: number;
  skills: string[];
  preferredDomain: string;
  bio: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  resumeUrl: string;
  resumeFileName?: string;
  resumeFileSize?: number;
  resumeMimeType?: string;
  resumeUpdatedAt?: string;
  resumeAnalysis?: any;
  placementStatus: PlacementStatus;
  placedCompany?: string;
  placedPackage?: string;
  profileCompletion: number;
  isActive?: boolean;
  projects: Project[];
  certifications: Certification[];
  customFields?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}
