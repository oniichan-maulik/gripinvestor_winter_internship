'use client';

import {
  PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';

// Load these with next/dynamic: recharts is the largest dependency in the app

const formatCurrency = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount);

const categoryColors = {
  stocks: '#3b82f6',
  bonds: '#10b981',
  mutual_funds: '#f59e0b',
  etfs: '#8b5cf6',
  real_estate: '#ef4444',
  commodities: '#06b6d4',
};

export function AllocationChart({ byCategory = [] }) {
  const data = byCategory.map((item) => ({ name: item.category, value: item.total_invested }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
          {data.map(({ name }) => (
            <Cell key={name} fill={categoryColors[name] || '#6b7280'} />
          ))}
        </Pie>
        <Tooltip formatter={(value) => [formatCurrency(value), 'Amount']} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function PerformanceChart({ snapshots }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={snapshots}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="snapshot_date" tickFormatter={(value) => new Date(value).toLocaleDateString()} />
        <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
        <Tooltip
          formatter={(value) => [formatCurrency(value), 'Portfolio Value']}
          labelFormatter={(value) => new Date(value).toLocaleDateString()}
        />
        <Line
          type="monotone"
          dataKey="current_value"
          stroke="#3b82f6"
          strokeWidth={2}
          dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
