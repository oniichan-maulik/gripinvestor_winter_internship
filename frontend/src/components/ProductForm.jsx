'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Save, 
  AlertTriangle,
  DollarSign,
  Percent,
  FileText,
  Sparkles
} from 'lucide-react';
import { productsAPI } from '../services/api';
import Link from 'next/link';
import toast from 'react-hot-toast';

// Creates a product, or edits the one passed in
export default function ProductForm({ product }) {
  const [formData, setFormData] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    category: product?.category ?? '',
    riskLevel: product?.risk_level ?? '',
    expectedReturn: product?.expected_return ?? '',
    minimumInvestment: product?.minimum_investment ?? '',
    maximumInvestment: product?.maximum_investment ?? '',
    currentPrice: product?.current_price ?? '',
    currency: product?.currency ?? 'USD'
  });
  const [loading, setLoading] = useState(false);
  const [generatingDescription, setGeneratingDescription] = useState(false);
  const [errors, setErrors] = useState({});

  const router = useRouter();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Product description is required';
    }

    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    if (!formData.riskLevel) {
      newErrors.riskLevel = 'Risk level is required';
    }

    if (!formData.expectedReturn || parseFloat(formData.expectedReturn) <= 0) {
      newErrors.expectedReturn = 'Expected return must be greater than 0';
    }

    if (!formData.minimumInvestment || parseFloat(formData.minimumInvestment) <= 0) {
      newErrors.minimumInvestment = 'Minimum investment must be greater than 0';
    }

    if (formData.maximumInvestment !== '' && parseFloat(formData.maximumInvestment) <= 0) {
      newErrors.maximumInvestment = 'Maximum investment must be greater than 0';
    }

    if (parseFloat(formData.minimumInvestment) >= parseFloat(formData.maximumInvestment)) {
      newErrors.maximumInvestment = 'Maximum investment must be greater than minimum investment';
    }

    if (!formData.currentPrice || parseFloat(formData.currentPrice) <= 0) {
      newErrors.currentPrice = 'Current price must be greater than 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the errors below');
      return;
    }

    try {
      setLoading(true);
      const response = product
        ? await productsAPI.updateProduct(product.id, formData)
        : await productsAPI.createProduct(formData);

      if (response.success) {
        toast.success(product ? 'Product updated successfully!' : 'Product created successfully!');
        router.push('/main/admin/products');
      } else {
        toast.error(response.message || 'Failed to create product');
      }
    } catch (error) {
      console.error('Error creating product:', error);
      toast.error('Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  // The API needs all of these to write a description
  const canGenerate = formData.name && formData.category && formData.riskLevel
    && formData.expectedReturn && formData.minimumInvestment;

  const generateDescription = async () => {
    if (!canGenerate) {
      toast.error('Please fill in the name, category, risk level, expected return and minimum investment first');
      return;
    }

    try {
      setGeneratingDescription(true);
      const response = await productsAPI.generateDescription({
        name: formData.name,
        category: formData.category,
        riskLevel: formData.riskLevel,
        expectedReturn: formData.expectedReturn,
        minimumInvestment: formData.minimumInvestment
      });

      if (response.success) {
        setFormData(prev => ({
          ...prev,
          description: response.data.description
        }));
        toast.success('Description generated successfully!');
      } else {
        toast.error('Failed to generate description');
      }
    } catch (error) {
      console.error('Error generating description:', error);
      toast.error('Failed to generate description');
    } finally {
      setGeneratingDescription(false);
    }
  };

  const categories = [
    { value: 'stocks', label: 'Stocks' },
    { value: 'bonds', label: 'Bonds' },
    { value: 'mutual_funds', label: 'Mutual Funds' },
    { value: 'etfs', label: 'ETFs' },
    { value: 'real_estate', label: 'Real Estate' },
    { value: 'commodities', label: 'Commodities' }
  ];

  const riskLevels = [
    { value: 'low', label: 'Low Risk' },
    { value: 'medium', label: 'Medium Risk' },
    { value: 'high', label: 'High Risk' }
  ];

  const currencies = [
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'GBP', label: 'GBP - British Pound' },
    { value: 'JPY', label: 'JPY - Japanese Yen' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/main/admin/products" className="btn-outline btn-sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900">{product ? 'Edit Product' : 'Create New Product'}</h1>
            <p className="text-secondary-600">
              {product ? 'Changing the price revalues every active investment in it' : 'Add a new investment product to the platform'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Basic Information</h3>
                <p className="card-description">Essential product details</p>
              </div>
              <div className="card-content space-y-4">
                <div>
                  <label htmlFor="name" className="label">Product Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter product name"
                    className={`input ${errors.name ? 'border-error-500' : ''}`}
                  />
                  {errors.name && (
                    <p className="text-sm text-error-600 mt-1">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="description" className="label">Description *</label>
                  <div className="space-y-2">
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Enter product description"
                      rows={4}
                      className={`input ${errors.description ? 'border-error-500' : ''}`}
                    />
                    <button
                      type="button"
                      onClick={generateDescription}
                      disabled={generatingDescription || !canGenerate}
                      title="Needs name, category, risk level, expected return and minimum investment"
                      className="btn-outline btn-sm"
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      {generatingDescription ? 'Generating...' : 'Generate with AI'}
                    </button>
                  </div>
                  {errors.description && (
                    <p className="text-sm text-error-600 mt-1">{errors.description}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="category" className="label">Category *</label>
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className={`input ${errors.category ? 'border-error-500' : ''}`}
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                    {errors.category && (
                      <p className="text-sm text-error-600 mt-1">{errors.category}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="riskLevel" className="label">Risk Level *</label>
                    <select
                      id="riskLevel"
                      name="riskLevel"
                      value={formData.riskLevel}
                      onChange={handleInputChange}
                      className={`input ${errors.riskLevel ? 'border-error-500' : ''}`}
                    >
                      <option value="">Select risk level</option>
                      {riskLevels.map((risk) => (
                        <option key={risk.value} value={risk.value}>
                          {risk.label}
                        </option>
                      ))}
                    </select>
                    {errors.riskLevel && (
                      <p className="text-sm text-error-600 mt-1">{errors.riskLevel}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Financial Information */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Financial Information</h3>
                <p className="card-description">Pricing and return details</p>
              </div>
              <div className="card-content space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="expectedReturn" className="label">Expected Return (%) *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Percent className="h-5 w-5 text-secondary-400" />
                      </div>
                      <input
                        type="number"
                        id="expectedReturn"
                        name="expectedReturn"
                        value={formData.expectedReturn}
                        onChange={handleInputChange}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        max="100"
                        className={`input pl-10 ${errors.expectedReturn ? 'border-error-500' : ''}`}
                      />
                    </div>
                    {errors.expectedReturn && (
                      <p className="text-sm text-error-600 mt-1">{errors.expectedReturn}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="currentPrice" className="label">Current Price *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <DollarSign className="h-5 w-5 text-secondary-400" />
                      </div>
                      <input
                        type="number"
                        id="currentPrice"
                        name="currentPrice"
                        value={formData.currentPrice}
                        onChange={handleInputChange}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        className={`input pl-10 ${errors.currentPrice ? 'border-error-500' : ''}`}
                      />
                    </div>
                    {errors.currentPrice && (
                      <p className="text-sm text-error-600 mt-1">{errors.currentPrice}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="minimumInvestment" className="label">Minimum Investment *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <DollarSign className="h-5 w-5 text-secondary-400" />
                      </div>
                      <input
                        type="number"
                        id="minimumInvestment"
                        name="minimumInvestment"
                        value={formData.minimumInvestment}
                        onChange={handleInputChange}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        className={`input pl-10 ${errors.minimumInvestment ? 'border-error-500' : ''}`}
                      />
                    </div>
                    {errors.minimumInvestment && (
                      <p className="text-sm text-error-600 mt-1">{errors.minimumInvestment}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="maximumInvestment" className="label">Maximum Investment (blank for no limit)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <DollarSign className="h-5 w-5 text-secondary-400" />
                      </div>
                      <input
                        type="number"
                        id="maximumInvestment"
                        name="maximumInvestment"
                        value={formData.maximumInvestment}
                        onChange={handleInputChange}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        className={`input pl-10 ${errors.maximumInvestment ? 'border-error-500' : ''}`}
                      />
                    </div>
                    {errors.maximumInvestment && (
                      <p className="text-sm text-error-600 mt-1">{errors.maximumInvestment}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="currency" className="label">Currency</label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="input"
                  >
                    {currencies.map((currency) => (
                      <option key={currency.value} value={currency.value}>
                        {currency.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Risk Warning */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Risk Information</h3>
              </div>
              <div className="card-content">
                <div className="p-3 bg-warning-50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-warning-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-warning-800">
                        Product Risk Warning
                      </p>
                      <p className="text-xs text-warning-700 mt-1">
                        Ensure the risk level accurately reflects the product's volatility and potential for loss.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="card">
              <div className="card-content">
                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary btn-md w-full"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? 'Saving...' : product ? 'Save Changes' : 'Create Product'}
                  </button>
                  
                  <Link
                    href="/main/admin/products"
                    className="btn-outline btn-md w-full"
                  >
                    Cancel
                  </Link>
                </div>
              </div>
            </div>

            {/* Form Preview */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Preview</h3>
                <p className="card-description">How the product will appear</p>
              </div>
              <div className="card-content">
                <div className="p-4 bg-secondary-50 rounded-lg">
                  <div className="space-y-2">
                    <h4 className="font-medium text-secondary-900">
                      {formData.name || 'Product Name'}
                    </h4>
                    <p className="text-sm text-secondary-600 capitalize">
                      {formData.category ? formData.category.replace('_', ' ') : 'Category'} • 
                      {formData.riskLevel ? ` ${formData.riskLevel} risk` : ' Risk level'}
                    </p>
                    <p className="text-sm text-secondary-700">
                      {formData.description || 'Product description will appear here...'}
                    </p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-secondary-600">Expected Return:</span>
                      <span className="font-medium text-success-600">
                        {formData.expectedReturn ? `${formData.expectedReturn}%` : '0%'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
