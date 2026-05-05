import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';

export const metadata: Metadata = {
  title: 'Aneesh Dwarsala — Golf Swing AI',
  description: 'Portfolio of Aneesh Dwarsala — AI researcher, golf enthusiast, and creator of Golf Swing AI.',
  keywords: ['Golf Swing AI', 'Aneesh Dwarsala', 'machine learning', 'computer vision', 'golf coaching'],
  openGraph: {
    title: 'Aneesh Dwarsala — Golf Swing AI',
    description: 'AI-powered golf coaching by Aneesh Dwarsala',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-body bg-cream text-fairway antialiased">
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
