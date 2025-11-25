
export enum JobRole {
  Developer = 'Developer',
  Designer = 'Designer',
  Manager = 'Manager',
  QA = 'QA/QC',
  Engineer = 'Engineer',
  Other = 'Other'
}

export interface CertificationAttachment {
  id: string;
  fileName: string;
  fileData: string; // Base64
  fileType: string;
  uploadedAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalExperienceYears: number;
  currentLocation: string;
  preferredLocation: string;
  skills: string[];
  role: string;
  summary: string;
  certifications: string[];
  certificationAttachments?: CertificationAttachment[];
  fileName: string;
  dateAdded: string;
  isShortlisted: boolean;
  profileImage?: string;
  fileData?: string; // Base64 for LocalStorage
  fileType?: string;
}

export interface ProcessingStatus {
  fileName: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
  progress?: number;
}

export interface FilterState {
  role: string;
  minExp: number | '';
  maxExp: number | '';
  location: string;
  query: string;
  skills: string[];
}
