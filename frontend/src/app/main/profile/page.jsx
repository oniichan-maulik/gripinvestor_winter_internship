'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../../hooks/useAuth';
import { newPasswordRules } from '../../../services/passwordRules';

const Field = ({ label, id, error, children }) => (
  <div>
    <label htmlFor={id} className="label">{label}</label>
    <div className="mt-1">{children}</div>
    {error && <p className="text-sm text-error-600 mt-1">{error.message}</p>}
  </div>
);

export default function ProfilePage() {
  const { user, refreshUser, updateProfile, changePassword } = useAuth();
  const profileForm = useForm();
  const passwordForm = useForm();
  const { reset } = profileForm;

  // The user saved at login lacks phone and date of birth
  useEffect(() => {
    refreshUser().then((profile) => {
      if (profile) {
        reset({
          firstName: profile.firstName,
          lastName: profile.lastName,
          phone: profile.phone ?? '',
          dateOfBirth: profile.dateOfBirth ?? '',
          riskAppetite: profile.riskAppetite,
        });
      }
    });
  }, [refreshUser, reset]);

  const onChangePassword = async ({ currentPassword, newPassword }) => {
    const result = await changePassword({ currentPassword, newPassword });
    if (result.success) {
      passwordForm.reset();
    }
  };

  const nameRules = { required: 'Required', minLength: { value: 2, message: 'Must be at least 2 characters' } };
  const { errors, isSubmitting } = profileForm.formState;
  const { errors: passwordErrors, isSubmitting: isChanging } = passwordForm.formState;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Profile</h1>
        <p className="text-secondary-600">{user.email}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={profileForm.handleSubmit((data) => updateProfile(data))} className="card">
          <div className="card-header"><h2 className="card-title">Your Details</h2></div>
          <div className="card-content space-y-4">
            <Field label="First Name" id="firstName" error={errors.firstName}>
              <input id="firstName" className="input" {...profileForm.register('firstName', nameRules)} />
            </Field>
            <Field label="Last Name" id="lastName" error={errors.lastName}>
              <input id="lastName" className="input" {...profileForm.register('lastName', nameRules)} />
            </Field>
            <Field label="Phone Number (Optional)" id="phone">
              <input id="phone" type="tel" className="input" placeholder="+12025550123" {...profileForm.register('phone')} />
            </Field>
            <Field label="Date of Birth (Optional)" id="dateOfBirth">
              <input id="dateOfBirth" type="date" className="input" {...profileForm.register('dateOfBirth')} />
            </Field>
            <Field label="Risk Appetite" id="riskAppetite">
              <select id="riskAppetite" className="input" {...profileForm.register('riskAppetite')}>
                <option value="conservative">Conservative</option>
                <option value="moderate">Moderate</option>
                <option value="aggressive">Aggressive</option>
              </select>
            </Field>
            <button type="submit" disabled={isSubmitting} className="btn-primary btn-md">Save Changes</button>
          </div>
        </form>

        <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="card">
          <div className="card-header"><h2 className="card-title">Change Password</h2></div>
          <div className="card-content space-y-4">
            <Field label="Current Password" id="currentPassword" error={passwordErrors.currentPassword}>
              <input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                className="input"
                {...passwordForm.register('currentPassword', { required: 'Current password is required' })}
              />
            </Field>
            <Field label="New Password" id="newPassword" error={passwordErrors.newPassword}>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                className="input"
                {...passwordForm.register('newPassword', newPasswordRules)}
              />
            </Field>
            <button type="submit" disabled={isChanging} className="btn-primary btn-md">Change Password</button>
          </div>
        </form>
      </div>
    </div>
  );
}
