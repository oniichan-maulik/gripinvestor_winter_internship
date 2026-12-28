'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Mail, Lock, User, Phone, Calendar, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import toast from 'react-hot-toast';

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [isAnalyzingPassword, setIsAnalyzingPassword] = useState(false);
  const { register: registerUser, isAuthenticated, loading, analyzePasswordStrength } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue
  } = useForm();

  const password = watch('password');

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push('/main/dashboard');
    }
  }, [isAuthenticated, loading, router]);

  // Analyze password strength when password changes
  useEffect(() => {
    if (password && password.length >= 8) {
      const analyzePassword = async () => {
        setIsAnalyzingPassword(true);
        try {
          const analysis = await analyzePasswordStrength(password);
          setPasswordStrength(analysis);
        } catch (error) {
          console.error('Password analysis error:', error);
        } finally {
          setIsAnalyzingPassword(false);
        }
      };

      const timeoutId = setTimeout(analyzePassword, 500);
      return () => clearTimeout(timeoutId);
    } else {
      setPasswordStrength(null);
    }
  }, [password, analyzePasswordStrength]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const result = await registerUser(data);
      if (result.success) {
        router.push('/auth/login?message=Registration successful! Please check your email for verification.');
      }
    } catch (error) {
      console.error('Registration error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner w-8 h-8"></div>
      </div>
    );
  }

  const getPasswordStrengthColor = (level) => {
    switch (level) {
      case 'weak': return 'bg-error-500';
      case 'medium':
      case 'fair': return 'bg-warning-500';
      case 'good': return 'bg-warning-400';
      case 'strong': return 'bg-success-500';
      case 'very strong': return 'bg-success-600';
      default: return 'bg-secondary-200';
    }
  };

  const getPasswordStrengthWidth = (score) => {
    return `${Math.min(score, 100)}%`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-bold text-secondary-900">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-secondary-600">
            Start your investment journey today
          </p>
        </div>

        <div className="card">
          <div className="card-content">
            <form noValidate className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
              {/* Name Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="label">
                    First Name
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-secondary-400" />
                    </div>
                    <input
                      id="firstName"
                      {...register('firstName', {
                        required: 'First name is required',
                        minLength: {
                          value: 2,
                          message: 'First name must be at least 2 characters'
                        }
                      })}
                      type="text"
                      className="input pl-10"
                      placeholder="John"
                    />
                  </div>
                  {errors.firstName && (
                    <div className="mt-1 flex items-center text-sm text-error-600">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.firstName.message}
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="lastName" className="label">
                    Last Name
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-secondary-400" />
                    </div>
                    <input
                      id="lastName"
                      {...register('lastName', {
                        required: 'Last name is required',
                        minLength: {
                          value: 2,
                          message: 'Last name must be at least 2 characters'
                        }
                      })}
                      type="text"
                      className="input pl-10"
                      placeholder="Doe"
                    />
                  </div>
                  {errors.lastName && (
                    <div className="mt-1 flex items-center text-sm text-error-600">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.lastName.message}
                    </div>
                  )}
                </div>
              </div>

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="label">
                  Email address
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-secondary-400" />
                  </div>
                  <input
                    id="email"
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address'
                      }
                    })}
                    type="email"
                    className="input pl-10"
                    placeholder="john@example.com"
                  />
                </div>
                {errors.email && (
                  <div className="mt-1 flex items-center text-sm text-error-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.email.message}
                  </div>
                )}
              </div>

              {/* Phone Field */}
              <div>
                <label htmlFor="phone" className="label">
                  Phone Number (Optional)
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-secondary-400" />
                  </div>
                  <input
                    id="phone"
                    {...register('phone', {
                      pattern: {
                        value: /^[\+]?[1-9][\d]{0,15}$/,
                        message: 'Invalid phone number'
                      }
                    })}
                    type="tel"
                    className="input pl-10"
                    placeholder="+12025550123"
                  />
                </div>
                {errors.phone && (
                  <div className="mt-1 flex items-center text-sm text-error-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.phone.message}
                  </div>
                )}
              </div>

              {/* Date of Birth */}
              <div>
                <label htmlFor="dateOfBirth" className="label">
                  Date of Birth (Optional)
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-5 w-5 text-secondary-400" />
                  </div>
                  <input
                    id="dateOfBirth"
                    {...register('dateOfBirth', {
                      validate: (value) => {
                        if (!value) return true;
                        const date = new Date(value);
                        const today = new Date();
                        const age = today.getFullYear() - date.getFullYear();
                        return age >= 18 || 'You must be at least 18 years old';
                      }
                    })}
                    type="date"
                    className="input pl-10"
                  />
                </div>
                {errors.dateOfBirth && (
                  <div className="mt-1 flex items-center text-sm text-error-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.dateOfBirth.message}
                  </div>
                )}
              </div>

              {/* Risk Appetite */}
              <div>
                <label htmlFor="riskAppetite" className="label">
                  Risk Appetite
                </label>
                <select
                  id="riskAppetite"
                  {...register('riskAppetite', {
                    required: 'Risk appetite is required'
                  })}
                  className="input"
                >
                  <option value="">Select your risk appetite</option>
                  <option value="conservative">Conservative - Low risk, stable returns</option>
                  <option value="moderate">Moderate - Balanced risk and returns</option>
                  <option value="aggressive">Aggressive - High risk, high potential returns</option>
                </select>
                {errors.riskAppetite && (
                  <div className="mt-1 flex items-center text-sm text-error-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.riskAppetite.message}
                  </div>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-secondary-400" />
                  </div>
                  <input
                    id="password"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: {
                        value: 8,
                        message: 'Password must be at least 8 characters'
                      },
                      pattern: {
                        value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                        message: 'Password must contain uppercase, lowercase, number, and special character'
                      }
                    })}
                    type={showPassword ? 'text' : 'password'}
                    className="input pl-10 pr-10"
                    placeholder="Create a strong password"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    title="Toggle password visibility"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-secondary-400 hover:text-secondary-600" />
                    ) : (
                      <Eye className="h-5 w-5 text-secondary-400 hover:text-secondary-600" />
                    )}
                  </button>
                </div>
                
                {/* Password Strength Indicator */}
                {password && password.length >= 8 && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs text-secondary-600 mb-1">
                      <span>Password Strength</span>
                      {passwordStrength && (
                        <span className={`font-medium ${
                          passwordStrength.level === 'strong' || passwordStrength.level === 'very strong' 
                            ? 'text-success-600' 
                            : ['good', 'fair', 'medium'].includes(passwordStrength.level)
                            ? 'text-warning-600'
                            : 'text-error-600'
                        }`}>
                          {passwordStrength.level}
                        </span>
                      )}
                    </div>
                    <div className="w-full bg-secondary-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          passwordStrength ? getPasswordStrengthColor(passwordStrength.level) : 'bg-secondary-200'
                        }`}
                        style={{
                          width: passwordStrength ? getPasswordStrengthWidth(passwordStrength.score) : '0%'
                        }}
                      ></div>
                    </div>
                    
                    {/* Password Suggestions */}
                    {passwordStrength && passwordStrength.suggestions && passwordStrength.suggestions.length > 0 && (
                      <div className="mt-2 text-xs text-secondary-600">
                        <p className="font-medium mb-1">Suggestions:</p>
                        <ul className="list-disc list-inside space-y-1">
                          {passwordStrength.suggestions.slice(0, 3).map((suggestion, index) => (
                            <li key={index}>{suggestion}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {errors.password && (
                  <div className="mt-1 flex items-center text-sm text-error-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.password.message}
                  </div>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <label htmlFor="confirmPassword" className="label">
                  Confirm Password
                </label>
                <div className="mt-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-secondary-400" />
                  </div>
                  <input
                    id="confirmPassword"
                    {...register('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (value) => value === password || 'Passwords do not match'
                    })}
                    type={showConfirmPassword ? 'text' : 'password'}
                    className="input pl-10 pr-10"
                    placeholder="Confirm your password"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    title="Toggle password visibility"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-secondary-400 hover:text-secondary-600" />
                    ) : (
                      <Eye className="h-5 w-5 text-secondary-400 hover:text-secondary-600" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <div className="mt-1 flex items-center text-sm text-error-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    {errors.confirmPassword.message}
                  </div>
                )}
              </div>

              {/* Terms and Conditions */}
              <div className="flex items-center">
                <input
                  {...register('agreeToTerms', {
                    required: 'You must agree to the terms and conditions'
                  })}
                  id="agreeToTerms"
                  type="checkbox"
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-secondary-300 rounded"
                />
                <label htmlFor="agreeToTerms" className="ml-2 block text-sm text-secondary-900">
                  I agree to the Terms and Conditions and Privacy Policy
                </label>
              </div>
              {errors.agreeToTerms && (
                <div className="flex items-center text-sm text-error-600">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  {errors.agreeToTerms.message}
                </div>
              )}

              {/* Submit Button */}
              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary btn-lg w-full"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="loading-spinner w-5 h-5 mr-2"></div>
                      Creating account...
                    </div>
                  ) : (
                    'Create account'
                  )}
                </button>
              </div>

              {/* Sign In Link */}
              <div className="text-center">
                <p className="text-sm text-secondary-600">
                  Already have an account?{' '}
                  <Link
                    href="/auth/login"
                    className="font-medium text-primary-600 hover:text-primary-500"
                  >
                    Sign in here
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
