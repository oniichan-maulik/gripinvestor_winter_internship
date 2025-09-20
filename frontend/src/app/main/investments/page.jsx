'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Eye, 
  DollarSign,
  PieChart,
  BarChart3,
  Calendar,
  Filter,
  Download
} from 'lucide-react';
import { investmentsAPI } from '../../../services/api';
import { useAuth } from '../../../hooks/useAuth';
import { 
  PieChart as RechartsPieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  BarChart,
  Bar
} from 'recharts';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState([]);
  const [portfolioSummary, setPortfolioSummary] = useState(null);
  const [portfolioInsights, setPortfolioInsights] = useState(null);
  const [portfolioSnapshots, setPortfolioSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState({
    status: 'active',
    sortBy: 'investment_date',
    sortOrder: 'DESC'
  });

  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    loadInvestmentData();
  }, [filters]);

  const loadInvestmentData = async () => {
    try {
      setLoading(true);
      
      const [investmentsResponse, summaryResponse, insightsResponse, snapshotsResponse] = await Promise.all([
        investmentsAPI.getInvestments(filters),
        investmentsAPI.getPortfolioSummary(),
        investmentsAPI.getPortfolioInsights(),
        investmentsAPI.getPortfolioSnapshots(30)
      ]);

      if (investmentsResponse.success) {
        setInvestments(investmentsResponse.data.investments);
      }
      if (summaryResponse.success) {
        setPortfolioSummary(summaryResponse.data.summary);
      }
      if (insightsResponse.success) {
        setPortfolioInsights(insightsResponse.data.insights);
      }
      if (snapshotsResponse.success) {
        setPortfolioSnapshots(snapshotsResponse.data);
      }

    } catch (error) {
      console.error('Error loading investment data:', error);
      toast.error('Failed to load investment data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  const getReturnColor = (value) => {
    return value >= 0 ? 'text-success-600' : 'text-error-600';
  };

  const getReturnIcon = (value) => {
    return value >= 0 ? TrendingUp : TrendingDown;
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'active': return 'badge-success';
      case 'sold': return 'badge-default';
      case 'pending': return 'badge-warning';
      default: return 'badge-default';
    }
  };

  const getRiskBadgeColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return 'badge-success';
      case 'medium': return 'badge-warning';
      case 'high': return 'badge-error';
      default: return 'badge-default';
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'stocks': '#3b82f6',
      'bonds': '#10b981',
      'mutual_funds': '#f59e0b',
      'etfs': '#8b5cf6',
      'real_estate': '#ef4444',
      'commodities': '#06b6d4'
    };
    return colors[category] || '#6b7280';
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: PieChart },
    { id: 'investments', name: 'My Investments', icon: BarChart3 },
    { id: 'performance', name: 'Performance', icon: TrendingUp },
    { id: 'insights', name: 'AI Insights', icon: Eye }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card">
                <div className="card-content">
                  <div className="h-4 bg-secondary-200 rounded w-1/2 mb-2"></div>
                  <div className="h-8 bg-secondary-200 rounded w-3/4"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">My Investments</h1>
          <p className="text-secondary-600">
            Manage and track your investment portfolio
          </p>
        </div>
        <Link href="/main/products" className="btn-primary btn-md">
          <Plus className="h-4 w-4 mr-2" />
          New Investment
        </Link>
      </div>

      {/* Portfolio Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="card-content">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-600">Total Invested</p>
                <p className="text-2xl font-bold text-secondary-900">
                  {formatCurrency(portfolioSummary?.total_invested || 0)}
                </p>
              </div>
              <div className="h-12 w-12 bg-primary-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-primary-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-600">Current Value</p>
                <p className="text-2xl font-bold text-secondary-900">
                  {formatCurrency(portfolioSummary?.current_value || 0)}
                </p>
              </div>
              <div className="h-12 w-12 bg-success-100 rounded-lg flex items-center justify-center">
                <PieChart className="h-6 w-6 text-success-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-600">Total Return</p>
                <p className={`text-2xl font-bold ${getReturnColor(portfolioSummary?.total_gain_loss || 0)}`}>
                  {formatCurrency(portfolioSummary?.total_gain_loss || 0)}
                </p>
                <p className={`text-sm ${getReturnColor(portfolioSummary?.overall_return_percentage || 0)}`}>
                  {formatPercentage(portfolioSummary?.overall_return_percentage || 0)}
                </p>
              </div>
              <div className="h-12 w-12 bg-warning-100 rounded-lg flex items-center justify-center">
                {(() => {
                  const Icon = getReturnIcon(portfolioSummary?.total_gain_loss || 0);
                  return <Icon className="h-6 w-6 text-warning-600" />;
                })()}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-600">Active Investments</p>
                <p className="text-2xl font-bold text-secondary-900">
                  {portfolioSummary?.total_investments || 0}
                </p>
              </div>
              <div className="h-12 w-12 bg-secondary-100 rounded-lg flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-secondary-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-secondary-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-secondary-500 hover:text-secondary-700 hover:border-secondary-300'
                }`}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Portfolio Allocation */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Portfolio Allocation</h3>
              <p className="card-description">By category</p>
            </div>
            <div className="card-content">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={portfolioSummary?.breakdown?.byCategory?.map(item => ({
                        name: item.category,
                        value: item.total_invested,
                        color: getCategoryColor(item.category)
                      })) || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {(portfolioSummary?.breakdown?.byCategory || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getCategoryColor(entry.category)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [formatCurrency(value), 'Amount']} />
                    <Legend />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Risk Distribution */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Risk Distribution</h3>
              <p className="card-description">By risk level</p>
            </div>
            <div className="card-content">
              <div className="space-y-4">
                {portfolioSummary?.breakdown?.byRiskLevel?.map((item) => (
                  <div key={item.risk_level} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className={`badge ${getRiskBadgeColor(item.risk_level)}`}>
                        {item.risk_level}
                      </span>
                      <span className="text-sm text-secondary-600">
                        {item.investment_count} investments
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(item.total_invested)}</p>
                      <p className="text-sm text-secondary-600">
                        {((item.total_invested / portfolioSummary.total_invested) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'investments' && (
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="card-title">My Investments</h3>
                <p className="card-description">All your investment holdings</p>
              </div>
              <div className="flex items-center space-x-2">
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="input w-32"
                >
                  <option value="active">Active</option>
                  <option value="sold">Sold</option>
                  <option value="pending">Pending</option>
                  <option value="">All</option>
                </select>
                <button className="btn-outline btn-sm">
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </button>
              </div>
            </div>
          </div>
          <div className="card-content">
            {investments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Risk</th>
                      <th>Amount</th>
                      <th>Current Value</th>
                      <th>Gain/Loss</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {investments.map((investment) => (
                      <tr key={investment.id}>
                        <td>
                          <div>
                            <p className="font-medium text-secondary-900">
                              {investment.product_name}
                            </p>
                            <p className="text-sm text-secondary-600">
                              {investment.units.toFixed(4)} units
                            </p>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-default capitalize">
                            {investment.product_category?.replace('_', ' ')}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${getRiskBadgeColor(investment.product_risk_level)}`}>
                            {investment.product_risk_level}
                          </span>
                        </td>
                        <td className="font-medium">
                          {formatCurrency(investment.amount)}
                        </td>
                        <td className="font-medium">
                          {formatCurrency(investment.current_value)}
                        </td>
                        <td>
                          <div className={`flex items-center ${getReturnColor(investment.gain_loss_percentage || 0)}`}>
                            {(() => {
                              const Icon = getReturnIcon(investment.gain_loss || 0);
                              return <Icon className="h-4 w-4 mr-1" />;
                            })()}
                            <div>
                              <p className="font-medium">
                                {formatCurrency(investment.gain_loss || 0)}
                              </p>
                              <p className="text-sm">
                                {formatPercentage(investment.gain_loss_percentage || 0)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeColor(investment.status)}`}>
                            {investment.status}
                          </span>
                        </td>
                        <td className="text-sm text-secondary-600">
                          {new Date(investment.investment_date).toLocaleDateString()}
                        </td>
                        <td>
                          <div className="flex space-x-2">
                            <Link
                              href={`/main/investments/${investment.id}`}
                              className="btn-outline btn-sm"
                            >
                              <Eye className="h-3 w-3" />
                            </Link>
                            {investment.status === 'active' && (
                              <button
                                onClick={() => {
                                  // Handle sell investment
                                  toast.info('Sell functionality coming soon');
                                }}
                                className="btn-outline btn-sm text-error-600 hover:bg-error-50"
                              >
                                Sell
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📈</div>
                <h3 className="text-lg font-medium text-secondary-900 mb-2">
                  No investments found
                </h3>
                <p className="text-secondary-600 mb-4">
                  Start building your portfolio by making your first investment
                </p>
                <Link href="/main/products" className="btn-primary btn-md">
                  <Plus className="h-4 w-4 mr-2" />
                  Browse Products
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Portfolio Performance</h3>
            <p className="card-description">Last 30 days</p>
          </div>
          <div className="card-content">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={portfolioSnapshots}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="snapshot_date" 
                    tickFormatter={(value) => new Date(value).toLocaleDateString()}
                  />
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
            </div>
          </div>
        </div>
      )}

      {activeTab === 'insights' && portfolioInsights && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">AI Portfolio Insights</h3>
            <p className="card-description">Powered by artificial intelligence</p>
          </div>
          <div className="card-content">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h4 className="font-semibold text-secondary-900">Performance Analysis</h4>
                <div className="p-4 bg-secondary-50 rounded-lg">
                  <p className="text-sm text-secondary-700">
                    {portfolioInsights.performance?.status === 'positive' ? (
                      <span className="flex items-center text-success-600">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Your portfolio is performing well with a {portfolioInsights.performance?.returnPercentage}% return.
                      </span>
                    ) : (
                      <span className="flex items-center text-error-600">
                        <TrendingDown className="h-4 w-4 mr-2" />
                        Your portfolio shows a {portfolioInsights.performance?.returnPercentage}% return.
                      </span>
                    )}
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold text-secondary-900">Risk Assessment</h4>
                <div className="p-4 bg-secondary-50 rounded-lg">
                  <p className="text-sm text-secondary-700">
                    {portfolioInsights.riskAnalysis || 'Risk assessment based on your current holdings and diversification.'}
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold text-secondary-900">Diversification</h4>
                <div className="p-4 bg-secondary-50 rounded-lg">
                  <p className="text-sm text-secondary-700">
                    {portfolioInsights.diversification || 'Consider diversifying across different asset classes for better risk management.'}
                  </p>
                </div>
              </div>
              
              <div className="space-y-3 md:col-span-2 lg:col-span-3">
                <h4 className="font-semibold text-secondary-900">Recommendations</h4>
                <div className="p-4 bg-primary-50 rounded-lg">
                  <ul className="space-y-2">
                    {portfolioInsights.recommendations?.map((recommendation, index) => (
                      <li key={index} className="flex items-start text-sm text-secondary-700">
                        <span className="flex-shrink-0 w-2 h-2 bg-primary-600 rounded-full mt-2 mr-3"></span>
                        {recommendation}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              
              <div className="space-y-3 md:col-span-2 lg:col-span-3">
                <h4 className="font-semibold text-secondary-900">Market Outlook</h4>
                <div className="p-4 bg-warning-50 rounded-lg">
                  <p className="text-sm text-secondary-700">
                    {portfolioInsights.marketOutlook || 'Market conditions may affect your portfolio performance. Stay informed about market trends.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
