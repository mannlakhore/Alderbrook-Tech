import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Alderbrook Institute of Technology — Campus Website & Portal',
  description:
    'Engineering and technology college website featuring a dynamic student portal, interactive event calendar, role-based faculty and staff login, rotating-code attendance tracker, real-time announcements, and department resources dashboard.',
  openGraph: {
    title: 'Alderbrook Institute of Technology',
    description:
      'Contemporary engineering campus website, student portal, automated attendance tracker, event calendar, and department operations dashboard.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Alderbrook Institute of Technology',
    description:
      'Engineering and technology college website, student portal, event calendar, and academic operations dashboard.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-white text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-950" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
