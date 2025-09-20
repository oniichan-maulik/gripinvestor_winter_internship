'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Search, 
  Filter, 
  Grid, 
  List, 
  TrendingUp, 
  TrendingDown,
  Star,
  Eye,
  Plus,
  ChevronDown
} from 'lucide-react';
import { productsAPI } from '../../../services/api';
import { useAuth } from '../../../hooks/useAuth';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [riskLevels, setRiskLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    riskLevel: '',
    minPrice: '',
    maxPrice: '',
    sortBy: 'created_at',
    sortOrder: 'DESC'
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  });

  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [filters, pagination.page]);

  useEffect(() => {
    // Handle URL search params
    const search = searchParams.get('search');
    if (search) {
      setFilters(prev => ({ ...prev, search }));
    }
  }, [searchParams]);

  const loadInitialData = async () => {
    try {
      const [categoriesResponse, riskLevelsResponse] = await Promise.all([
        productsAPI.getCategories(),
        productsAPI.getRiskLevels()
      ]);

      if (categoriesResponse.success) {
        setCategories(categoriesResponse.data);
      }
      if (riskLevelsResponse.success) {
        setRiskLevels(riskLevelsResponse.data);
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params = {
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      };

      const response = await productsAPI.getProducts(params);
      if (response.success) {
        setProducts(response.data.products);
        setPagination(prev => ({
          ...prev,
          ...response.data.pagination
        }));
      }
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      riskLevel: '',
      minPrice: '',
      maxPrice: '',
      sortBy: 'created_at',
      sortOrder: 'DESC'
    });
    setPagination(prev => ({ ...prev, page: 1 }));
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

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Investment Products</h1>
          <p className="text-secondary-600">
            Discover and invest in a wide range of investment opportunities
          </p>
        </div>
        {isAdmin() && (
          <Link href="/main/admin/products/new" className="btn-primary btn-md">
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Link>
        )}
      </div>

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

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-outline btn-md"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              <ChevronDown className={`h-4 w-4 ml-2 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>

            {/* View Mode Toggle */}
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

          {/* Advanced Filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-secondary-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category Filter */}
                <div>
                  <label className="label">Category</label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="input"
                  >
                    <option value="">All Categories</option>
                    {categories.map((category) => (
                      <option key={category.category} value={category.category}>
                        {category.category.replace('_', ' ').toUpperCase()} ({category.product_count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Risk Level Filter */}
                <div>
                  <label className="label">Risk Level</label>
                  <select
                    value={filters.riskLevel}
                    onChange={(e) => handleFilterChange('riskLevel', e.target.value)}
                    className="input"
                  >
                    <option value="">All Risk Levels</option>
                    {riskLevels.map((risk) => (
                      <option key={risk.risk_level} value={risk.risk_level}>
                        {risk.risk_level.toUpperCase()} ({risk.product_count})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Price Range */}
                <div>
                  <label className="label">Min Price</label>
                  <input
                    type="number"
                    value={filters.minPrice}
                    onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                    placeholder="0"
                    className="input"
                  />
                </div>

                <div>
                  <label className="label">Max Price</label>
                  <input
                    type="number"
                    value={filters.maxPrice}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                    placeholder="10000"
                    className="input"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <label className="label">Sort by:</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="input w-40"
                  >
                    <option value="created_at">Date Added</option>
                    <option value="name">Name</option>
                    <option value="expected_return">Expected Return</option>
                    <option value="current_price">Price</option>
                  </select>
                  <select
                    value={filters.sortOrder}
                    onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
                    className="input w-32"
                  >
                    <option value="DESC">Descending</option>
                    <option value="ASC">Ascending</option>
                  </select>
                </div>
                <button onClick={clearFilters} className="btn-outline btn-sm">
                  Clear Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Products Grid/List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="card-content">
                <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-secondary-200 rounded w-1/2 mb-4"></div>
                <div className="h-20 bg-secondary-200 rounded mb-4"></div>
                <div className="h-8 bg-secondary-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      ) : products.length > 0 ? (
        <>
          <div className={`grid gap-6 ${
            viewMode === 'grid' 
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
              : 'grid-cols-1'
          }`}>
            {products.map((product) => (
              <div key={product.id} className="card hover:shadow-medium transition-shadow">
                <div className="card-content">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">{getCategoryIcon(product.category)}</span>
                      <div>
                        <h3 className="font-semibold text-secondary-900 line-clamp-1">
                          {product.name}
                        </h3>
                        <p className="text-sm text-secondary-600 capitalize">
                          {product.category.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                    <span className={`badge ${getRiskBadgeColor(product.risk_level)}`}>
                      {product.risk_level}
                    </span>
                  </div>

                  <p className="text-sm text-secondary-600 mb-4 line-clamp-3">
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
                    <div className="flex space-x-2">
                      <Link
                        href={`/main/products/${product.id}`}
                        className="btn-outline btn-sm"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        View
                      </Link>
                      <Link
                        href={`/main/investments/new?productId=${product.id}`}
                        className="btn-primary btn-sm"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Invest
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.hasPrev}
                className="btn-outline btn-sm"
              >
                Previous
              </button>
              
              {[...Array(pagination.totalPages)].map((_, i) => {
                const page = i + 1;
                const isCurrentPage = page === pagination.page;
                const showPage = page === 1 || page === pagination.totalPages || 
                  (page >= pagination.page - 1 && page <= pagination.page + 1);
                
                if (!showPage) {
                  if (page === pagination.page - 2 || page === pagination.page + 2) {
                    return <span key={page} className="px-2 text-secondary-400">...</span>;
                  }
                  return null;
                }

                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`btn-sm ${
                      isCurrentPage ? 'btn-primary' : 'btn-outline'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext}
                className="btn-outline btn-sm"
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-lg font-medium text-secondary-900 mb-2">
            No products found
          </h3>
          <p className="text-secondary-600 mb-4">
            Try adjusting your search criteria or filters
          </p>
          <button onClick={clearFilters} className="btn-primary btn-md">
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
