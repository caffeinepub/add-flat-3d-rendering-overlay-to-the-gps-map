import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { InternetIdentityProvider } from './hooks/useInternetIdentity';
import Scanner from './pages/Scanner';

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <InternetIdentityProvider>
        <Scanner />
        <Toaster />
      </InternetIdentityProvider>
    </ThemeProvider>
  );
}
