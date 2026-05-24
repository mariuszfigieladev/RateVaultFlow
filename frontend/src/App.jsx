import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import QaMetrics from './components/QaMetrics';
import { BarChart3, Database, RefreshCw, Layers } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      {/* Navigation Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            {/* Logo Group */}
            <div className="flex items-center gap-3">
              <span className="p-2 bg-gradient-to-tr from-sky-500 to-indigo-500 rounded-xl text-white shadow-md shadow-sky-500/10">
                <Layers size={22} className="animate-pulse" />
              </span>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent leading-none">
                  RateFlow
                </h1>
                <p className="text-[10px] text-sky-400 font-bold uppercase tracking-widest mt-0.5">ETL & Data Quality</p>
              </div>
            </div>

            {/* Tab Selection */}
            <nav className="flex space-x-2 bg-slate-800/40 p-1.5 rounded-xl border border-slate-700/50">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all duration-200 ${
                  activeTab === 'dashboard'
                    ? 'bg-sky-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <BarChart3 size={14} />
                Market Overview
              </button>
              <button
                onClick={() => setActiveTab('qa')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all duration-200 ${
                  activeTab === 'qa'
                    ? 'bg-sky-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Database size={14} />
                Data Quality (QA)
              </button>
            </nav>

            {/* Status indicator */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
              <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-ping"></span>
              Live Pipeline connected
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' ? <Dashboard /> : <QaMetrics />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>
            RateFlow Stack: FastAPI (Python 3.12) • Pandas • SQLAlchemy • Postgres • React (Vite & Tailwind CSS)
          </p>
          <p className="mt-1.5 text-slate-600">
            Ingesting exchange rates from the National Bank of Poland Public API (nbp.pl)
          </p>
        </div>
      </footer>
    </div>
  );
}
