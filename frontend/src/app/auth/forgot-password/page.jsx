'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { authAPI } from '../../../services/api';
import AuthCard from '../../../components/AuthCard';

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState('');
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();

  const onSubmit = async ({ email }) => {
    try {
      const response = await authAPI.requestPasswordReset(email);
      setMessage(response.message);
    } catch (error) {
      // The API client has already shown the reason
      console.error('Password reset request error:', error);
    }
  };

  return (
    <AuthCard title="Reset your password">
      {message ? (
        <p role="status" className="text-secondary-700">{message}.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="email" className="label">Email address</label>
            <input id="email" type="email" required className="input mt-1" {...register('email')} />
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary btn-lg w-full">
            Send reset link
          </button>
        </form>
      )}
    </AuthCard>
  );
}
