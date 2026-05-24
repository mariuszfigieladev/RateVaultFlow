import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer } from 'recharts';
import { ShieldCheck, ShieldAlert, Play, Clock, CheckCircle, XCircle } from 'lucide-react';

export default function QaMetrics() {
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);

  const fetchLogs = async () => {
    setLoadingLogs(true);
    setError(null);
    try {
      const res = await fetch('/api/qa/metrics');
      if (!res.ok) throw new Error('Failed to fetch data quality metrics');
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch('/api/etl/trigger', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to trigger ETL sync');
      const result = await res.json();
      alert(`ETL Sync Finished!\nLoaded: ${result.records_loaded}\nRejected: ${result.records_rejected}`);
      fetchLogs();
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Format data for Recharts Bar Chart (show last 10 runs in chronological order)
  const chartData = [...logs]
    .slice(0, 10)
    .reverse()
    .map((log, index) => ({
      name: `Run #${log.id}`,
      Loaded: log.records_loaded,
      Rejected: log.records_rejected,
      time: new Date(log.started_at).toLocaleTimeString()
    }));

  const lastLog = logs[0] || null;

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      {lastLog && (
        <div className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl transition-all duration-300 ${
          lastLog.status === 'Success' 
            ? 'bg-emerald-950/20 border-emerald-500/30' 
            : 'bg-rose-950/20 border-rose-500/30'
        }`}>
          <div className="flex items-center gap-4">
            <span className={`p-3 rounded-2xl ${
              lastLog.status === 'Success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
            }`}>
              {lastLog.status === 'Success' ? <ShieldCheck size={32} /> : <ShieldAlert size={32} />}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-100">ETL Pipeline Status</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  lastLog.status === 'Success' 
                    ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                }`}>
                  Last Execution: {lastLog.status}
                </span>
              </div>
              <p className="text-slate-400 text-xs mt-1.5 font-medium">
                Last executed on {new Date(lastLog.started_at).toLocaleString()} (Duration: {lastLog.execution_time_ms.toFixed(0)}ms)
              </p>
            </div>
          </div>
          
          <button
            onClick={handleSync}
            disabled={syncing}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all duration-200 ${
              syncing 
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed border border-slate-600'
                : 'bg-sky-500 hover:bg-sky-600 text-white hover:scale-[1.02] border border-sky-400/20'
            }`}
          >
            {syncing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-400"></div>
                Running Sync...
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" />
                Trigger ETL Sync
              </>
            )}
          </button>
        </div>
      )}

      {/* Grid: Charts & Stats summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* QA Comparison Chart */}
        <div className="lg:col-span-8 bg-slate-800/20 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-100">ETL Load vs Rejected QA Metric</h2>
            <p className="text-slate-400 text-xs mt-1">Comparing total accepted records against discarded negative, zero, or null records</p>
          </div>
          
          <div className="w-full h-80">
            {loadingLogs ? (
              <div className="h-full flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No logs data to render chart
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e293b', 
                      borderColor: '#334155', 
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                      fontSize: '12px'
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '13px' }} />
                  <Bar dataKey="Loaded" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="Rejected" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Sync Status Aggregations */}
        <div className="lg:col-span-4 bg-slate-800/20 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Quality Summary</h2>
            <p className="text-slate-400 text-xs mt-1">Aggregated statistics across all historical pipeline executions</p>
          </div>

          <div className="grid grid-cols-2 gap-4 my-6">
            <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-700/40">
              <span className="text-xs text-slate-400 font-semibold block uppercase">Total Runs</span>
              <span className="text-2xl font-bold text-slate-100 mt-1 block">
                {loadingLogs ? '...' : logs.length}
              </span>
            </div>
            <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-700/40">
              <span className="text-xs text-slate-400 font-semibold block uppercase">Success Rate</span>
              <span className="text-2xl font-bold text-emerald-400 mt-1 block">
                {loadingLogs ? '...' : `${(
                  (logs.filter(l => l.status === 'Success').length / (logs.length || 1)) * 100
                ).toFixed(0)}%`}
              </span>
            </div>
            <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-700/40">
              <span className="text-xs text-slate-400 font-semibold block uppercase">Total Loaded</span>
              <span className="text-2xl font-bold text-emerald-400 mt-1 block">
                {loadingLogs ? '...' : logs.reduce((acc, curr) => acc + curr.records_loaded, 0)}
              </span>
            </div>
            <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-700/40">
              <span className="text-xs text-slate-400 font-semibold block uppercase">Total Rejected</span>
              <span className="text-2xl font-bold text-rose-400 mt-1 block">
                {loadingLogs ? '...' : logs.reduce((acc, curr) => acc + curr.records_rejected, 0)}
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 leading-normal flex items-center gap-1.5">
            <Clock size={12} />
            Data Quality is checked via Pandas filtering during the ETL transform phase.
          </div>
        </div>
      </div>

      {/* Historical Logs Data Grid */}
      <div className="bg-slate-800/20 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-100">Audit Logs (etl_logs)</h2>
          <p className="text-slate-400 text-xs mt-1">Detailed history of past and present ETL pipelines runs</p>
        </div>

        <div className="overflow-x-auto border border-slate-700/60 rounded-xl bg-slate-800/20 max-h-80 overflow-y-auto">
          {loadingLogs ? (
            <div className="py-12 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No executions logged in etl_logs database
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead className="text-xs font-bold text-slate-400 bg-slate-800/80 sticky top-0 backdrop-blur-md border-b border-slate-700">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Fetched</th>
                  <th className="px-4 py-3">Loaded</th>
                  <th className="px-4 py-3">Rejected</th>
                  <th className="px-4 py-3">Execution Time</th>
                  <th className="px-4 py-3">Started At</th>
                  <th className="px-4 py-3">Details / Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-700/25 transition-all">
                    <td className="px-4 py-3 font-semibold font-mono">{log.id}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        log.status === 'Success' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {log.status === 'Success' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">{log.records_fetched}</td>
                    <td className="px-4 py-3 font-mono text-emerald-400">{log.records_loaded}</td>
                    <td className="px-4 py-3 font-mono text-rose-400">{log.records_rejected}</td>
                    <td className="px-4 py-3 font-mono">{log.execution_time_ms.toFixed(0)}ms</td>
                    <td className="px-4 py-3 text-xs">{new Date(log.started_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs font-mono text-rose-300 max-w-[200px] truncate">
                      {log.error_message || <span className="text-slate-500">-</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
