
import { Candidate } from '../types';

const DB_NAME = 'CVManagerDB';
const STORE_NAME = 'candidates';
const DB_VERSION = 1;
const LOCAL_STORAGE_KEY = 'cv_manager_candidates';

// Minimal 1-page PDF Base64 for Sample Data (Blank page)
const DUMMY_PDF_BASE64 = "JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXwKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSC4gIC9SZXNvdXJjZXMgPDwKICAgIC9Gb250IDw8CiAgICAgIC9FMSA0IDAgUgogICAgPj4KICA+Pgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iagoKeHJlZgowIDUKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDEwIDAwMDAwIG4gCjAwMDAwMDAwNjAgMDAwMDAgbiAKMDAwMDAwMDE1NyAwMDAwMCBuIAowMDAwMDAwMjU1IDAwMDAwIG4gCnRyYWlsZXIKPDwKICAvU2l6ZSA1CiAgL1Jvb3QgMSAwIFIKPj4Kc3RhcnR4cmVmCjMzMQolJUVPRgo=";

const SAMPLE_CANDIDATES: Candidate[] = [
  {
    id: 'sample-1',
    name: 'Aarav Patel',
    email: 'aarav.patel@example.com',
    phone: '+91 98765 43210',
    totalExperienceYears: 6,
    currentLocation: 'Mumbai, India',
    preferredLocation: 'Remote',
    skills: ['Node.js', 'Go', 'Microservices', 'AWS', 'Docker'],
    role: 'Developer',
    summary: 'Senior Backend Developer with strong expertise in building scalable microservices using Node.js and Go. Experienced in cloud-native architectures and optimizing database performance.',
    certifications: ['AWS Certified Solutions Architect', 'CKA'],
    fileName: 'aarav_resume.pdf',
    dateAdded: new Date().toISOString(),
    isShortlisted: true,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-2',
    name: 'Diya Iyer',
    email: 'diya.iyer@example.com',
    phone: '+91 99887 76655',
    totalExperienceYears: 8.5,
    currentLocation: 'Bangalore, India',
    preferredLocation: 'Bangalore, India',
    skills: ['Product Strategy', 'Agile', 'JIRA', 'User Research', 'A/B Testing'],
    role: 'Manager',
    summary: 'Product Manager with over 8 years of experience leading cross-functional teams. Proven track record of launching successful consumer-facing products and driving user growth.',
    certifications: ['CSM', 'PMP'],
    fileName: 'diya_cv.pdf',
    dateAdded: new Date(Date.now() - 86400000).toISOString(),
    isShortlisted: true,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-3',
    name: 'Vihaan Gupta',
    email: 'vihaan.gupta@example.com',
    phone: '+91 91234 56789',
    totalExperienceYears: 4,
    currentLocation: 'Delhi, India',
    preferredLocation: 'Remote',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Redux', 'Next.js'],
    role: 'Developer',
    summary: 'Frontend Developer passionate about crafting pixel-perfect user interfaces. Proficient in the modern React ecosystem and focusing on web performance and accessibility.',
    certifications: ['Meta Frontend Developer'],
    fileName: 'vihaan_resume.pdf',
    dateAdded: new Date(Date.now() - 172800000).toISOString(),
    isShortlisted: true,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-4',
    name: 'Ishan Sharma',
    email: 'ishan.sharma@example.com',
    phone: '+91 98222 33344',
    totalExperienceYears: 5,
    currentLocation: 'Hyderabad, India',
    preferredLocation: 'Hyderabad, India',
    skills: ['Selenium', 'Java', 'TestNG', 'Jenkins', 'API Testing'],
    role: 'QA/QC',
    summary: 'QA Automation Engineer with 5 years of experience in designing and executing automated test scripts. Strong knowledge of CI/CD pipelines and bug tracking tools.',
    certifications: ['ISTQB'],
    fileName: 'ishan_qa.docx',
    dateAdded: new Date(Date.now() - 259200000).toISOString(),
    isShortlisted: false,
    fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-5',
    name: 'Ananya Singh',
    email: 'ananya.singh@example.com',
    phone: '+91 97777 66666',
    totalExperienceYears: 3.5,
    currentLocation: 'Pune, India',
    preferredLocation: 'Pune, India',
    skills: ['Figma', 'Sketch', 'Adobe XD', 'Prototyping', 'Wireframing'],
    role: 'Designer',
    summary: 'Creative UX/UI Designer focused on creating intuitive and engaging digital experiences. Experienced in user research, wireframing, and high-fidelity prototyping.',
    certifications: ['Google UX Design'],
    fileName: 'ananya_portfolio.pdf',
    dateAdded: new Date(Date.now() - 345600000).toISOString(),
    isShortlisted: false,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-6',
    name: 'Krishna Rao',
    email: 'krishna.rao@example.com',
    phone: '+91 99999 00000',
    totalExperienceYears: 7,
    currentLocation: 'Chennai, India',
    preferredLocation: 'Bangalore, India',
    skills: ['Kubernetes', 'Terraform', 'Azure', 'Python', 'Ansible'],
    role: 'Engineer',
    summary: 'DevOps Engineer with extensive experience in cloud infrastructure management and automation. Specialized in Kubernetes orchestration and Infrastructure as Code.',
    certifications: ['Microsoft Certified: DevOps Engineer Expert'],
    fileName: 'krishna_devops.pdf',
    dateAdded: new Date(Date.now() - 432000000).toISOString(),
    isShortlisted: false,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-7',
    name: 'Saanvi Reddy',
    email: 'saanvi.reddy@example.com',
    phone: '+91 95555 44444',
    totalExperienceYears: 4.5,
    currentLocation: 'Hyderabad, India',
    preferredLocation: 'Remote',
    skills: ['Python', 'Machine Learning', 'TensorFlow', 'SQL', 'Data Visualization'],
    role: 'Engineer',
    summary: 'Data Scientist with a strong background in statistical analysis and machine learning. Skilled in building predictive models and deriving actionable insights from data.',
    certifications: ['Certified Data Scientist'],
    fileName: 'saanvi_cv.pdf',
    dateAdded: new Date(Date.now() - 518400000).toISOString(),
    isShortlisted: false,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-8',
    name: 'Kabir Mehta',
    email: 'kabir.mehta@example.com',
    phone: '+91 93333 22222',
    totalExperienceYears: 3,
    currentLocation: 'Bangalore, India',
    preferredLocation: 'Bangalore, India',
    skills: ['Flutter', 'Dart', 'Firebase', 'Android', 'Git'],
    role: 'Developer',
    summary: 'Mobile App Developer specialized in building cross-platform applications using Flutter. Passionate about mobile UI/UX and delivering smooth user experiences.',
    certifications: [],
    fileName: 'kabir_resume.pdf',
    dateAdded: new Date(Date.now() - 604800000).toISOString(),
    isShortlisted: true,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-9',
    name: 'Mira Kapoor',
    email: 'mira.kapoor@example.com',
    phone: '+91 96666 77777',
    totalExperienceYears: 6,
    currentLocation: 'Mumbai, India',
    preferredLocation: 'Mumbai, India',
    skills: ['Talent Acquisition', 'Employee Relations', 'HRIS', 'Performance Management'],
    role: 'Manager',
    summary: 'HR Manager with 6 years of experience in talent acquisition and employee engagement. Dedicated to building positive work cultures and supporting organizational growth.',
    certifications: ['SHRM-CP'],
    fileName: 'mira_hr.pdf',
    dateAdded: new Date(Date.now() - 691200000).toISOString(),
    isShortlisted: false,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  },
  {
    id: 'sample-10',
    name: 'Reyansh Joshi',
    email: 'reyansh.joshi@example.com',
    phone: '+91 92222 11111',
    totalExperienceYears: 5.5,
    currentLocation: 'Gurgaon, India',
    preferredLocation: 'Noida, India',
    skills: ['Java', 'Spring Boot', 'Angular', 'Oracle', 'REST APIs'],
    role: 'Developer',
    summary: 'Full Stack Developer with experience in enterprise application development. Proficient in Java Spring Boot backend and Angular frontend technologies.',
    certifications: ['Oracle Certified Professional'],
    fileName: 'reyansh_cv.pdf',
    dateAdded: new Date(Date.now() - 777600000).toISOString(),
    isShortlisted: false,
    fileType: 'application/pdf',
    profileImage: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&q=80',
    fileData: DUMMY_PDF_BASE64
  }
];

// --- IndexedDB Helpers ---

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error("IndexedDB error:", request.error);
      reject(request.error);
    };

    request.onsuccess = (event) => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
};

const getAllFromDB = async (): Promise<Candidate[]> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
};

const putToDB = async (candidate: Candidate): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(candidate);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

const deleteFromDB = async (id: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// Efficiently check if file exists by name without loading all data
export const checkFileExists = async (fileName: string): Promise<boolean> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.openCursor();
    
    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest).result;
      if (cursor) {
        if (cursor.value.fileName === fileName) {
          resolve(true); // Found duplicate
          return;
        }
        cursor.continue();
      } else {
        resolve(false); // End of cursor, no duplicate found
      }
    };
    request.onerror = () => reject(request.error);
  });
};

// --- Main Service Functions ---

export const getCandidates = async (): Promise<Candidate[]> => {
  try {
    let candidates = await getAllFromDB();
    
    // MIGRATION: Check if we have data in LocalStorage (Legacy)
    const legacyData = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (legacyData) {
      try {
        const parsedLegacy = JSON.parse(legacyData);
        if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
          console.log("Migrating data from LocalStorage to IndexedDB...");
          
          // Merge logic: Add legacy items if they don't exist in IDB
          for (const cand of parsedLegacy) {
            const exists = await checkFileExists(cand.fileName);
            if (!exists) {
               await putToDB(cand);
            }
          }
          
          // Clear LocalStorage after successful migration attempt
          localStorage.removeItem(LOCAL_STORAGE_KEY);
          
          // Refresh list
          candidates = await getAllFromDB();
        }
      } catch (e) {
        console.warn("Failed to migrate legacy data", e);
      }
    }

    // SEEDING: If DB is empty, seed with samples
    if (candidates.length === 0) {
       console.log("Seeding sample data...");
       for (const sample of SAMPLE_CANDIDATES) {
         await putToDB(sample);
       }
       return SAMPLE_CANDIDATES;
    }

    return candidates;
  } catch (error) {
    console.error("Error fetching candidates:", error);
    return [];
  }
};

export const saveCandidate = async (candidate: Candidate): Promise<void> => {
  // Check for duplicates
  const exists = await checkFileExists(candidate.fileName);
  if (exists) {
      throw new Error("File already exists");
  }
  
  await putToDB(candidate);
};

export const updateCandidate = async (id: string, updates: Partial<Candidate>): Promise<void> => {
  const candidates = await getAllFromDB();
  const candidate = candidates.find(c => c.id === id);
  if (candidate) {
    const updated = { ...candidate, ...updates };
    try {
        await putToDB(updated);
    } catch (error: any) {
        if (error.name === 'QuotaExceededError') {
            throw new Error("Storage full. Please delete some candidates.");
        }
        throw error;
    }
  }
};

export const deleteCandidate = async (id: string): Promise<void> => {
  await deleteFromDB(id);
};
