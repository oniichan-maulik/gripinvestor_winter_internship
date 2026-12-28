import Link from 'next/link';

// Page shell for the small signed-out pages
export default function AuthCard({ title, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8">
        <h1 className="text-center text-3xl font-bold text-secondary-900">{title}</h1>
        <div className="card">
          <div className="card-content space-y-6">
            {children}
            <p className="text-center text-sm">
              <Link href="/auth/login" className="font-medium text-primary-600 hover:text-primary-500">
                Back to sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
