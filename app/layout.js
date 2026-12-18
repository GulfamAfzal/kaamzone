// app/layout.js
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AssistantWidget from '@/components/assistant/AssistantWidget';
import { auth } from '@/auth.js';
import './globals.css';

export const metadata = {
  title: { default: 'Kaamzone — Trusted work, close to home', template: '%s | Kaamzone' },
  description: 'Find verified workers and local job opportunities across Pakistan.',
};

export default async function RootLayout({ children }) {
  const session = await auth();
  const role = session?.user?.role || 'GUEST';

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <Navbar />
        {children}
        <AssistantWidget role={role} />
        <Footer />
      </body>
    </html>
  );
}
