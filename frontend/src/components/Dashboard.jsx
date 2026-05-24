import React, { useState, useEffect } from 'react';
import LineChart from './LineChart';
import { Search, ArrowUpDown, DollarSign, Calendar, TrendingUp, TrendingDown, Sparkles } from 'lucide-react';

export default function Dashboard() {
  const [rates, setRates] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedCurrency, setSelectedCurrency] = useState('');
  const [search, setSearch] = useState('');
  const [loadingRates, setLoadingRates] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState(null);

  // Sorting state
  const [sortField, setSortField] = useState('currency_code');
  const [sortAsc, setSortAsc] = useState(true);

  // Date range filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchRates = async () => {
    setLoadingRates(true);
    setError(null);
    try {
      const res = await fetch('/api/rates/latest');
      if (!res.ok) throw new Error('Failed to fetch latest rates');
      const data = await res.json();
      setRates(data);
      if (data.length > 0 && !selectedCurrency) {
        setSelectedCurrency(data[0].currency_code);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingRates(false);
    }
  };

  const fetchHistory = async (code) => {
    if (!code) return;
    setLoadingHistory(true);
    try {
      let url = `/api/rates/history/${code}`;
      const params = [];
      if (startDate) params.push(`start_date=${startDate}`);
      if (endDate) params.push(`end_date=${endDate}`);
      if (params.length > 0) url += `?${params.join('&')}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch currency history');
      const data = await res.json();
      setHistory(data);
    } catch (err) {
      console.error(err.message);
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  useEffect(() => {
    fetchHistory(selectedCurrency);
  }, [selectedCurrency, startDate, endDate]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortedRates = [...rates]
    .filter(r => 
      r.currency_code.toLowerCase().includes(search.toLowerCase()) ||
      r.currency_name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }
      
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

  // Calculate metrics
  const totalCurrencies = rates.length;
  const lastUpdate = rates.length > 0 ? new Date(rates[0].processed_at).toLocaleString() : 'N/A';
  
  const sortedByValue = [...rates].sort((a, b) => b.rate - a.rate);
  const strongest = sortedByValue[0] || null;
  const weakest = sortedByValue[sortedByValue.length - 1] || null;

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Currencies Card */}
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-5 hover:border-sky-500/30 transition-all duration-300 shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Currencies</p>
              <h3 className="text-3xl font-bold mt-1 text-sky-400">{loadingRates ? '...' : totalCurrencies}</h3>
            </div>
            <span className="p-2.5 bg-sky-500/10 rounded-xl text-sky-400">
              <DollarSign size={20} />
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-3">Active exchange pairs tracked</p>
        </div>

        {/* Strongest Currency Card */}
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-5 hover:border-emerald-500/30 transition-all duration-300 shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Strongest Rate</p>
              <h3 className="text-3xl font-bold mt-1 text-emerald-400">
                {strongest ? `${strongest.rate.toFixed(2)}` : '...'}
              </h3>
            </div>
            <span className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
              <TrendingUp size={20} />
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-3 truncate">
            {strongest ? `${strongest.currency_code} (${strongest.currency_name})` : 'N/A'}
          </p>
        </div>

        {/* Weakest Currency Card */}
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-5 hover:border-rose-500/30 transition-all duration-300 shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Weakest Rate</p>
              <h3 className="text-3xl font-bold mt-1 text-rose-400">
                {weakest ? `${weakest.rate.toFixed(4)}` : '...'}
              </h3>
            </div>
            <span className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400">
              <TrendingDown size={20} />
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-3 truncate">
            {weakest ? `${weakest.currency_code} (${weakest.currency_name})` : 'N/A'}
          </p>
        </div>

        {/* Last Sync Card */}
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-5 hover:border-indigo-500/30 transition-all duration-300 shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Last ETL Sync</p>
              <h3 className="text-sm font-semibold mt-2.5 text-indigo-400 leading-tight">
                {loadingRates ? 'Loading...' : lastUpdate}
              </h3>
            </div>
            <span className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400">
              <Calendar size={20} />
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-3">National Bank of Poland API</p>
        </div>
      </div>

      {/* Main Split Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Historical Trend Chart */}
        <div className="lg:col-span-7 bg-slate-800/20 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-sky-400" />
                <h2 className="text-lg font-bold text-slate-100">Historical Trend</h2>
              </div>
              <p className="text-slate-400 text-xs mt-1">Select a currency code and date range</p>
            </div>
            
            {/* Currency Selector Dropdown */}
            <select
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value)}
              className="px-3.5 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-semibold focus:outline-none focus:border-sky-500 text-slate-100 cursor-pointer"
            >
              <option value="" disabled>Select Currency</option>
              {rates.map(r => (
                <option key={r.currency_code} value={r.currency_code}>
                  {r.currency_code} - {r.currency_name}
                </option>
              ))}
            </select>
          </div>

          {/* Date range filter controls */}
          <div className="grid grid-cols-2 gap-4 bg-slate-800/40 p-4 rounded-xl border border-slate-700/50">
            <div>
              <label className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* History Chart Visual */}
          <div className="relative">
            {loadingHistory && (
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center rounded-2xl z-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
              </div>
            )}
            <LineChart data={history} currencyCode={selectedCurrency} />
          </div>
        </div>

        {/* Right Side: Searchable Datagrid Table */}
        <div className="lg:col-span-5 bg-slate-800/20 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col h-[520px]">
          <div className="flex flex-col gap-4 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100">Market Rates</h2>
              <p className="text-slate-400 text-xs mt-1">Rates measured against Polish Zloty (1 PLN)</p>
            </div>
            
            {/* Search Box */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                <Search size={16} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code or currency..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-sky-500 placeholder-slate-500"
              />
            </div>
          </div>

          {/* Grid Table Container */}
          <div className="flex-1 overflow-y-auto border border-slate-700/60 rounded-xl bg-slate-800/20">
            {loadingRates ? (
              <div className="h-full flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
              </div>
            ) : error ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-rose-400 text-sm">
                <span>⚠️ Error: {error}</span>
                <button 
                  onClick={fetchRates}
                  className="mt-3 px-4 py-1.5 bg-rose-500/20 border border-rose-500/40 rounded-lg text-rose-200 hover:bg-rose-500/30 text-xs"
                >
                  Retry Fetch
                </button>
              </div>
            ) : sortedRates.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No matching rates found
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead className="text-xs font-bold text-slate-400 bg-slate-800/80 sticky top-0 backdrop-blur-md z-10 border-b border-slate-700">
                  <tr>
                    <th 
                      onClick={() => handleSort('currency_code')} 
                      className="px-4 py-3 cursor-pointer hover:text-sky-400 transition-colors select-none"
                    >
                      <div className="flex items-center gap-1.5">
                        Code <ArrowUpDown size={12} />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('currency_name')} 
                      className="px-4 py-3 cursor-pointer hover:text-sky-400 transition-colors select-none"
                    >
                      <div className="flex items-center gap-1.5">
                        Name <ArrowUpDown size={12} />
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('rate')} 
                      className="px-4 py-3 cursor-pointer hover:text-sky-400 transition-colors text-right select-none"
                    >
                      <div className="flex items-center gap-1.5 justify-end">
                        Rate <ArrowUpDown size={12} />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {sortedRates.map((r) => (
                    <tr 
                      key={r.currency_code}
                      onClick={() => setSelectedCurrency(r.currency_code)}
                      className={`hover:bg-slate-700/30 transition-all cursor-pointer ${
                        selectedCurrency === r.currency_code ? 'bg-sky-500/10 border-l-2 border-l-sky-500' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold text-slate-200">{r.currency_code}</td>
                      <td className="px-4 py-3 text-slate-400 truncate max-w-[120px]">{r.currency_name}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium text-slate-100">{r.rate.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
