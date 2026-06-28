import { useState } from 'react';
import { Database, LayoutDashboard, Code2, Table2 } from 'lucide-react';
import Dashboard from './components/Dashboard';
import DatabaseSchema from './components/DatabaseSchema';
import BackendApi from './components/BackendApi';
import DataEntry from './components/DataEntry';
import { initialMockData, DataItem } from './data/mockData';

export default function App() {
  const [activeTab, setActiveTab] = useState<'schema' | 'dashboard' | 'api' | 'dataentry'>('dataentry');
  const [newDataNotification, setNewDataNotification] = useState(false);

  const [allData, setAllData] = useState<DataItem[]>(() => {
    const data: DataItem[] = [];
    const years = [2024, 2025, 2026];
    
    years.forEach(year => {
      for (let month = 1; month <= 12; month++) {
        initialMockData.forEach(d => {
          // Adjust multiplier based on year to show growth trend
          const yearMultiplier = year === 2024 ? 0.7 : year === 2025 ? 0.85 : 1.0;
          const randomFactor = 0.8 + (Math.random() * 0.4);
          const multiplier = yearMultiplier * randomFactor;
          
          const actual = d.actual ? Math.round(d.actual * multiplier) : 0;
          const plan = d.plan ? Math.round(d.plan * yearMultiplier) : 0;
          
          data.push({ ...d, period: `Tháng ${month}/${year}`, actual, plan });
        });
      }
    });
    
    return data;
  });

  const handleTabChange = (tab: 'schema' | 'dashboard' | 'api' | 'dataentry') => {
    setActiveTab(tab);
    if (tab === 'dashboard') {
      setNewDataNotification(false);
    }
  };

  return (
    <div className="bg-slate-50 text-slate-900 font-sans h-screen w-full flex flex-col overflow-hidden">
      {/* Header Tabs Navigation */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center z-10 shrink-0 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-3 mr-4">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-md shrink-0">
            <Database className="w-5 h-5 text-white" />
          </div>
          <div className="shrink-0">
            <span className="font-black text-slate-800 tracking-tight text-lg leading-tight block">SchoolData System</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">Architecture & Schema Design</span>
          </div>
        </div>
        
        <div className="flex items-center bg-slate-100 p-1.5 rounded-xl border border-slate-200 shrink-0">
          <button 
            onClick={() => handleTabChange('schema')}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center cursor-pointer ${
              activeTab === 'schema' 
                ? 'bg-white shadow-sm text-indigo-700 ring-1 ring-slate-200/50' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          >
            <Database className="w-4 h-4 mr-2" />
            1. Database Schema
          </button>
          <button 
            onClick={() => handleTabChange('api')}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center cursor-pointer ${
              activeTab === 'api' 
                ? 'bg-white shadow-sm text-emerald-700 ring-1 ring-slate-200/50' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          >
            <Code2 className="w-4 h-4 mr-2" />
            2. Backend API (C#)
          </button>
          <button 
            onClick={() => handleTabChange('dataentry')}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center cursor-pointer ${
              activeTab === 'dataentry' 
                ? 'bg-white shadow-sm text-indigo-700 ring-1 ring-slate-200/50' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          >
            <Table2 className="w-4 h-4 mr-2" />
            3. Data Entry & Workflow
          </button>
          <button 
            onClick={() => handleTabChange('dashboard')}
            className={`relative px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center cursor-pointer ${
              activeTab === 'dashboard' 
                ? 'bg-white shadow-sm text-indigo-700 ring-1 ring-slate-200/50' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 mr-2" />
            4. Dashboard Preview
            {newDataNotification && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-slate-100"></span>
            )}
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 flex flex-col bg-slate-50/50">
        <div className="max-w-7xl mx-auto w-full h-full flex flex-col">
          {activeTab === 'schema' && <DatabaseSchema />}
          {activeTab === 'api' && <BackendApi />}
          {activeTab === 'dataentry' && <DataEntry allData={allData} setAllData={setAllData} onDataImported={() => setNewDataNotification(true)} />}
          {activeTab === 'dashboard' && <Dashboard allData={allData} />}
        </div>
      </div>
    </div>
  );
}

