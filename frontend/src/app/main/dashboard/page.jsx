'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PieChart, 
  Plus,
  Eye,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { investmentsAPI, productsAPI } from '../../../services/api';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const [portfolioSummary, setPortfolioSummary] = useState(null);
  const [portfolioInsights, setPortfolioInsights] = useState(null);
  const [recentInvestments, setRecentInvestments] = useState([]);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [portfolioSnapshots, setPortfolioSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, isAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load portfolio summary
      const summaryResponse = await investmentsAPI.getPortfolioSummary();
      if (summaryResponse.success) {
        setPortfolioSummary(summaryResponse.data.summary);
      }

      // Load portfolio insights
      const insightsResponse = await investmentsAPI.getPortfolioInsights();
      if (insightsResponse.success) {
        setPortfolioInsights(insightsResponse.data.insights);
      }

      // Load recent investments
      const investmentsResponse = await investmentsAPI.getInvestments({ limit: 5 });
      if (investmentsResponse.success) {
        setRecentInvestments(investmentsResponse.data.investments);
      }

      // Load recommended products
      const recommendationsResponse = await productsAPI.getRecommendations(3);
      if (recommendationsResponse.success) {
        setRecommendedProducts(recommendationsResponse.data.recommendations);
      }

      // Load portfolio snapshots for chart
      const snapshotsResponse = await investmentsAPI.getPortfolioSnapshots(30);
      if (snapshotsResponse.success) {
        setPortfolioSnapshots(snapshotsResponse.data);
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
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

  // Prepare data for pie chart
  const pieChartData = portfolioSummary?.breakdown?.byCategory?.map(item => ({
    name: item.category,
    value: item.total_invested,
    color: getCategoryColor(item.category)
  })) || [];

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">
            Welcome back, {user.firstName}!
          </h1>
          <p className="text-secondary-600">
            Here's an overview of your investment portfolio
          </p>
        </div>
        <div className="flex space-x-3">
          <Link href="/main/investments" className="btn-outline btn-md">
            <Eye className="h-4 w-4 mr-2" />
            View Portfolio
          </Link>
          <Link href="/main/products" className="btn-primary btn-md">
            <Plus className="h-4 w-4 mr-2" />
            New Investment
          </Link>
        </div>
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
                <TrendingUp className="h-6 w-6 text-secondary-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Portfolio Performance Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Portfolio Performance</h3>
            <p className="card-description">Last 30 days</p>
          </div>
          <div className="card-content">
            <div className="h-64">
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
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [formatCurrency(value), 'Amount']} />
                  <Legend />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* AI Insights */}
      {portfolioInsights && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">AI Portfolio Insights</h3>
            <p className="card-description">Powered by artificial intelligence</p>
          </div>
          <div className="card-content">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h4 className="font-medium text-secondary-900">Performance</h4>
                <p className="text-sm text-secondary-600">
                  {portfolioInsights.performance?.status === 'positive' ? (
                    <span className="flex items-center text-success-600">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      {portfolioInsights.performance?.returnPercentage}% return
                    </span>
                  ) : (
                    <span className="flex items-center text-error-600">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {portfolioInsights.performance?.returnPercentage}% return
                    </span>
                  )}
                </p>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-medium text-secondary-900">Risk Analysis</h4>
                <p className="text-sm text-secondary-600">
                  {portfolioInsights.riskAnalysis || 'Risk assessment based on current holdings'}
                </p>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-medium text-secondary-900">Recommendations</h4>
                <ul className="text-sm text-secondary-600 space-y-1">
                  {portfolioInsights.recommendations?.slice(0, 2).map((rec, index) => (
                    <li key={index} className="flex items-start">
                      <Clock className="h-3 w-3 mr-1 mt-0.5 flex-shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Investments and Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Investments */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Investments</h3>
            <Link href="/main/investments" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
          <div className="card-content">
            <div className="space-y-4">
              {recentInvestments.length > 0 ? (
                recentInvestments.map((investment) => (
                  <div key={investment.id} className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg">
                    <div>
                      <p className="font-medium text-secondary-900">{investment.product_name}</p>
                      <p className="text-sm text-secondary-600">
                        {investment.investment_date ? new Date(investment.investment_date).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-secondary-900">
                        {formatCurrency(investment.amount)}
                      </p>
                      <p className={`text-sm ${getReturnColor(investment.gain_loss_percentage || 0)}`}>
                        {formatPercentage(investment.gain_loss_percentage || 0)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <TrendingUp className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
                  <p className="text-secondary-600">No investments yet</p>
                  <Link href="/main/products" className="btn-primary btn-sm mt-2">
                    Start Investing
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recommended Products */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">AI Recommendations</h3>
            <Link href="/main/products" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
          <div className="card-content">
            <div className="space-y-4">
              {recommendedProducts.length > 0 ? (
                recommendedProducts.map((recommendation, index) => (
                  <div key={index} className="p-3 bg-secondary-50 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-secondary-900">
                          Product #{recommendation.productId}
                        </p>
                        <p className="text-sm text-secondary-600 mt-1">
                          {recommendation.reason}
                        </p>
                        <div className="flex items-center mt-2">
                          <span className={`badge ${
                            recommendation.riskAssessment === 'low' ? 'badge-success' :
                            recommendation.riskAssessment === 'medium' ? 'badge-warning' :
                            'badge-error'
                          }`}>
                            {recommendation.riskAssessment} risk
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <PieChart className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
                  <p className="text-secondary-600">No recommendations available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
