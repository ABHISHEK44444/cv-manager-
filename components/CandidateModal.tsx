
import React, { useRef, useState } from 'react';
import { Candidate, CertificationAttachment } from '../types';
import mammoth from 'mammoth';
import { updateCandidate } from '../services/storageService';

// Use PDFJS from window
const pdfjsLib = (window as any).pdfjsLib;
if (pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

interface CandidateModalProps {
  candidate: Candidate;
  onClose: () => void;
}

const CandidateModal: React.FC<CandidateModalProps> = ({ candidate: initialCandidate, onClose }) => {
  // Use local state to reflect updates (like new cert uploads) immediately
  const [candidate, setCandidate] = useState<Candidate>(initialCandidate);
  const certInputRef = useRef<HTMLInputElement>(null);

  if (!candidate) return null;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const handleDownload = () => {
    // 1. Download from Base64 (Browser Storage)
    if (candidate.fileData) {
        try {
            const mimeType = candidate.fileType || 'application/pdf';
            const byteCharacters = atob(candidate.fileData);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: mimeType });
            
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = candidate.fileName || `candidate_file.${mimeType.split('/')[1]}`;
            document.body.appendChild(link);
            link.click();
            
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error("Error downloading original file", e);
            alert("Failed to download original file.");
        }
    } else {
        alert("Original file not found.");
    }
  };

  const handleViewOriginal = async () => {
    if (!candidate.fileData) return;
    try {
        const mimeType = candidate.fileType || 'application/pdf';
        const byteCharacters = atob(candidate.fileData);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            try {
                const result = await mammoth.convertToHtml({ arrayBuffer: byteArray.buffer });
                const htmlContent = result.value;
                const win = window.open("", "_blank");
                if (win) {
                    win.document.write(`<html><body style="font-family:sans-serif;padding:40px;max-width:800px;margin:0 auto;">${htmlContent}</body></html>`);
                    win.document.close();
                }
                return;
            } catch (err) {
                console.error("DOCX Error", err);
            }
        }
        const blob = new Blob([byteArray], { type: mimeType });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    } catch (e) {
        console.error("Error opening file", e);
        alert("Could not open file.");
    }
  };

  const handleViewCertificate = (attachment: CertificationAttachment) => {
    try {
        const byteCharacters = atob(attachment.fileData);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: attachment.fileType });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    } catch (e) {
        console.error("Error viewing certificate", e);
    }
  };

  const handleDownloadCertificate = (attachment: CertificationAttachment) => {
    try {
        const byteCharacters = atob(attachment.fileData);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: attachment.fileType });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = attachment.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    } catch (e) {
        console.error("Error downloading certificate", e);
    }
  };

  const handleDeleteCertificate = async (attachmentId: string) => {
    if (!window.confirm("Are you sure you want to delete this certificate?")) return;
    const updatedAttachments = (candidate.certificationAttachments || []).filter(c => c.id !== attachmentId);
    const updatedCandidate = { ...candidate, certificationAttachments: updatedAttachments };
    await updateCandidate(candidate.id, { certificationAttachments: updatedAttachments });
    setCandidate(updatedCandidate);
  };

  const handleCertUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
        alert("Certificate file too large. Max 2MB.");
        return;
    }
    try {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            const base64String = (reader.result as string).split(',')[1];
            const newCert: CertificationAttachment = {
                id: crypto.randomUUID(),
                fileName: file.name,
                fileData: base64String,
                fileType: file.type,
                uploadedAt: new Date().toISOString()
            };
            const updatedAttachments = [...(candidate.certificationAttachments || []), newCert];
            const updatedCandidate = { ...candidate, certificationAttachments: updatedAttachments };
            setCandidate(updatedCandidate);
            await updateCandidate(candidate.id, { certificationAttachments: updatedAttachments });
        };
    } catch (error) {
        console.error("Upload failed", error);
    }
    if (certInputRef.current) certInputRef.current.value = '';
  };

  const getFileButtonLabel = () => {
      if (!candidate.fileData) return 'File Not Saved';
      if (candidate.fileType === 'application/pdf') return 'View PDF';
      if (candidate.fileType?.startsWith('image/')) return 'View Image';
      if (candidate.fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'View Word Doc';
      return 'View File';
  };

  const hasFile = Boolean(candidate.fileData);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-gray-900 bg-opacity-60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200 overflow-hidden">
        
        <div className="flex-shrink-0 bg-white z-10 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6">
            <div className="flex items-center gap-5 w-full sm:w-auto">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm relative text-indigo-600 font-bold text-3xl sm:text-4xl tracking-wide">
                  {candidate.profileImage ? (
                    <img 
                      src={candidate.profileImage} 
                      alt={candidate.name} 
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.parentElement!.innerText = getInitials(candidate.name);
                      }}
                    />
                  ) : (
                    getInitials(candidate.name)
                  )}
              </div>
              
              <div className="flex-grow min-w-0">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 truncate leading-tight">{candidate.name}</h2>
                  <p className="text-indigo-600 font-medium text-lg truncate">{candidate.role}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 mt-4 sm:mt-0 pl-24 sm:pl-0 self-end sm:self-auto">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${candidate.isShortlisted ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-white text-gray-500 border-gray-200 shadow-sm'}`}>
                  {candidate.isShortlisted ? 'Shortlisted' : 'Not Shortlisted'}
              </span>
              <button onClick={onClose} className="text-gray-400 hover:text-indigo-500 p-2 rounded-full hover:bg-indigo-50 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <div className="space-y-8 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center text-gray-500 mb-2">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                          <span className="text-xs font-semibold uppercase tracking-wide">Experience (Yrs)</span>
                      </div>
                      <p className="text-lg font-bold text-gray-800">{candidate.totalExperienceYears} Years</p>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center text-gray-500 mb-2">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          <span className="text-xs font-semibold uppercase tracking-wide">Current Location</span>
                      </div>
                      <p className="text-lg font-bold text-gray-800">{candidate.currentLocation}</p>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center text-gray-500 mb-3">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                          <span className="text-xs font-semibold uppercase tracking-wide">Contact Details</span>
                      </div>
                      <div className="space-y-3">
                          <div className="flex items-center">
                              <svg className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                              <p className="text-sm font-medium text-gray-800 truncate" title={candidate.email}>{candidate.email}</p>
                          </div>
                          <div className="flex items-center">
                              <svg className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                              <p className="text-sm text-gray-600">{candidate.phone}</p>
                          </div>
                      </div>
                  </div>
              </div>

              <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-3">Professional Summary</h3>
                  <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm text-gray-700 leading-relaxed">
                      {candidate.summary || "No summary available."}
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                      <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                          <span className="bg-indigo-100 text-indigo-600 p-1.5 rounded-lg mr-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                          </span>
                          Key Skills
                      </h3>
                      <div className="flex flex-wrap gap-2.5">
                          {candidate.skills && candidate.skills.length > 0 ? candidate.skills.map((skill, i) => (
                              <div key={i} className="inline-flex items-center px-3.5 py-2 rounded-lg text-sm font-medium bg-white border border-slate-200 text-slate-700 shadow-sm hover:border-indigo-400 hover:text-indigo-600 hover:shadow-md transition-all duration-200 cursor-default select-none">
                                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mr-2.5"></div>
                                  {skill}
                              </div>
                          )) : <span className="text-gray-400 italic">No skills extracted.</span>}
                      </div>
                  </div>

                  <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-800 flex items-center">
                            <span className="bg-green-100 text-green-600 p-1.5 rounded-lg mr-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                                </svg>
                            </span>
                            Certifications
                        </h3>
                        <div className="flex gap-2">
                             <input 
                                type="file" 
                                ref={certInputRef} 
                                className="hidden" 
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={handleCertUpload}
                             />
                             <button 
                                onClick={() => certInputRef.current?.click()}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-xs font-bold border border-green-200 transition-all shadow-sm"
                             >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                                Add Certificate
                             </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2.5 mb-4">
                          {candidate.certifications && candidate.certifications.length > 0 ? candidate.certifications.map((cert, i) => (
                              <div key={i} className="inline-flex items-center px-3.5 py-2 rounded-lg text-sm font-medium bg-white border border-green-200 text-green-700 shadow-sm hover:border-green-400 hover:text-green-800 hover:shadow-md transition-all duration-200 cursor-default select-none">
                                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 mr-2.5"></div>
                                  {cert}
                              </div>
                          )) : <span className="text-gray-400 italic text-sm">No certifications extracted.</span>}
                      </div>

                      {candidate.certificationAttachments && candidate.certificationAttachments.length > 0 && (
                          <div className="space-y-2 mt-4">
                              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Attached Documents</p>
                              {candidate.certificationAttachments.map(attachment => (
                                  <div key={attachment.id} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-sm hover:border-green-200 transition-colors">
                                      <div className="flex items-center truncate mr-3">
                                          <div className={`p-2 rounded-lg mr-3 ${attachment.fileType === 'application/pdf' ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                          </div>
                                          <span className="text-sm text-gray-700 font-medium truncate" title={attachment.fileName}>{attachment.fileName}</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                          <button 
                                            onClick={() => handleViewCertificate(attachment)}
                                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                            title="View Certificate"
                                          >
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                          </button>
                                          <button 
                                            onClick={() => handleDownloadCertificate(attachment)}
                                            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                            title="Download Certificate"
                                          >
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                          </button>
                                          <button 
                                            onClick={() => handleDeleteCertificate(attachment.id)}
                                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Delete Attachment"
                                          >
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                          </button>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
              </div>
          </div>
        </div>

        <div className="flex-shrink-0 bg-white border-t border-gray-200 p-6">
           <div className="bg-indigo-50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-indigo-100">
                <div className="flex items-center">
                    <svg className="w-8 h-8 text-indigo-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <div>
                        <p className="text-sm font-bold text-indigo-900">Original Source File</p>
                        <p className="text-xs text-indigo-600 font-medium">{candidate.fileName}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button 
                        onClick={handleViewOriginal}
                        disabled={!hasFile}
                        className={`flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg transition-colors shadow-sm w-full sm:w-auto border
                            ${hasFile 
                                ? 'bg-white border-indigo-200 hover:bg-indigo-50 text-indigo-700' 
                                : 'bg-slate-50 border-gray-200 text-gray-400 cursor-not-allowed'
                            }`}
                        title={!hasFile ? "Original file not available" : "View original file"}
                    >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        {getFileButtonLabel()}
                    </button>

                    <button 
                        onClick={handleDownload}
                        className="flex items-center justify-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-indigo-200 w-full sm:w-auto"
                    >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        {hasFile ? 'Download PDF' : 'Download Profile'}
                    </button>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default CandidateModal;
