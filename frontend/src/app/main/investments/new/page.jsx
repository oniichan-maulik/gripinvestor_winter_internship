'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  ArrowLeft, 
  Search, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Star,
  Filter,
  Grid,
  List
} from 'lucide-react';
import { productsAPI, investmentsAPI } from '../../../../services/api';
import { useAuth } from '../../../../hooks/useAuth';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function NewInvestmentPage() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [investing, setInvesting] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    riskLevel: '',
    sortBy: 'expected_return',
    sortOrder: 'DESC'
  });

  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedProductId = searchParams.get('productId');

  useEffect(() => {
    loadProducts();
  }, [filters]);

  useEffect(() => {
    if (preselectedProductId) {
      // Find and select the preselected product
      const product = products.find(p => p.id == preselectedProductId);
      if (product) {
        setSelectedProduct(product);
      }
    }
  }, [preselectedProductId, products]);

  const loadProducts = async () => {
    try {
      const response = await productsAPI.getProducts({
        ...filters,
        limit: 50
      });

      if (response.success) {
        setProducts(response.data.products);
      }
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleInvest = async () => {
    if (!selectedProduct) {
      toast.error('Please select a product to invest in');
      return;
    }

    if (!investmentAmount || parseFloat(investmentAmount) <= 0) {
      toast.error('Please enter a valid investment amount');
      return;
    }

    const amount = parseFloat(investmentAmount);
    
    if (amount < selectedProduct.minimum_investment) {
      toast.error(`Minimum investment is ${formatCurrency(selectedProduct.minimum_investment)}`);
      return;
    }

    if (selectedProduct.maximum_investment && amount > selectedProduct.maximum_investment) {
      toast.error(`Maximum investment is ${formatCurrency(selectedProduct.maximum_investment)}`);
      return;
    }

    try {
      setInvesting(true);
      const response = await investmentsAPI.createInvestment({
        productId: selectedProduct.id,
        amount: amount
      });

      if (response.success) {
        toast.success('Investment created successfully!');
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

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card">
                <div className="card-content">
                  <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-secondary-200 rounded w-1/2 mb-4"></div>
                  <div className="h-20 bg-secondary-200 rounded mb-4"></div>
                  <div className="h-8 bg-secondary-200 rounded"></div>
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
        <div className="flex items-center space-x-4">
          <Link href="/main/investments" className="btn-outline btn-sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900">New Investment</h1>
            <p className="text-secondary-600">
              Choose a product and start your investment journey
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Selection */}
        <div className="lg:col-span-2 space-y-6">
          {/* Search and Filters */}
          <div className="card">
            <div className="card-content">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Search */}
                <div className="flex-1">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-5 w-5 text-secondary-400" />
                    </div>
                    <input
                      type="text"
                      value={filters.search}
                      onChange={(e) => handleFilterChange('search', e.target.value)}
                      placeholder="Search products..."
                      className="input pl-10 w-full"
                    />
                  </div>
                </div>

                {/* Filters */}
                <div className="flex space-x-2">
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="input w-32"
                  >
                    <option value="">All Categories</option>
                    <option value="stocks">Stocks</option>
                    <option value="bonds">Bonds</option>
                    <option value="mutual_funds">Mutual Funds</option>
                    <option value="etfs">ETFs</option>
                    <option value="real_estate">Real Estate</option>
                    <option value="commodities">Commodities</option>
                  </select>

                  <select
                    value={filters.riskLevel}
                    onChange={(e) => handleFilterChange('riskLevel', e.target.value)}
                    className="input w-32"
                  >
                    <option value="">All Risk</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>

                  <div className="flex border border-secondary-300 rounded-md">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-2 ${viewMode === 'grid' ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'}`}
                    >
                      <Grid className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 ${viewMode === 'list' ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'}`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className={`grid gap-6 ${
            viewMode === 'grid' 
              ? 'grid-cols-1 md:grid-cols-2' 
              : 'grid-cols-1'
          }`}>
            {products.map((product) => (
              <div 
                key={product.id} 
                className={`card cursor-pointer transition-all ${
                  selectedProduct?.id === product.id 
                    ? 'ring-2 ring-primary-500 bg-primary-50' 
                    : 'hover:shadow-medium'
                }`}
                onClick={() => setSelectedProduct(product)}
              >
                <div className="card-content">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">{getCategoryIcon(product.category)}</span>
                      <div>
                        <h3 className="font-semibold text-secondary-900">
                          {product.name}
                        </h3>
                        <p className="text-sm text-secondary-600 capitalize">
                          {product.category.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`badge ${getRiskBadgeColor(product.risk_level)}`}>
                        {product.risk_level}
                      </span>
                      {selectedProduct?.id === product.id && (
                        <CheckCircle className="h-5 w-5 text-primary-600" />
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-secondary-600 mb-4 line-clamp-2">
                    {product.description}
                  </p>

                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary-600">Expected Return:</span>
                      <span className="font-medium text-success-600">
                        {product.expected_return}%
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary-600">Current Price:</span>
                      <span className="font-medium">
                        {formatCurrency(product.current_price)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary-600">Min Investment:</span>
                      <span className="font-medium">
                        {formatCurrency(product.minimum_investment)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="text-xs text-secondary-500">
                      {product.total_investments} investments
                    </div>
                    <Link
                      href={`/main/products/${product.id}`}
                      className="btn-outline btn-sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {products.length === 0 && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-lg font-medium text-secondary-900 mb-2">
                No products found
              </h3>
              <p className="text-secondary-600">
                Try adjusting your search criteria or filters
              </p>
            </div>
          )}
        </div>

        {/* Investment Form */}
        <div className="space-y-6">
          {selectedProduct ? (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Investment Details</h3>
                <p className="card-description">Complete your investment</p>
              </div>
              <div className="card-content">
                <div className="space-y-4">
                  {/* Selected Product */}
                  <div className="p-4 bg-secondary-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getCategoryIcon(selectedProduct.category)}</span>
                      <div>
                        <h4 className="font-medium text-secondary-900">
                          {selectedProduct.name}
                        </h4>
                        <p className="text-sm text-secondary-600 capitalize">
                          {selectedProduct.category.replace('_', ' ')} • {selectedProduct.risk_level} risk
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Investment Amount */}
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
                        min={selectedProduct.minimum_investment}
                        max={selectedProduct.maximum_investment}
                        step="0.01"
                      />
                    </div>
                    <p className="text-xs text-secondary-500 mt-1">
                      Min: {formatCurrency(selectedProduct.minimum_investment)} • 
                      Max: {selectedProduct.maximum_investment ? formatCurrency(selectedProduct.maximum_investment) : 'No limit'}
                    </p>
                  </div>

                  {/* Investment Summary */}
                  {investmentAmount && parseFloat(investmentAmount) > 0 && (
                    <div className="p-4 bg-primary-50 rounded-lg">
                      <h4 className="font-medium text-primary-900 mb-3">Investment Summary</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-primary-700">Amount:</span>
                          <span className="font-medium text-primary-900">
                            {formatCurrency(parseFloat(investmentAmount))}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-primary-700">Units:</span>
                          <span className="font-medium text-primary-900">
                            {(parseFloat(investmentAmount) / selectedProduct.current_price).toFixed(4)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-primary-700">Expected Return:</span>
                          <span className="font-medium text-primary-900">
                            {selectedProduct.expected_return}%
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Risk Warning */}
                  <div className="p-3 bg-warning-50 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-warning-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-warning-800">
                          Investment Risk Warning
                        </p>
                        <p className="text-xs text-warning-700 mt-1">
                          All investments carry risk. Past performance is not indicative of future results.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Invest Button */}
                  <button
                    onClick={handleInvest}
                    disabled={investing || !investmentAmount || parseFloat(investmentAmount) < selectedProduct.minimum_investment}
                    className="btn-primary btn-md w-full"
                  >
                    {investing ? 'Processing...' : 'Invest Now'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-content text-center py-8">
                <div className="text-4xl mb-4">📈</div>
                <h3 className="font-medium text-secondary-900 mb-2">
                  Select a Product
                </h3>
                <p className="text-sm text-secondary-600">
                  Choose a product from the list to start your investment
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
