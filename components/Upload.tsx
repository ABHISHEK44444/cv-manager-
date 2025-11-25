
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { parseCV } from '../services/geminiService';
import { saveCandidate, checkFileExists } from '../services/storageService';
import { ProcessingStatus, Candidate } from '../types';

interface UploadProps {
  onUploadComplete: () => void;
}

const Upload: React.FC<UploadProps> = ({ onUploadComplete }) => {
  const [processingQueue, setProcessingQueue] = useState<ProcessingStatus[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const cancelUploadRef = useRef(false);
  const cancelledFilesRef = useRef<Set<string>>(new Set());

  // Helper to convert file to base64
  const getBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  // Helper to update progress for a specific file
  const updateProgress = (fileName: string, progress: number) => {
    setProcessingQueue(prev => prev.map(item => 
        item.fileName === fileName ? { ...item, progress } : item
    ));
  };

  const handleCancel = () => {
    cancelUploadRef.current = true;
    setProcessingQueue(prev => prev.map(item => 
        item.status === 'pending' || item.status === 'processing'
            ? { ...item, status: 'error', error: 'Cancelled', progress: 0 } 
            : item
    ));
  };

  const handleCancelSingle = (fileName: string) => {
    cancelledFilesRef.current.add(fileName);
    setProcessingQueue(prev => prev.map(item => 
        item.fileName === fileName 
            ? { ...item, status: 'error', error: 'Cancelled', progress: 0 } 
            : item
    ));
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    let validFiles = Array.from(files).filter(f => !f.name.startsWith('.'));
    if (validFiles.length === 0) return;

    // 1. Filter out files already in the queue to prevent UI duplicates
    validFiles = validFiles.filter(f => !processingQueue.some(p => p.fileName === f.name));

    // 2. Deduplicate files within the current batch (keep first occurrence of name)
    const uniqueMap = new Map<string, File>();
    validFiles.forEach(f => {
        if (!uniqueMap.has(f.name)) uniqueMap.set(f.name, f);
    });
    validFiles = Array.from(uniqueMap.values());

    if (validFiles.length === 0) return;

    cancelUploadRef.current = false;
    // We don't clear cancelledFilesRef here to preserve cancellations across multiple batch adds if needed

    const newQueueItems: ProcessingStatus[] = validFiles.map(f => ({
      fileName: f.name,
      status: 'pending',
      progress: 0
    }));

    setProcessingQueue(prev => [...newQueueItems, ...prev]);

    for (let i = 0; i < validFiles.length; i++) {
      // Check global cancellation
      if (cancelUploadRef.current) break;

      const file = validFiles[i];
      
      // Check individual cancellation (Pending state)
      if (cancelledFilesRef.current.has(file.name)) continue;

      // Check for duplicates in Database using efficient check
      const exists = await checkFileExists(file.name);
      if (exists) {
          setProcessingQueue(prev => prev.map(item => 
            item.fileName === file.name ? { ...item, status: 'error', error: 'File name already exists', progress: 100 } : item
          ));
          continue;
      }

      // Start processing state
      setProcessingQueue(prev => prev.map(item => 
        item.fileName === file.name ? { ...item, status: 'processing', progress: 10 } : item
      ));

      // Simulate progress animation while awaiting async task
      const progressInterval = setInterval(() => {
        setProcessingQueue(prev => prev.map(item => {
            if (item.fileName === file.name && item.status === 'processing') {
                // Increment slowly up to 90%, waiting for real completion
                const current = item.progress || 0;
                const next = Math.min(current + (Math.random() * 15), 90);
                return { ...item, progress: next };
            }
            return item;
        }));
      }, 400);

      let cancelPoller: any;

      try {
        // Validate file size (Max 20MB)
        if (file.size > 20 * 1024 * 1024) {
            throw new Error("File too large (Max 20MB).");
        }

        // Validate file types
        const validTypes = [
            'application/pdf', 
            'image/png', 
            'image/jpeg', 
            'image/webp',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // .docx
        ];

        if (validTypes.includes(file.type)) {
            
            // Create a promise that rejects if cancellation occurs
            const cancelPromise = new Promise((_, reject) => {
                cancelPoller = setInterval(() => {
                    if (cancelUploadRef.current || cancelledFilesRef.current.has(file.name)) {
                        reject(new Error("Cancelled"));
                    }
                }, 100);
            });

            // Race the API call against the cancellation check
            const data = await Promise.race([parseCV(file), cancelPromise]) as any;

            clearInterval(cancelPoller);

            // Get Base64 of the file to store for "View Original"
            const base64String = await getBase64(file);
            
            const newCandidate: Candidate = {
                id: crypto.randomUUID(),
                name: data.name || 'Unknown Candidate',
                email: data.email || '',
                phone: data.phone || '',
                totalExperienceYears: data.totalExperienceYears || 0,
                currentLocation: data.currentLocation || 'Unknown',
                preferredLocation: data.preferredLocation || 'Any',
                skills: data.skills || [],
                role: data.role || 'Unspecified',
                summary: data.summary || '',
                certifications: data.certifications || [],
                fileName: file.name,
                dateAdded: new Date().toISOString(),
                isShortlisted: false,
                profileImage: data.profileImage,
                fileData: base64String.split(',')[1], // Store only the base64 data, strip prefix
                fileType: file.type
            };

            // CRITICAL: Await the save to prevent race conditions!
            await saveCandidate(newCandidate);
            
            clearInterval(progressInterval);
            setProcessingQueue(prev => prev.map(item => 
                item.fileName === file.name ? { ...item, status: 'completed', progress: 100 } : item
            ));
        } else {
            throw new Error("Unsupported file type.");
        }

      } catch (error: any) {
        clearInterval(progressInterval);
        clearInterval(cancelPoller);

        if (error.message === 'Cancelled') {
             setProcessingQueue(prev => prev.map(item => 
                item.fileName === file.name ? { ...item, status: 'error', error: 'Cancelled', progress: 0 } : item
            ));
            if (cancelUploadRef.current) break;
            continue; // Skip immediately to the next file
        }

        const isDuplicate = error.message === 'File already exists';

        // Don't overwrite if it was cancelled
        if (!cancelUploadRef.current && !cancelledFilesRef.current.has(file.name)) {
            setProcessingQueue(prev => prev.map(item => 
            item.fileName === file.name ? { ...item, status: 'error', error: (error as Error).message, progress: 100 } : item
            ));
        }
      }
    }
    
    // Call refresh AFTER the loop finishes and all awaits are done
    onUploadComplete();
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, []);

  const isUploading = processingQueue.some(item => item.status === 'processing' || item.status === 'pending');
  
  // Calculate Batch Stats
  const totalFiles = processingQueue.length;
  const completedCount = processingQueue.filter(i => i.status === 'completed').length;
  const errorCount = processingQueue.filter(i => i.status === 'error').length;
  const processedCount = completedCount + errorCount;
  const overallProgress = totalFiles === 0 ? 0 : Math.round((processedCount / totalFiles) * 100);

  return (
    <div className="space-y-8">
        {/* Upload Zone */}
        <div className="bg-white rounded-3xl shadow-xl shadow-indigo-100/50 border border-gray-100 p-8 relative overflow-hidden">
            
            {/* Decorative background blobs */}
            <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-purple-50 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
            
            <div 
                className={`relative border-2 border-dashed rounded-2xl transition-all duration-300 overflow-hidden group z-10
                ${isDragging 
                    ? 'border-indigo-500 bg-indigo-50/40 scale-[0.995]' 
                    : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50/50'
                }
                `}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
            >
                {/* Scanner Effect Line */}
                <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-400 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 
                    ${isDragging ? 'animate-[scan_2s_linear_infinite]' : 'group-hover:animate-[scan_3s_linear_infinite]'}
                `}></div>

                {/* Hidden Inputs */}
                <input 
                    type="file" 
                    ref={fileInputRef}
                    multiple 
                    accept=".pdf, .docx, image/png, image/jpeg, image/webp"
                    className="hidden" 
                    onChange={(e) => handleFiles(e.target.files)}
                />
                <input 
                    type="file" 
                    ref={folderInputRef}
                    multiple 
                    className="hidden" 
                    onChange={(e) => handleFiles(e.target.files)}
                    {...({ webkitdirectory: "", directory: "" } as any)}
                />
                
                <div className="flex flex-col md:flex-row items-center justify-between p-10 gap-10">
                
                    {/* Left Side: Visual & Text */}
                    <div className="flex flex-col md:flex-row items-center gap-8 text-center md:text-left flex-1">
                        
                        <div className={`w-20 h-20 rounded-2xl flex-shrink-0 flex items-center justify-center transition-all duration-500 shadow-lg
                            ${isDragging 
                                ? 'bg-white text-indigo-600 scale-110 rotate-6' 
                                : 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white rotate-3 group-hover:rotate-6 group-hover:scale-105'
                            }
                        `}>
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2 tracking-tight">Upload CVs & Resumes</h3>
                            <p className="text-slate-500 text-sm md:text-base max-w-lg leading-relaxed">
                                Drop your files here to start the AI analysis. We support PDF, Word documents, and Image formats.
                            </p>
                            
                            <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-6">
                                {/* PDF Badge */}
                                <div className="flex items-center px-3 py-1.5 rounded-lg border border-red-100 bg-red-50 text-red-700 text-xs font-bold shadow-sm">
                                    <svg className="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                    PDF
                                </div>
                                {/* DOCX Badge */}
                                <div className="flex items-center px-3 py-1.5 rounded-lg border border-blue-100 bg-blue-50 text-blue-700 text-xs font-bold shadow-sm">
                                    <svg className="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    DOCX
                                </div>
                                {/* Image Badge */}
                                <div className="flex items-center px-3 py-1.5 rounded-lg border border-purple-100 bg-purple-50 text-purple-700 text-xs font-bold shadow-sm">
                                    <svg className="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    Image
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    {/* Right Side: Actions */}
                    <div className="flex flex-col gap-4 w-full md:w-auto min-w-[180px]">
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-indigo-200 hover:shadow-indigo-300 flex items-center justify-center group/btn"
                        >
                            <svg className="w-5 h-5 mr-2 group-hover/btn:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                            Select Files
                        </button>

                        <button 
                            onClick={() => folderInputRef.current?.click()}
                            className="px-6 py-3 bg-white border border-gray-200 hover:border-indigo-200 hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 text-sm font-bold rounded-xl transition-all flex items-center justify-center shadow-sm"
                        >
                            <svg className="w-5 h-5 mr-2 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                            Upload Folder
                        </button>
                        
                        <p className="text-xs text-center text-gray-400 font-medium">
                            Max file size: 20MB
                        </p>
                    </div>
                </div>
            </div>
        </div>

        {/* Processing Queue */}
        {processingQueue.length > 0 && (
            <div className="bg-white rounded-3xl shadow-xl shadow-gray-100/50 border border-gray-100 p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center mr-4">
                            <span className="bg-indigo-100 p-2 rounded-lg mr-3">
                                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                            </span>
                            Processing Queue
                        </h3>
                    </div>
                    
                    {isUploading && (
                        <button 
                            onClick={handleCancel}
                            className="text-xs font-bold text-red-600 hover:text-red-800 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-100 transition-colors flex items-center"
                        >
                            <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            Cancel All
                        </button>
                    )}
                </div>

                {/* Batch Progress Summary - Visible without scrolling */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-6 sticky top-0 z-20">
                    <div className="flex justify-between items-center text-sm font-semibold text-gray-700 mb-2">
                        <span className="flex items-center gap-2">
                            <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                            Batch Progress
                        </span>
                        <span>{overallProgress}% ({processedCount}/{totalFiles})</span>
                    </div>
                    <div className="w-full bg-white border border-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                        <div className="bg-indigo-600 h-full rounded-full transition-all duration-500 ease-out" style={{width: `${overallProgress}%`}}></div>
                    </div>
                    <div className="flex flex-wrap gap-4 mt-3 text-xs font-bold">
                        <span className="text-gray-500 bg-white px-2 py-1 rounded border border-gray-200 shadow-sm">{totalFiles - processedCount} Pending</span>
                        <span className="text-green-600 bg-white px-2 py-1 rounded border border-green-100 shadow-sm">✅ {completedCount} Success</span>
                        {errorCount > 0 && <span className="text-red-500 bg-white px-2 py-1 rounded border border-red-100 shadow-sm">❌ {errorCount} Failed</span>}
                    </div>
                </div>
                
                {/* Scrollable List container */}
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {processingQueue.map((item, idx) => (
                    <div key={idx} className="group relative bg-white border border-gray-100 hover:border-indigo-100 p-5 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-md overflow-hidden">
                        
                        {/* Content */}
                        <div className="flex items-center justify-between relative z-10">
                            <div className="flex items-center gap-4 flex-1">
                                {/* Icon based on status */}
                                <div className={`w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center transition-all duration-500 ${
                                    item.status === 'completed' ? 'bg-green-100 text-green-600' :
                                    item.status === 'error' ? 'bg-red-100 text-red-600' :
                                    'bg-indigo-50 text-indigo-600'
                                }`}>
                                    {item.status === 'processing' ? (
                                       <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
                                           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                       </svg>
                                    ) : item.status === 'completed' ? (
                                        <svg className="w-6 h-6 animate-in zoom-in duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                    ) : item.status === 'error' ? (
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                    ) : (
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    )}
                                </div>

                                <div className="flex-1">
                                    <div className="flex justify-between items-center mb-1">
                                        <p className="font-bold text-gray-800 text-sm truncate pr-8">{item.fileName}</p>
                                        {item.status === 'processing' && (
                                            <span className="text-xs font-bold text-indigo-600">{Math.round(item.progress || 0)}%</span>
                                        )}
                                    </div>
                                    
                                    {/* Progress Bar Container */}
                                    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden relative">
                                        <div 
                                            className={`h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden ${
                                                item.status === 'error' ? 'bg-red-500' : 
                                                item.status === 'completed' ? 'bg-green-500' : 
                                                'bg-gradient-to-r from-indigo-500 to-purple-500'
                                            }`}
                                            style={{ width: `${item.progress || 0}%` }}
                                        >
                                            {/* Shimmer Effect for active processing */}
                                            {item.status === 'processing' && (
                                                <div className="absolute top-0 left-0 bottom-0 right-0 w-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]"></div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="flex justify-between mt-1.5">
                                        <span className="text-xs text-gray-400 font-medium">
                                            {item.status === 'processing' ? 'AI analyzing content...' : 
                                             item.status === 'completed' ? 'Extraction successful' : 
                                             item.status === 'error' ? item.error : 'Queued'}
                                        </span>
                                    </div>
                                </div>
                                
                                {/* Individual Cancel Button */}
                                {(item.status === 'pending' || item.status === 'processing') && (
                                    <button 
                                        onClick={() => handleCancelSingle(item.fileName)}
                                        className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                                        title="Cancel this file"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    ))}
                </div>
            </div>
        )}
        
        <style>{`
          @keyframes scan {
            0% { top: 0%; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
          }
          @keyframes shimmer {
            100% { transform: translateX(100%); }
          }
        `}</style>
    </div>
  );
};

export default Upload;
