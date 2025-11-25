
import React from 'react';
import { Candidate } from '../types';

interface CandidateCardProps {
  candidate: Candidate;
  onToggleShortlist: (id: string) => void;
  onDelete: (id: string) => void;
  onViewProfile: (candidate: Candidate) => void;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const CandidateCard: React.FC<CandidateCardProps> = ({ candidate, onToggleShortlist, onDelete, onViewProfile, isSelected, onSelect }) => {
  
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  return (
    <div 
      className={`relative flex flex-col h-full rounded-2xl border p-6 transition-all duration-300 group cursor-default
        ${isSelected 
          ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500 shadow-md z-10' 
          : 'bg-white border-gray-200 hover:border-indigo-300 hover:shadow-lg hover:-translate-y-1'
        }
      `}
      onClick={(e) => {
        // Allow clicking card background to select/deselect if not clicking a button
        if (e.target === e.currentTarget) {
            onSelect(candidate.id);
        }
      }}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-start gap-3 flex-1 min-w-0 mr-3">
          {/* Custom Selection Checkbox */}
          <div 
            className="pt-1 pr-1 cursor-pointer z-20 flex-shrink-0" 
            onClick={(e) => { e.stopPropagation(); onSelect(candidate.id); }}
          >
            <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-200 
                ${isSelected 
                    ? 'bg-indigo-600 border-indigo-600 shadow-sm scale-110' 
                    : 'bg-white border-blue-300 hover:border-indigo-400'
                }
            `}>
                <svg 
                    className={`w-3.5 h-3.5 text-white transition-transform duration-200 ${isSelected ? 'scale-100' : 'scale-0'}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
            </div>
          </div>

          {/* Profile Image or Avatar Fallback */}
          <div className="relative flex-shrink-0">
            <div 
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center overflow-hidden shadow-inner cursor-pointer transition-all duration-300 ${isSelected ? 'border-indigo-300' : 'bg-gray-50 border-indigo-100'}`} 
                onClick={() => onViewProfile(candidate)}
            >
                {candidate.profileImage ? (
                <img 
                    src={candidate.profileImage} 
                    alt={candidate.name} 
                    className="w-full h-full object-contain"
                    onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).parentElement!.innerText = getInitials(candidate.name);
                    }}
                />
                ) : (
                <span className="text-indigo-600 font-bold text-lg tracking-wide">
                    {getInitials(candidate.name)}
                </span>
                )}
            </div>
            {/* Selected Overlay Icon */}
            {isSelected && (
                <div className="absolute -bottom-1 -right-1 bg-indigo-600 rounded-full p-0.5 border-2 border-white shadow-sm">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                </div>
            )}
          </div>
          
          <div className="flex-grow min-w-0 pt-0.5">
            <h3 className="text-xl font-bold text-gray-900 leading-tight group-hover:text-indigo-600 transition-colors cursor-pointer truncate pr-1" onClick={() => onViewProfile(candidate)}>
                {candidate.name}
            </h3>
            <p className="text-indigo-600 font-semibold text-sm mt-1 truncate">{candidate.role}</p>
          </div>
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); onToggleShortlist(candidate.id); }}
          className={`flex-shrink-0 p-2 rounded-xl transition-all duration-200 shadow-sm ${candidate.isShortlisted ? 'bg-amber-400 text-white ring-2 ring-amber-200 shadow-amber-100' : 'bg-white border border-gray-100 text-gray-300 hover:text-amber-400 hover:bg-amber-50'}`}
          title={candidate.isShortlisted ? "Remove from shortlist" : "Add to shortlist"}
        >
          <svg className="w-5 h-5" fill={candidate.isShortlisted ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="flex items-center bg-indigo-50/30 border border-indigo-100 px-3 py-2 rounded-lg">
          <svg className="w-4 h-4 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
          <span className="text-sm font-medium text-indigo-700/80">{candidate.totalExperienceYears} Yrs Exp</span>
        </div>
        <div className="flex items-center bg-indigo-50/30 border border-indigo-100 px-3 py-2 rounded-lg truncate">
          <svg className="w-4 h-4 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          <span className="text-sm font-medium text-indigo-700/80 truncate" title={candidate.currentLocation}>{candidate.currentLocation}</span>
        </div>
      </div>

      <p className="text-gray-500 text-sm mb-4 line-clamp-3 leading-relaxed flex-grow">
        {candidate.summary}
      </p>

      <div className="space-y-2 mb-5">
        <div className="flex items-center text-xs text-gray-500 group/link">
          <svg className="w-3.5 h-3.5 mr-2 text-gray-400 flex-shrink-0 group-hover/link:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
          <span className="truncate hover:text-indigo-600 transition-colors cursor-pointer">{candidate.email}</span>
        </div>
        <div className="flex items-center text-xs text-gray-500">
           <svg className="w-3.5 h-3.5 mr-2 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span className="truncate">Pref: {candidate.preferredLocation}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {candidate.skills.slice(0, 4).map((skill, i) => (
          <span key={i} className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${isSelected ? 'bg-white border-indigo-100 text-indigo-700' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>
            {skill}
          </span>
        ))}
        {candidate.skills.length > 4 && (
          <span className="bg-white border border-gray-100 text-gray-500 px-2.5 py-1 rounded-md text-xs font-semibold">
            +{candidate.skills.length - 4}
          </span>
        )}
      </div>

      <div className="flex justify-between items-center pt-4 border-t border-gray-200/60 mt-auto">
        <span className="text-xs text-slate-400 font-medium">Added {formatDate(candidate.dateAdded)}</span>
        <div className="flex gap-3">
             <button 
                onClick={(e) => { e.stopPropagation(); onDelete(candidate.id); }}
                className="text-slate-400 hover:bg-red-50 hover:text-red-600 text-xs font-medium px-2 py-1 rounded transition-colors"
            >
                Delete
            </button>
            <button 
                onClick={(e) => { e.stopPropagation(); onViewProfile(candidate); }}
                className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center"
            >
                View Profile
                <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
        </div>
      </div>
    </div>
  );
};

export default CandidateCard;
