// app/layout.js
import { Inter, Noto_Nastaliq_Urdu } from 'next/font/google';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AssistantWidget from '@/components/assistant/AssistantWidget';
import { auth } from '@/auth.js';
import './globals.css';

// FE-22: load the fonts the theme refers to
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const urdu = Noto_Nastaliq_Urdu({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-noto-urdu', display: 'swap' });

export const metadata = {
  title: { default: 'Kaamzone: Trusted work, close to home', template: '%s | Kaamzone' },
  description: 'Find verified workers and local job opportunities across Pakistan.',
};

export default async function RootLayout({ children }) {
  const session = await auth();
  const user = session?.user?.id ? { email: session.user.email, role: session.user.role } : null;

  return (
    <html lang="en" className={`${inter.variable} ${urdu.variable}`} suppressHydrationWarning>
      <body className="antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <Navbar user={user} />
        {children}
        <AssistantWidget />
        <Footer />
      </body>
    </html>
  );
}
