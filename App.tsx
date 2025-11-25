
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Upload from './components/Upload';
import Search from './components/Search';
import Dashboard from './components/Dashboard';
import { getCandidates } from './services/storageService';
import { Candidate } from './types';

const NavLink = ({ to, children, icon }: { to: string; children?: React.ReactNode; icon: React.ReactNode }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link
      to={to}
      className={`group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 mb-1.5
        ${isActive 
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
        }`}
    >
      <span className={`mr-3 transition-colors ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-white'}`}>
        {icon}
      </span>
      {children}
    </Link>
  );
};

const Layout = ({ children }: { children?: React.ReactNode }) => {
  return (
    <div className="min-h-screen flex bg-slate-50 font-sans selection:bg-indigo-100">
      {/* Sidebar */}
      <aside className="w-72 bg-slate-900 border-r border-slate-800 fixed inset-y-0 left-0 z-20 hidden md:flex flex-col shadow-xl">
        <div className="p-8">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-900/50">
               <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
               </svg>
            </div>
            <span className="text-xl font-bold text-white tracking-tight">CV Manager</span>
          </div>
        </div>
        
        <nav className="flex-1 px-4 overflow-y-auto space-y-1">
            <p className="px-4 text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 mt-2">Platform</p>
            <NavLink to="/" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>}>
              Dashboard
            </NavLink>
            <NavLink to="/search" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}>
              Candidates
            </NavLink>
            <NavLink to="/upload" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>}>
              Upload CVs
            </NavLink>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button className="flex items-center w-full p-3 hover:bg-slate-800 rounded-xl transition-colors group">
            <div className="w-10 h-10 rounded-full bg-white border-2 border-slate-700 shadow-sm flex items-center justify-center overflow-hidden">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/CommScope_logo.svg/512px-CommScope_logo.svg.png" 
                alt="CommScope" 
                className="w-full h-full object-contain p-0.5"
                onError={(e) => {
                    e.currentTarget.src = "https://ui-avatars.com/api/?name=Admin&background=random";
                    e.currentTarget.className = "w-full h-full object-cover";
                }}
              />
            </div>
            <div className="ml-3 text-left">
              <p className="text-sm font-semibold text-slate-200 group-hover:text-white transition-colors">Admin</p>
            </div>
            <svg className="w-4 h-4 ml-auto text-slate-600 group-hover:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full bg-slate-900/90 backdrop-blur-md border-b border-slate-800 z-30 px-4 py-3 flex justify-between items-center shadow-sm">
         <div className="flex items-center space-x-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
               <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
               </svg>
            </div>
            <span className="text-lg font-bold text-white">CV Manager</span>
         </div>
         <div className="flex gap-4 text-sm font-medium">
           <Link to="/" className="text-slate-400 hover:text-white">Dash</Link>
           <Link to="/search" className="text-slate-400 hover:text-white flex items-center gap-1">
              Search
           </Link>
           <Link to="/upload" className="text-indigo-400 hover:text-indigo-300">Upload</Link>
         </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-72 p-4 md:p-8 pt-20 md:pt-8 overflow-x-hidden flex flex-col">
        <div className="max-w-7xl mx-auto flex-grow w-full">
          {children}
        </div>
        {/* Footer */}
      </main>
    </div>
  );
};

const App = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);

  const refreshData = async () => {
    const data = await getCandidates();
    setCandidates(data);
  };

  useEffect(() => {
    const init = async () => {
        await refreshData();
    }
    init();
  }, []);

  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={
            <div className="animate-in fade-in duration-500 slide-in-from-bottom-4">
               <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Dashboard Overview</h1>
                <p className="text-gray-500 mt-2 text-lg">Here is what's happening with your recruitment pipeline.</p>
              </header>
              <Dashboard candidates={candidates} />
            </div>
          } />
          <Route path="/search" element={
             <div className="animate-in fade-in duration-500 slide-in-from-bottom-4">
               <header className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
                <div>
                  <div className="flex items-center gap-4 mb-2">
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Candidate Search</h1>
                    <div className="px-5 py-2 bg-indigo-600 text-white rounded-full shadow-lg shadow-indigo-200 flex items-center transform hover:scale-105 transition-all duration-300 border border-indigo-500">
                        <span className="text-base font-bold">Total CVs - {candidates.length}</span>
                    </div>
                  </div>
                  <p className="text-gray-500 text-lg">Find the perfect match using role, location, or AI search.</p>
                </div>
              </header>
              <Search candidates={candidates} refreshData={refreshData} />
            </div>
          } />
          <Route path="/upload" element={
            <div className="animate-in fade-in duration-500 slide-in-from-bottom-4">
               <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Upload Resumes</h1>
                <p className="text-gray-500 mt-2 text-lg">Upload PDFs or Images. AI will extract details automatically.</p>
              </header>
              <div className="max-w-4xl mx-auto">
                <Upload onUploadComplete={refreshData} />
                
                <div className="mt-8 bg-white border border-indigo-100 rounded-2xl p-8 shadow-sm">
                    <h3 className="text-indigo-900 font-bold text-lg mb-4 flex items-center">
                        <div className="bg-indigo-100 p-2 rounded-lg mr-3">
                           <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        How AI Processing Works
                    </h3>
                    <p className="text-gray-600 mb-4">
                        The system utilizes the <strong>Gemini 2.5 Flash</strong> model to perform semantic analysis on your documents. Unlike traditional keyword matching, it understands context:
                    </p>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
                           <h4 className="font-semibold text-gray-800 mb-1">Smart Extraction</h4>
                           <p className="text-sm text-gray-500">Identifies years of experience even if not explicitly stated, by analyzing work history dates.</p>
                        </div>
                        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
                           <h4 className="font-semibold text-gray-800 mb-1">Role Standardization</h4>
                           <p className="text-sm text-gray-500">Normalizes titles like "Snr Frontend Eng" to "Developer" for easier filtering.</p>
                        </div>
                    </div>
                </div>
              </div>
            </div>
          } />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
