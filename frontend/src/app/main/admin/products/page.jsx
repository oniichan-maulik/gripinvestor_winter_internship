'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye,
  MoreVertical,
  TrendingUp,
  Users,
  DollarSign
} from 'lucide-react';
import { productsAPI } from '../../../../services/api';
import { useAuth } from '../../../../hooks/useAuth';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    riskLevel: '',
    sortBy: 'created_at',
    sortOrder: 'DESC'
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const { user, isAdmin } = useAuth();
  const router = useRouter();

  // Redirect if not admin
  if (!isAdmin()) {
    router.push('/main/dashboard');
    return null;
  }

  useEffect(() => {
    loadProducts();
  }, [filters, pagination.page]);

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

  const handleDelete = async (productId) => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await productsAPI.deleteProduct(productId);
      if (response.success) {
        toast.success('Product deleted successfully');
        loadProducts();
      } else {
        toast.error(response.message || 'Failed to delete product');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error('Failed to delete product');
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-200 rounded w-1/4 mb-6"></div>
          <div className="card">
            <div className="card-content">
              <div className="h-64 bg-secondary-200 rounded"></div>
            </div>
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
          <h1 className="text-2xl font-bold text-secondary-900">Manage Products</h1>
          <p className="text-secondary-600">
            Admin panel for managing investment products
          </p>
        </div>
        <Link href="/main/admin/products/new" className="btn-primary btn-md">
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </Link>
      </div>

      {/* Filters */}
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

            {/* Category Filter */}
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="input w-40"
            >
              <option value="">All Categories</option>
              <option value="stocks">Stocks</option>
              <option value="bonds">Bonds</option>
              <option value="mutual_funds">Mutual Funds</option>
              <option value="etfs">ETFs</option>
              <option value="real_estate">Real Estate</option>
              <option value="commodities">Commodities</option>
            </select>

            {/* Risk Level Filter */}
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

            {/* Sort */}
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="input w-40"
            >
              <option value="created_at">Date Created</option>
              <option value="name">Name</option>
              <option value="expected_return">Expected Return</option>
              <option value="current_price">Price</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Products</h3>
          <p className="card-description">
            Showing {products.length} of {pagination.total} products
          </p>
        </div>
        <div className="card-content">
          {products.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Risk</th>
                    <th>Expected Return</th>
                    <th>Price</th>
                    <th>Investments</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="flex items-center space-x-3">
                          <span className="text-2xl">{getCategoryIcon(product.category)}</span>
                          <div>
                            <p className="font-medium text-secondary-900">
                              {product.name}
                            </p>
                            <p className="text-sm text-secondary-600 line-clamp-1">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-default capitalize">
                          {product.category.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getRiskBadgeColor(product.risk_level)}`}>
                          {product.risk_level}
                        </span>
                      </td>
                      <td>
                        <span className="font-medium text-success-600">
                          {product.expected_return}%
                        </span>
                      </td>
                      <td className="font-medium">
                        {formatCurrency(product.current_price)}
                      </td>
                      <td>
                        <div className="flex items-center space-x-1">
                          <Users className="h-4 w-4 text-secondary-400" />
                          <span className="text-sm">
                            {product.total_investments || 0}
                          </span>
                        </div>
                      </td>
                      <td className="text-sm text-secondary-600">
                        {new Date(product.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="flex items-center space-x-2">
                          <Link
                            href={`/main/products/${product.id}`}
                            className="btn-outline btn-sm"
                            title="View Product"
                          >
                            <Eye className="h-3 w-3" />
                          </Link>
                          <Link
                            href={`/main/admin/products/${product.id}/edit`}
                            className="btn-outline btn-sm"
                            title="Edit Product"
                          >
                            <Edit className="h-3 w-3" />
                          </Link>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="btn-outline btn-sm text-error-600 hover:bg-error-50"
                            title="Delete Product"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-lg font-medium text-secondary-900 mb-2">
                No products found
              </h3>
              <p className="text-secondary-600 mb-4">
                Get started by creating your first investment product
              </p>
              <Link href="/main/admin/products/new" className="btn-primary btn-md">
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center space-x-2">
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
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
                onClick={() => setPagination(prev => ({ ...prev, page }))}
                className={`btn-sm ${
                  isCurrentPage ? 'btn-primary' : 'btn-outline'
                }`}
              >
                {page}
              </button>
            );
          })}
          
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            disabled={!pagination.hasNext}
            className="btn-outline btn-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
