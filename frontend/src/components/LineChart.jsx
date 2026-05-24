import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function LineChart({ data, currencyCode }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-72 flex flex-col items-center justify-center text-slate-400 border border-dashed border-slate-700 rounded-2xl bg-slate-800/20">
        <span className="text-4xl mb-2">📊</span>
        <span className="text-sm font-medium">Select a currency to visualize historical trends</span>
      </div>
    );
  }

  // Format date to local standard
  const chartData = data.map(item => ({
    ...item,
    formattedDate: new Date(item.effective_date).toLocaleDateString(undefined, { 
      month: 'short', 
      day: 'numeric' 
    }),
  }));

  // Find min/max to slightly offset Y axis and make chart look more dynamic
  const rates = data.map(d => d.rate);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const padding = (maxRate - minRate) * 0.1 || 0.01;

  const yDomain = [
    Math.max(0, minRate - padding),
    maxRate + padding
  ];

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
          <defs>
            <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
          <XAxis 
            dataKey="formattedDate" 
            stroke="#64748b" 
            tick={{ fontSize: 11 }} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="#64748b" 
            tick={{ fontSize: 11 }} 
            domain={yDomain}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => value.toFixed(4)}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#1e293b', 
              borderColor: '#334155', 
              borderRadius: '0.75rem', 
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)',
              color: '#f8fafc',
              fontSize: '13px'
            }}
            labelClassName="text-slate-400 font-semibold"
            formatter={(value) => [`${value.toFixed(4)} PLN`, 'Rate']}
          />
          <Area 
            type="monotone" 
            dataKey="rate" 
            stroke="#0ea5e9" 
            strokeWidth={2.5}
            fillOpacity={1} 
            fill="url(#colorRate)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
