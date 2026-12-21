import '../carthage.css';
import '../styles.css';
import Shell from '../Shell.jsx';

export const metadata = {
  title: 'FIORA — Plantes & compositions',
  description: "Compose ta plante et ton pot, découvre nos prix et les fiches d'entretien. FIORA — Green Carthage by Elyes.",
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'FIORA', statusBarStyle: 'default' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#175796' };

// Avant l'affichage : mode sombre et sens de lecture choisis par le visiteur (évite un éclair blanc).
const EARLY = `try{var h=document.documentElement,s=localStorage;if(s.getItem('fiora-theme')==='dark')h.dataset.theme='dark';if(s.getItem('fiora-lang')==='ar'){h.lang='ar';h.dir='rtl'}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=El+Messiri:wght@500..700&display=swap" rel="stylesheet" />
      </head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
