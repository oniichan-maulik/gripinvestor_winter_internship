'use client';

import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../../hooks/useAuth';
import { newPasswordRules } from '../../../services/passwordRules';
import AuthCard from '../../../components/AuthCard';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const router = useRouter();
  const { resetPassword } = useAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async ({ newPassword }) => {
    const result = await resetPassword(token, newPassword);
    if (result.success) {
      router.push('/auth/login');
    }
  };

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label htmlFor="newPassword" className="label">New password</label>
          <input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            className="input mt-1"
            {...register('newPassword', newPasswordRules)}
          />
          {errors.newPassword && <p className="text-sm text-error-600 mt-1">{errors.newPassword.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary btn-lg w-full">
          Reset password
        </button>
      </form>
    </AuthCard>
  );
}
