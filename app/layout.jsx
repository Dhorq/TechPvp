import { JetBrains_Mono, Onest } from 'next/font/google';
import './globals.css';

const sans = Onest({ subsets: ['latin'], variable: '--sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--mono' });

export const metadata = {
  title: 'TechPVP',
  description: 'Adu pengetahuan teknologi untuk 2 sampai 6 pemain.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
