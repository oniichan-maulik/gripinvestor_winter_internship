'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Calendar, 
  Users, 
  Star,
  Plus,
  Eye,
  BarChart3,
  PieChart,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { productsAPI, investmentsAPI } from '../../../../services/api';
import { useAuth } from '../../../../hooks/useAuth';
import SellButton from '../../../../components/SellButton';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function ProductDetailPage() {
  const [product, setProduct] = useState(null);
  const [productStats, setProductStats] = useState(null);
  const [userInvestment, setUserInvestment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [investing, setInvesting] = useState(false);

  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const productId = params.id;

  useEffect(() => {
    if (productId) {
      loadProductData();
    }
  }, [productId]);

  const loadProductData = async () => {
    try {
      setLoading(true);
      
      const [productResponse, investmentResponse] = await Promise.all([
        productsAPI.getProduct(productId),
        investmentsAPI.getUserInvestmentByProduct(productId)
      ]);

      if (productResponse.success) {
        setProduct(productResponse.data);
        setProductStats(productResponse.data.stats);
      }
      if (investmentResponse.success) {
        setUserInvestment(investmentResponse.data);
      }

    } catch (error) {
      console.error('Error loading product data:', error);
      toast.error('Failed to load product details');
    } finally {
      setLoading(false);
    }
  };

  const handleInvest = async () => {
    if (!investmentAmount || parseFloat(investmentAmount) <= 0) {
      toast.error('Please enter a valid investment amount');
      return;
    }

    const amount = parseFloat(investmentAmount);
    
    if (amount < product.minimum_investment) {
      toast.error(`Minimum investment is ${formatCurrency(product.minimum_investment)}`);
      return;
    }

    if (product.maximum_investment && amount > product.maximum_investment) {
      toast.error(`Maximum investment is ${formatCurrency(product.maximum_investment)}`);
      return;
    }

    try {
      setInvesting(true);
      const response = await investmentsAPI.createInvestment({
        productId: product.id,
        amount: amount
      });

      if (response.success) {
        toast.success('Investment created successfully!');
        setShowInvestModal(false);
        setInvestmentAmount('');
        loadProductData(); // Refresh data
        router.push('/main/investments');
      } else {
        toast.error(response.message || 'Failed to create investment');
      }
    } catch (error) {
      console.error('Error creating investment:', error);
      toast.error('Failed to create investment');
    } finally {
      setInvesting(false);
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

  const getRiskBadgeColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return 'badge-success';
      case 'medium': return 'badge-warning';
      case 'high': return 'badge-error';
      default: return 'badge-default';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'stocks': return '📈';
      case 'bonds': return '🏛️';
      case 'mutual_funds': return '📊';
      case 'etfs': return '📋';
      case 'real_estate': return '🏠';
      case 'commodities': return '🥇';
      default: return '💰';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="card">
                <div className="card-content">
                  <div className="h-64 bg-secondary-200 rounded"></div>
                </div>
              </div>
            </div>
            <div className="space-y-6">
              <div className="card">
                <div className="card-content">
                  <div className="h-32 bg-secondary-200 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">❌</div>
        <h3 className="text-lg font-medium text-secondary-900 mb-2">
          Product not found
        </h3>
        <p className="text-secondary-600 mb-4">
          The product you're looking for doesn't exist or has been removed
        </p>
        <Link href="/main/products" className="btn-primary btn-md">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/main/products" className="btn-outline btn-sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900">{product.name}</h1>
            <p className="text-secondary-600 capitalize">
              {product.category.replace('_', ' ')} • {product.risk_level} risk
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`badge ${getRiskBadgeColor(product.risk_level)}`}>
            {product.risk_level}
          </span>
          <span className="text-4xl">{getCategoryIcon(product.category)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product Overview */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Product Overview</h3>
            </div>
            <div className="card-content">
              <p className="text-secondary-700 mb-6 leading-relaxed">
                {product.description}
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Expected Return</span>
                    <span className="font-semibold text-success-600">
                      {product.expected_return}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Current Price</span>
                    <span className="font-semibold">
                      {formatCurrency(product.current_price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Minimum Investment</span>
                    <span className="font-semibold">
                      {formatCurrency(product.minimum_investment)}
                    </span>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Maximum Investment</span>
                    <span className="font-semibold">
                      {product.maximum_investment ? formatCurrency(product.maximum_investment) : 'No limit'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Currency</span>
                    <span className="font-semibold">{product.currency}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Created</span>
                    <span className="font-semibold">
                      {new Date(product.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Investment Statistics */}
          {productStats && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Investment Statistics</h3>
                <p className="card-description">Performance and investor data</p>
              </div>
              <div className="card-content">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="h-16 w-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Users className="h-8 w-8 text-primary-600" />
                    </div>
                    <p className="text-2xl font-bold text-secondary-900">
                      {productStats.unique_investors}
                    </p>
                    <p className="text-sm text-secondary-600">Total Investors</p>
                  </div>
                  <div className="text-center">
                    <div className="h-16 w-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <DollarSign className="h-8 w-8 text-success-600" />
                    </div>
                    <p className="text-2xl font-bold text-secondary-900">
                      {formatCurrency(productStats.total_invested)}
                    </p>
                    <p className="text-sm text-secondary-600">Total Invested</p>
                  </div>
                  <div className="text-center">
                    <div className="h-16 w-16 bg-warning-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <BarChart3 className="h-8 w-8 text-warning-600" />
                    </div>
                    <p className="text-2xl font-bold text-secondary-900">
                      {formatCurrency(productStats.average_investment)}
                    </p>
                    <p className="text-sm text-secondary-600">Average Investment</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Investment */}
          {userInvestment && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Your Investment</h3>
                <p className="card-description">Your current holding in this product</p>
              </div>
              <div className="card-content">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-600">Amount Invested</span>
                      <span className="font-semibold">
                        {formatCurrency(userInvestment.amount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-600">Units Owned</span>
                      <span className="font-semibold">
                        {userInvestment.units.toFixed(4)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-600">Current Value</span>
                      <span className="font-semibold">
                        {formatCurrency(userInvestment.current_value)}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-600">Gain/Loss</span>
                      <span className={`font-semibold ${getReturnColor(userInvestment.gain_loss || 0)}`}>
                        {formatCurrency(userInvestment.gain_loss || 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-600">Return %</span>
                      <span className={`font-semibold ${getReturnColor(userInvestment.gain_loss_percentage || 0)}`}>
                        {formatPercentage(userInvestment.gain_loss_percentage || 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-600">Investment Date</span>
                      <span className="font-semibold">
                        {new Date(userInvestment.investment_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex space-x-3">
                  <Link
                    href={`/main/investments/${userInvestment.id}`}
                    className="btn-outline btn-md"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Link>
                  {userInvestment.status === 'active' && (
                    <SellButton
                      investmentId={userInvestment.id}
                      units={userInvestment.units}
                      price={userInvestment.product_current_price}
                      onSold={loadProductData}
                      className="btn-md"
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Investment Action */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Invest Now</h3>
              <p className="card-description">Start your investment journey</p>
            </div>
            <div className="card-content">
              {userInvestment ? (
                <div className="text-center py-4">
                  <CheckCircle className="h-12 w-12 text-success-600 mx-auto mb-3" />
                  <p className="text-secondary-600 mb-4">
                    You already have an investment in this product
                  </p>
                  <Link
                    href={`/main/investments/${userInvestment.id}`}
                    className="btn-primary btn-md w-full"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Investment
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="label">Investment Amount</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <DollarSign className="h-5 w-5 text-secondary-400" />
                      </div>
                      <input
                        type="number"
                        value={investmentAmount}
                        onChange={(e) => setInvestmentAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="input pl-10"
                        min={product.minimum_investment}
                        max={product.maximum_investment}
                        step="0.01"
                      />
                    </div>
                    <p className="text-xs text-secondary-500 mt-1">
                      Min: {formatCurrency(product.minimum_investment)} • 
                      Max: {product.maximum_investment ? formatCurrency(product.maximum_investment) : 'No limit'}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => setShowInvestModal(true)}
                    className="btn-primary btn-md w-full"
                    disabled={!investmentAmount || parseFloat(investmentAmount) < product.minimum_investment}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Invest Now
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Risk Information */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Risk Information</h3>
            </div>
            <div className="card-content">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-secondary-600">Risk Level</span>
                  <span className={`badge ${getRiskBadgeColor(product.risk_level)}`}>
                    {product.risk_level}
                  </span>
                </div>
                <div className="p-3 bg-warning-50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-warning-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-warning-800">
                        Investment Risk Warning
                      </p>
                      <p className="text-xs text-warning-700 mt-1">
                        All investments carry risk. Past performance is not indicative of future results. 
                        Please invest responsibly and within your means.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Quick Stats</h3>
            </div>
            <div className="card-content">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-secondary-600">Category</span>
                  <span className="font-medium capitalize">
                    {product.category.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-secondary-600">Expected Return</span>
                  <span className="font-medium text-success-600">
                    {product.expected_return}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-secondary-600">Price per Unit</span>
                  <span className="font-medium">
                    {formatCurrency(product.current_price)}
                  </span>
                </div>
                {productStats && (
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-600">Total Investors</span>
                    <span className="font-medium">
                      {productStats.unique_investors}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Investment Confirmation Modal */}
      {showInvestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-secondary-900 mb-4">
              Confirm Investment
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-secondary-50 rounded-lg">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-secondary-600">Product:</span>
                    <span className="font-medium">{product.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-600">Amount:</span>
                    <span className="font-medium">{formatCurrency(parseFloat(investmentAmount))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-600">Units:</span>
                    <span className="font-medium">
                      {(parseFloat(investmentAmount) / product.current_price).toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-600">Expected Return:</span>
                    <span className="font-medium text-success-600">
                      {product.expected_return}%
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowInvestModal(false)}
                  className="btn-outline btn-md flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvest}
                  disabled={investing}
                  className="btn-primary btn-md flex-1"
                >
                  {investing ? 'Processing...' : 'Confirm Investment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
