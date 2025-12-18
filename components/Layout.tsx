
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col items-center bg-[#fffafb]">
      <header className="w-full py-8 text-center no-print">
        <h1 className="text-5xl font-handwritten text-[#d81b60] mb-2 drop-shadow-sm">
          Aneczkowa Kolorowanka
        </h1>
        <p className="text-[#8d6e63] font-light text-lg italic">
          Zamień ulubione wspomnienia w pastelową magię...
        </p>
      </header>
      
      <main className="w-full max-w-5xl px-4 pb-20">
        {children}
      </main>

      <footer className="mt-auto py-6 text-sm text-[#f48fb1] font-light no-print">
        Stworzone z miłością dla Twojej Partnerki ♡
      </footer>
    </div>
  );
};

export default Layout;
