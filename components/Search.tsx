
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Candidate, FilterState } from '../types';
import CandidateCard from './CandidateCard';
import CandidateModal from './CandidateModal';
import { updateCandidate, deleteCandidate } from '../services/storageService';

interface SearchProps {
  candidates: Candidate[];
  refreshData: () => void;
}

// Reusable Number Input with Custom Arrows
interface NumberInputProps {
  value: number | '';
  onChange: (val: number | '') => void;
  placeholder: string;
  min?: number;
}

const NumberInput: React.FC<NumberInputProps> = ({ value, onChange, placeholder, min = 0 }) => {
  const handleIncrement = () => {
    const current = value === '' ? 0 : value;
    onChange(current + 1);
  };

  const handleDecrement = () => {
    const current = value === '' ? 0 : value;
    if (current > min) {
      onChange(current - 1);
    } else if (current === min) {
        onChange(min);
    }
  };

  return (
    <div className="relative flex-1 group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="w-4 h-4 text-gray-400 group-focus-within:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <input
          type="number"
          placeholder={placeholder}
          min={min}
          className="w-full pl-9 pr-8 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 transition-all shadow-sm hover:border-indigo-300 appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none -moz-appearance-textfield"
          value={value}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '')}
        />
        {/* Custom Arrows */}
        <div className="absolute inset-y-0 right-0 flex flex-col border-l border-gray-100 my-1.5 mr-1">
            <button 
                onClick={(e) => { e.preventDefault(); handleIncrement(); }}
                className="flex-1 px-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-tr-md transition-colors flex items-center justify-center outline-none"
                type="button"
                tabIndex={-1}
            >
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" /></svg>
            </button>
            <button 
                onClick={(e) => { e.preventDefault(); handleDecrement(); }}
                className="flex-1 px-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-br-md transition-colors flex items-center justify-center outline-none"
                type="button"
                tabIndex={-1}
            >
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
            </button>
        </div>
    </div>
  );
};

// Reusable Searchable Dropdown Component
interface SearchableDropdownProps {
  label: string;
  icon: React.ReactNode;
  options: { value: string; count: number }[];
  selectedValue: string;
  onChange: (value: string) => void;
  placeholder: string;
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({ 
  label, 
  icon, 
  options, 
  selectedValue, 
  onChange, 
  placeholder 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filter options based on internal search term
  const filteredOptions = options.filter(opt => 
    opt.value.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle selection
  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
    setSearchTerm(''); // Reset search on select
  };

  return (
    <div className="relative group" ref={dropdownRef}>
      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">{label}</label>
      
      {/* Trigger Button */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`relative w-full pl-10 pr-10 py-3 text-sm border rounded-xl bg-white text-gray-900 transition-all shadow-sm cursor-pointer select-none flex items-center
          ${isOpen ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-gray-200 hover:border-indigo-300'}
        `}
      >
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          {icon}
        </div>
        <span className={`block truncate ${!selectedValue ? 'text-gray-500' : ''}`}>
          {selectedValue || placeholder}
        </span>
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <svg className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute z-50 mt-2 w-full bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Internal Search Bar */}
          <div className="p-2 border-b border-gray-100 sticky top-0 bg-white z-10">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                className="block w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                placeholder="Search options..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Scrollable List - Fixed height for rolling effect (~5-6 items) */}
          <div className="max-h-60 overflow-y-auto">
            <div 
              onClick={() => handleSelect('')}
              className={`px-4 py-2.5 text-sm cursor-pointer hover:bg-indigo-50 transition-colors flex justify-between items-center
                ${selectedValue === '' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-700'}
              `}
            >
              <span>{placeholder}</span>
            </div>
            
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
                  className={`px-4 py-2.5 text-sm cursor-pointer hover:bg-indigo-50 transition-colors flex justify-between items-center group
                    ${selectedValue === opt.value ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-700'}
                  `}
                >
                  <span className="truncate mr-2">{opt.value}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${selectedValue === opt.value ? 'bg-white text-indigo-600' : 'bg-gray-100 text-gray-500 group-hover:bg-white'}`}>
                    {opt.count}
                  </span>
                </div>
              ))
            ) : (
              <div className="px-4 py-3 text-sm text-gray-400 text-center italic">
                No matches found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


const Search: React.FC<SearchProps> = ({ candidates, refreshData }) => {
  const location = useLocation();
  const [filters, setFilters] = useState<FilterState>({
    role: '',
    minExp: '',
    maxExp: '',
    location: '',
    query: '',
    skills: []
  });

  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>(candidates);
  const [showShortlistedOnly, setShowShortlistedOnly] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterAnimationComplete, setFilterAnimationComplete] = useState(false);
  const [skillSearch, setSkillSearch] = useState('');
  const [isSkillsExpanded, setIsSkillsExpanded] = useState(false);

  // Manage overflow state to prevent dropdown clipping
  useEffect(() => {
    if (showFilters) {
      const timer = setTimeout(() => setFilterAnimationComplete(true), 320); // Wait for transition
      return () => clearTimeout(timer);
    } else {
      setFilterAnimationComplete(false);
    }
  }, [showFilters]);

  // Handle initialization from navigation state (Dashboard clicks)
  useEffect(() => {
    if (location.state && (location.state as any).filterShortlisted) {
        setShowShortlistedOnly(true);
        // Clear other filters for clean view
        setFilters({ role: '', minExp: '', maxExp: '', location: '', query: '', skills: [] });
        // Clear history state so refresh/back doesn't stick
        window.history.replaceState({}, '');
    }
  }, [location]);

  // Extract Top Locations by Frequency (Deduplicated Case-Insensitive)
  const topLocations = useMemo(() => {
    const locMap = new Map<string, { display: string; count: number }>();
    candidates.forEach(c => {
      if (c.currentLocation) {
        const raw = c.currentLocation.trim();
        const key = raw.toLowerCase();
        const entry = locMap.get(key);
        
        if (entry) {
            entry.count++;
            // Prefer "New York" over "new york" if found later
            if (raw !== entry.display && /[A-Z]/.test(raw) && !/[A-Z]/.test(entry.display)) {
                entry.display = raw;
            }
        } else {
            locMap.set(key, { display: raw, count: 1 });
        }
      }
    });
    
    return Array.from(locMap.values())
      .sort((a, b) => {
        if (b.count === a.count) return a.display.localeCompare(b.display);
        return b.count - a.count;
      })
      .slice(0, 50) 
      .map(x => ({ value: x.display, count: x.count }));
  }, [candidates]);

  // Extract Top Roles by Frequency (Deduplicated Case-Insensitive)
  const topRoles = useMemo(() => {
    const roleMap = new Map<string, { display: string; count: number }>();
    candidates.forEach(c => {
      if (c.role) {
        const raw = c.role.trim();
        const key = raw.toLowerCase();
        const entry = roleMap.get(key);

        if (entry) {
            entry.count++;
            if (raw !== entry.display && /[A-Z]/.test(raw) && !/[A-Z]/.test(entry.display)) {
                entry.display = raw;
            }
        } else {
            roleMap.set(key, { display: raw, count: 1 });
        }
      }
    });

    return Array.from(roleMap.values())
      .sort((a, b) => {
        if (b.count === a.count) return a.display.localeCompare(b.display);
        return b.count - a.count;
      })
      .slice(0, 50)
      .map(x => ({ value: x.display, count: x.count }));
  }, [candidates]);

  // Extract most common skills (Deduplicated Case-Insensitive)
  const commonSkills = useMemo(() => {
    const skillMap = new Map<string, { display: string; count: number }>();
    
    candidates.forEach(c => {
      c.skills.forEach(s => {
        if (s) {
          const raw = s.trim();
          const key = raw.toLowerCase();
          const entry = skillMap.get(key);
          
          if (entry) {
            entry.count++;
            // Prefer "React" over "react"
            if (raw !== entry.display && /[A-Z]/.test(raw) && !/[A-Z]/.test(entry.display)) {
                entry.display = raw;
            }
          } else {
            skillMap.set(key, { display: raw, count: 1 });
          }
        }
      });
    });

    return Array.from(skillMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 100) // Increased limit
      .map(x => x.display);
  }, [candidates]);

  // Filter available skills based on search term
  const filteredSkills = useMemo(() => {
    if (!skillSearch) return commonSkills;
    return commonSkills.filter(skill => skill.toLowerCase().includes(skillSearch.toLowerCase()));
  }, [commonSkills, skillSearch]);

  // Determine visible skills based on expansion and search
  const visibleSkills = (skillSearch || isSkillsExpanded) ? filteredSkills : filteredSkills.slice(0, 20);

  useEffect(() => {
    let result = candidates;

    // 1. Text Search
    if (filters.query) {
      const q = filters.query.toLowerCase();
      result = result.filter(c => 
        c.name.toLowerCase().includes(q) || 
        c.skills.some(s => s.toLowerCase().includes(q)) ||
        c.summary.toLowerCase().includes(q) ||
        c.certifications.some(cert => cert.toLowerCase().includes(q))
      );
    }

    // 2. Role Filter (Case-Insensitive)
    if (filters.role) {
      result = result.filter(c => c.role?.toLowerCase() === filters.role.toLowerCase());
    }

    // 3. Location Filter (Case-Insensitive)
    if (filters.location) {
      result = result.filter(c => c.currentLocation?.toLowerCase() === filters.location.toLowerCase());
    }

    // 4. Experience Range
    if (filters.minExp !== '') {
      result = result.filter(c => c.totalExperienceYears >= (filters.minExp as number));
    }
    if (filters.maxExp !== '') {
      result = result.filter(c => c.totalExperienceYears <= (filters.maxExp as number));
    }

    // 5. Skill Tags Filter (AND logic)
    if (filters.skills.length > 0) {
      result = result.filter(c => 
        filters.skills.every(filterSkill => 
          c.skills.some(candSkill => candSkill.toLowerCase() === filterSkill.toLowerCase())
        )
      );
    }

    // 6. Shortlist toggle
    if (showShortlistedOnly) {
      result = result.filter(c => c.isShortlisted);
    }

    setFilteredCandidates(result);
  }, [filters, candidates, showShortlistedOnly]);

  const handleToggleShortlist = (id: string) => {
    const candidate = candidates.find(c => c.id === id);
    if (candidate) {
      updateCandidate(id, { isShortlisted: !candidate.isShortlisted });
      refreshData();
    }
  };

  const handleDelete = (id: string) => {
    if(window.confirm("Are you sure you want to delete this candidate?")) {
      deleteCandidate(id);
      refreshData();
      if (selectedIds.has(id)) {
        const newSet = new Set(selectedIds);
        newSet.delete(id);
        setSelectedIds(newSet);
      }
    }
  }
  
  const toggleSkillFilter = (skill: string) => {
    setFilters(prev => {
      // Find if skill already selected (case-insensitive check to be safe, though display name should match)
      const existing = prev.skills.find(s => s.toLowerCase() === skill.toLowerCase());
      if (existing) {
        return { ...prev, skills: prev.skills.filter(s => s !== existing) };
      } else {
        return { ...prev, skills: [...prev.skills, skill] };
      }
    });
  };

  const clearFilters = () => {
    setFilters({ role: '', minExp: '', maxExp: '', location: '', query: '', skills: [] });
    setShowShortlistedOnly(false);
    setSkillSearch('');
  };

  // Selection Logic
  const handleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredCandidates.length && filteredCandidates.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredCandidates.map(c => c.id)));
    }
  };

  const handleBulkShortlist = () => {
      let updated = false;
      selectedIds.forEach(id => {
          const cand = candidates.find(c => c.id === id);
          if (cand && !cand.isShortlisted) {
              updateCandidate(id, { isShortlisted: true });
              updated = true;
          }
      });
      if (updated) {
          refreshData();
          setSelectedIds(new Set());
      }
  };

  const handleBulkDelete = () => {
      if (window.confirm(`Are you sure you want to delete ${selectedIds.size} candidates?`)) {
          selectedIds.forEach(id => deleteCandidate(id));
          refreshData();
          setSelectedIds(new Set());
      }
  };

  const hasActiveFilters = filters.role || filters.location || filters.minExp !== '' || filters.maxExp !== '' || filters.skills.length > 0 || showShortlistedOnly || filters.query;
  const isAllSelected = filteredCandidates.length > 0 && selectedIds.size === filteredCandidates.length;
  const isIndeterminate = selectedIds.size > 0 && selectedIds.size < filteredCandidates.length;

  return (
    <div className="space-y-8 pb-32">
      
      {/* Main Search Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-6">
        {/* Search Input & Top Controls */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow group">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <svg className="w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search by name, skills, or keywords..."
              className="w-full py-3.5 pl-12 pr-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 text-gray-900 bg-white transition-all duration-200 shadow-sm"
              value={filters.query}
              onChange={(e) => setFilters(prev => ({ ...prev, query: e.target.value }))}
            />
          </div>
          
          {/* Action Buttons - Grid on mobile for equal width */}
          <div className="grid grid-cols-2 md:flex gap-3 flex-shrink-0">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center justify-center md:justify-between px-5 py-3.5 border rounded-xl font-semibold transition-all duration-200 shadow-sm ${showFilters ? 'bg-indigo-50 border-indigo-200 text-indigo-700 ring-2 ring-indigo-100' : 'bg-white border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600'}`}
            >
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                Filters
              </div>
              <svg className={`w-4 h-4 ml-2 transform transition-transform duration-200 hidden md:block ${showFilters ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            <button 
              onClick={() => setShowShortlistedOnly(!showShortlistedOnly)}
              className={`flex items-center justify-center px-5 py-3.5 border rounded-xl font-semibold transition-all duration-200 whitespace-nowrap shadow-sm ${showShortlistedOnly ? 'bg-amber-50 border-amber-200 text-amber-700 ring-2 ring-amber-100' : 'bg-white border-gray-200 text-gray-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600'}`}
            >
              <svg className={`w-5 h-5 mr-2 ${showShortlistedOnly ? 'fill-current' : 'text-gray-400'}`} stroke="currentColor" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
              Shortlisted
            </button>
          </div>
        </div>

        {/* Collapsible Accordion Filters Area */}
        <div 
          className={`grid transition-all duration-300 ease-in-out ${
            showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className={`${filterAnimationComplete && showFilters ? 'overflow-visible' : 'overflow-hidden'}`}>
            <div className="pt-6 md:pt-8 mt-2 border-t border-gray-100">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-8">
                
                {/* Role Searchable Dropdown (4 cols) */}
                <div className="md:col-span-4 relative z-20">
                  <SearchableDropdown
                    label="Job Role"
                    placeholder="All Roles"
                    options={topRoles}
                    selectedValue={filters.role}
                    onChange={(val) => setFilters(prev => ({ ...prev, role: val }))}
                    icon={
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    }
                  />
                </div>

                {/* Location Searchable Dropdown (4 cols) */}
                <div className="md:col-span-4 relative z-10">
                  <SearchableDropdown
                    label="Location"
                    placeholder="All Locations"
                    options={topLocations}
                    selectedValue={filters.location}
                    onChange={(val) => setFilters(prev => ({ ...prev, location: val }))}
                    icon={
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    }
                  />
                </div>

                {/* Experience Range (4 cols) */}
                <div className="md:col-span-4">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Experience (Years)</label>
                  <div className="flex items-center gap-3">
                    <NumberInput 
                        placeholder="Min Yrs"
                        value={filters.minExp}
                        onChange={(val) => setFilters(prev => ({ ...prev, minExp: val }))}
                    />
                    <span className="text-gray-300 font-bold">-</span>
                    <NumberInput 
                        placeholder="Max Yrs"
                        value={filters.maxExp}
                        onChange={(val) => setFilters(prev => ({ ...prev, maxExp: val }))}
                    />
                  </div>
                </div>
              </div>

              {/* Skills Cloud (Searchable & Expandable) */}
              <div>
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Filter by Skills</label>
                    
                    {/* Skill Search Input */}
                    <div className="relative w-full sm:w-48">
                        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                            <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </div>
                        <input 
                            type="text" 
                            placeholder="Find a skill..." 
                            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white bg-gray-50 text-gray-900 transition-colors"
                            value={skillSearch}
                            onChange={(e) => setSkillSearch(e.target.value)}
                        />
                    </div>
                 </div>
                 
                 <div className={`flex flex-wrap gap-2.5 transition-all duration-300 ${isSkillsExpanded ? 'max-h-80 overflow-y-auto pr-2 custom-scrollbar' : ''}`}>
                  {visibleSkills.map(skill => {
                    const isSelected = filters.skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        onClick={() => toggleSkillFilter(skill)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200 flex items-center
                          ${isSelected 
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-200' 
                            : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50'
                          }`}
                      >
                        {isSelected && <svg className="w-3 h-3 mr-1 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        {skill}
                      </button>
                    );
                  })}
                  
                  {visibleSkills.length === 0 && (
                      <p className="text-gray-400 text-sm italic w-full text-center py-2">No skills found matching "{skillSearch}".</p>
                  )}
                </div>

                {/* Show More/Less Toggle - Moved outside for better access */}
                {!skillSearch && filteredSkills.length > 20 && (
                     <div className="mt-3 flex justify-center md:justify-start">
                        <button 
                            onClick={() => setIsSkillsExpanded(!isSkillsExpanded)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition-all flex items-center"
                        >
                            {isSkillsExpanded ? (
                                <>Show Less <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg></>
                            ) : (
                                <>+{filteredSkills.length - 20} More <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg></>
                            )}
                        </button>
                    </div>
                )}
              </div>

               {/* Active Filter Summary & Clear Button */}
               {hasActiveFilters && (
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-6 pt-6 border-t border-gray-100 gap-4 animate-in fade-in duration-300">
                    <div className="flex flex-wrap gap-2 items-center">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-1">Active:</span>
                        {filters.role && <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold shadow-sm">{filters.role}</span>}
                        {filters.location && <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold shadow-sm">{filters.location}</span>}
                        {(filters.minExp !== '' || filters.maxExp !== '') && <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold shadow-sm">Exp: {filters.minExp || 0}-{filters.maxExp || '+'} yrs</span>}
                        {filters.skills.length > 0 && filters.skills.map(s => <span key={s} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold border border-indigo-100">{s}</span>)}
                        {showShortlistedOnly && <span className="px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-semibold border border-amber-100 flex items-center"><svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.038 3.192a1 1 0 00.95.69h3.362c.969 0 1.371 1.24.588 1.81l-2.72 2.055a1 1 0 00-.363 1.118l1.038 3.192c.3.922-.755 1.688-1.538 1.118l-2.72-2.055a1 1 0 00-1.176 0l-2.72 2.055c-.783.57-1.838-.197-1.538-1.118l1.038-3.192a1 1 0 00-.363-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.361a1 1 0 00.951-.69l1.038-3.192z"/></svg>Shortlisted</span>}
                    </div>
                    <button 
                      onClick={clearFilters}
                      className="text-xs font-bold text-red-500 hover:text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg transition-colors flex items-center"
                    >
                      <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      Clear All Filters
                    </button>
                  </div>
               )}
            </div>
          </div>
        </div>
      </div>

      {/* Results Stats & Bulk Actions Trigger */}
      <div className="flex items-center justify-between mb-6 px-2">
        <h2 className="text-xl font-bold text-gray-900">
          Search Results <span className="text-gray-400 font-medium ml-1 text-base">({filteredCandidates.length})</span>
        </h2>

        {filteredCandidates.length > 0 && (
            <button
                onClick={handleSelectAll}
                className={`group flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 border shadow-sm select-none
                    ${isAllSelected 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-indigo-200' 
                        : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50/30'
                    }
                `}
            >
                <div className={`relative flex items-center justify-center w-5 h-5 rounded-md border transition-all duration-200
                    ${isAllSelected 
                        ? 'bg-white border-white text-indigo-600' 
                        : 'bg-white border-gray-300 group-hover:border-indigo-400'
                    }
                `}>
                    <svg 
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${isAllSelected ? 'scale-100' : 'scale-0'}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                    >
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                     {isIndeterminate && !isAllSelected && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-2.5 h-2.5 bg-indigo-500 rounded-sm"></div>
                        </div>
                     )}
                </div>
                <span className="tracking-tight">{isAllSelected ? 'All Selected' : 'Select All'}</span>
            </button>
        )}
      </div>

      {/* Grid */}
      {filteredCandidates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {filteredCandidates.map(candidate => (
            <CandidateCard 
              key={candidate.id} 
              candidate={candidate} 
              onToggleShortlist={handleToggleShortlist}
              onDelete={handleDelete}
              onViewProfile={setSelectedCandidate}
              isSelected={selectedIds.has(candidate.id)}
              onSelect={handleSelect}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-3xl border-2 border-dashed border-gray-200">
          <div className="mx-auto h-16 w-16 text-gray-200 mb-4">
             <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900">No candidates found</h3>
          <p className="text-gray-500 mt-2">We couldn't find any matches for your current filters.</p>
          <button onClick={clearFilters} className="mt-6 px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">Reset filters</button>
        </div>
      )}

      {/* Modal */}
      {selectedCandidate && (
        <CandidateModal 
          candidate={selectedCandidate} 
          onClose={() => setSelectedCandidate(null)} 
        />
      )}

      {/* Bulk Action Floating Bar (Improved) */}
      <div 
        className={`fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-md border border-gray-200 px-6 py-4 rounded-2xl shadow-2xl shadow-indigo-900/20 flex items-center gap-6 transition-all duration-500 z-40
        ${selectedIds.size > 0 ? 'translate-y-0 opacity-100' : 'translate-y-40 opacity-0 pointer-events-none'}`}
      >
           <div className="flex items-center gap-3">
               <div className="bg-indigo-600 text-white text-sm font-bold h-8 w-8 rounded-full flex items-center justify-center shadow-sm">
                   {selectedIds.size}
               </div>
               <span className="font-semibold text-gray-700">Selected</span>
           </div>

           <div className="h-8 w-px bg-gray-200 mx-2"></div>

           <div className="flex items-center gap-3">
                <button onClick={handleBulkShortlist} className="flex items-center px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition-colors text-sm font-bold">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                        Shortlist
                </button>
                <button onClick={handleBulkDelete} className="flex items-center px-4 py-2.5 bg-white border border-gray-200 hover:border-red-200 hover:bg-red-50 text-gray-700 hover:text-red-600 rounded-xl transition-colors text-sm font-semibold">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        Delete
                </button>
           </div>

           <div className="h-8 w-px bg-gray-200 mx-2"></div>

           <button 
                onClick={() => setSelectedIds(new Set())} 
                className="text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors px-2"
            >
                Cancel
           </button>
      </div>
    </div>
  );
};

export default Search;
