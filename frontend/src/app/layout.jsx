import { Inter } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../hooks/useAuth';
import './globals.css';

// Downloaded at build time and served by this app, so pages don't wait on Google
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || 'Mini Investment Platform',
  description: 'Discover, make and track investments',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
