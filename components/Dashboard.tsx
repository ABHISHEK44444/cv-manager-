
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { Candidate } from '../types';

interface DashboardProps {
  candidates: Candidate[];
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const Dashboard: React.FC<DashboardProps> = ({ candidates }) => {
  const navigate = useNavigate();
  const totalCandidates = candidates.length;
  const shortlisted = candidates.filter(c => c.isShortlisted).length;
  const experiencedCandidates = candidates.filter(c => c.totalExperienceYears > 2).length;
  const seniorCandidates = candidates.filter(c => c.totalExperienceYears > 5).length;
  
  // Helper for consistent date formatting
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // --- Data Processing ---

  // 1. Role Distribution
  const roleData = candidates.reduce((acc: any[], curr) => {
    const found = acc.find(i => i.name === curr.role);
    if (found) found.value++;
    else acc.push({ name: curr.role, value: 1 });
    return acc;
  }, []).sort((a, b) => b.value - a.value).slice(0, 5);

  // 2. Experience Distribution
  const expData = [
    { name: '0-2 Yrs', value: candidates.filter(c => c.totalExperienceYears <= 2).length },
    { name: '3-5 Yrs', value: candidates.filter(c => c.totalExperienceYears > 2 && c.totalExperienceYears <= 5).length },
    { name: '6-10 Yrs', value: candidates.filter(c => c.totalExperienceYears > 5 && c.totalExperienceYears <= 10).length },
    { name: '10+ Yrs', value: candidates.filter(c => c.totalExperienceYears > 10).length },
  ];

  // 3. Funnel Steps (Custom Visualization)
  const funnelSteps = [
      { 
          label: 'Candidates Sourced', 
          count: totalCandidates, 
          pct: 100, 
          color: 'bg-indigo-500', 
          bg: 'bg-indigo-50' 
      },
      { 
          label: 'Qualified (>2 Yrs Exp)', 
          count: experiencedCandidates, 
          pct: totalCandidates ? Math.round((experiencedCandidates / totalCandidates) * 100) : 0, 
          color: 'bg-violet-500', 
          bg: 'bg-violet-50' 
      },
      { 
          label: 'Senior Talent (>5 Yrs Exp)', 
          count: seniorCandidates, 
          pct: totalCandidates ? Math.round((seniorCandidates / totalCandidates) * 100) : 0, 
          color: 'bg-pink-500', 
          bg: 'bg-pink-50' 
      },
      { 
          label: 'Shortlisted', 
          count: shortlisted, 
          pct: totalCandidates ? Math.round((shortlisted / totalCandidates) * 100) : 0, 
          color: 'bg-emerald-500', 
          bg: 'bg-emerald-50' 
      },
  ];

  // 4. Recent Activity (Last 5 candidates)
  const recentActivity = [...candidates]
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
      .slice(0, 5);

  // 5. Location Insights
  const currentLocMap = new Map<string, number>();
  candidates.forEach(c => {
      if(c.currentLocation) currentLocMap.set(c.currentLocation, (currentLocMap.get(c.currentLocation)||0)+1);
  });
  
  const topCurrentLocs = Array.from(currentLocMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);

  // 6. Top Certifications
  const certMap = new Map<string, number>();
  candidates.forEach(c => c.certifications.forEach(cert => {
      const norm = cert.trim();
      certMap.set(norm, (certMap.get(norm) || 0) + 1);
  }));
  const topCerts = Array.from(certMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);


  const StatCard = ({ title, value, subtext, icon, colorClass, borderColorClass, onClick }: any) => (
    <div 
        onClick={onClick}
        className={`bg-white p-6 rounded-2xl shadow-sm border border-gray-200 relative overflow-hidden group hover:shadow-md transition-all duration-200 ${onClick ? 'cursor-pointer hover:scale-[1.02] hover:border-indigo-200' : ''}`}
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${borderColorClass}`}></div>
      <div className="flex justify-between items-start">
        <div>
           <h3 className="text-gray-500 text-sm font-semibold uppercase tracking-wider">{title}</h3>
           <p className="text-4xl font-bold text-gray-900 mt-3">{value}</p>
           {subtext && <p className="text-sm text-gray-400 mt-1">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-xl ${colorClass} bg-opacity-10`}>
            {icon}
        </div>
      </div>
      {onClick && (
          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </div>
      )}
    </div>
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
            title="Total Candidates" 
            value={totalCandidates} 
            icon={<svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
            colorClass="bg-indigo-500"
            borderColorClass="bg-indigo-500"
            onClick={() => navigate('/search')}
        />
        <StatCard 
            title="Shortlisted" 
            value={shortlisted} 
            icon={<svg className="w-6 h-6 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>}
            colorClass="bg-amber-500"
            borderColorClass="bg-amber-400"
            onClick={() => navigate('/search', { state: { filterShortlisted: true } })}
        />
        <StatCard 
            title="Avg. Experience" 
            value={totalCandidates > 0 ? (candidates.reduce((acc, c) => acc + c.totalExperienceYears, 0) / totalCandidates).toFixed(1) : 0} 
            subtext="Years per candidate"
            icon={<svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
            colorClass="bg-emerald-500"
            borderColorClass="bg-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recruitment Pipeline Funnel (Improved) */}
        <div className="lg:col-span-8 bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-8">
                <h3 className="text-gray-800 font-bold text-lg flex items-center">
                    <svg className="w-5 h-5 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                    Recruitment Pipeline
                </h3>
            </div>
            
            <div className="space-y-6">
                {funnelSteps.map((step, idx) => (
                    <div key={idx} className="relative">
                        <div className="flex justify-between items-end mb-2">
                            <span className="text-sm font-semibold text-gray-700 flex items-center">
                                {step.label}
                            </span>
                            <div className="text-right">
                                <span className="text-lg font-bold text-gray-900 block leading-none">{step.count}</span>
                            </div>
                        </div>
                        <div className={`w-full ${step.bg} rounded-full h-3.5 overflow-hidden`}>
                            <div 
                                className={`h-full rounded-full transition-all duration-1000 ease-out ${step.color} relative`}
                                style={{ width: `${step.pct}%` }}
                            >
                            </div>
                        </div>
                        <div className="text-right mt-1">
                             <span className="text-xs font-medium text-gray-400">{step.pct}% of total</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-4 bg-white p-8 rounded-2xl shadow-sm border border-gray-200 flex flex-col">
            <h3 className="text-gray-800 font-bold text-lg mb-6 flex items-center">
                <svg className="w-5 h-5 mr-2 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Recent Activity
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                {recentActivity.length > 0 ? recentActivity.map((c) => (
                    <div key={c.id} className="flex items-start pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 text-xs font-bold mr-3 flex-shrink-0">
                            {c.name.charAt(0)}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-900">New candidate added</p>
                            <p className="text-xs text-gray-500 mt-0.5"><span className="font-semibold text-gray-700">{c.name}</span> • {c.role}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{formatDate(c.dateAdded)}</p>
                        </div>
                    </div>
                )) : (
                    <p className="text-sm text-gray-400 italic">No activity yet.</p>
                )}
            </div>
        </div>

        {/* Charts: Roles and Experience */}
        <div className="lg:col-span-6 bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
          <h3 className="text-gray-800 font-bold text-lg mb-6">Candidates by Role</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                >
                    {roleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                />
                </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-4">
              {roleData.map((entry, index) => (
                  <div key={index} className="flex items-center">
                      <div className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                      <span className="text-xs text-gray-500">{entry.name}</span>
                  </div>
              ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
          <h3 className="text-gray-800 font-bold text-lg mb-6">Experience Level</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expData}>
                <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} tick={{fill: '#9ca3af'}} dy={10} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{fill: '#9ca3af'}} />
                <Tooltip 
                    cursor={{ fill: '#f1f5f9', radius: 4 }}
                    contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Location Insights (Expanded to col-8) */}
        <div className="lg:col-span-8 bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="text-gray-800 font-bold text-lg mb-6 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                Location Insights
            </h3>
            <div>
                <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Top Candidate Locations</h4>
                <div className="space-y-3">
                    {topCurrentLocs.map((loc, i) => (
                        <div key={i} className="flex items-center">
                            <span className="w-32 text-sm text-gray-700 truncate" title={loc[0]}>{loc[0]}</span>
                            <div className="flex-1 h-2 bg-gray-100 rounded-full mx-3 overflow-hidden">
                                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(loc[1] / totalCandidates) * 100}%` }}></div>
                            </div>
                            <span className="text-xs font-bold text-gray-500 w-8 text-right">{loc[1]}</span>
                        </div>
                    ))}
                        {topCurrentLocs.length === 0 && <p className="text-sm text-gray-400">No data available.</p>}
                </div>
            </div>
        </div>

        {/* Top Certifications (Moved to fit next to Locations in col-4) */}
        <div className="lg:col-span-4 bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
             <h3 className="text-gray-800 font-bold text-lg mb-6 flex items-center">
                <svg className="w-5 h-5 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                Top Certifications
            </h3>
            <ul className="space-y-3">
                {topCerts.map((cert, i) => (
                    <li key={i} className="flex justify-between items-center text-sm">
                        <div className="flex items-center truncate mr-2">
                             <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-2 flex-shrink-0 ${i === 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                                 {i + 1}
                             </div>
                             <span className="text-gray-700 truncate" title={cert[0]}>{cert[0]}</span>
                        </div>
                        <span className="font-bold text-gray-900 bg-gray-50 px-2 py-0.5 rounded">{cert[1]}</span>
                    </li>
                ))}
                {topCerts.length === 0 && <p className="text-sm text-gray-400">No certifications found.</p>}
            </ul>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
