import React, { useState } from 'react';
import { AntiBotCaptcha } from './components/AntiBotCaptcha';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [redirecting, setRedirecting] = useState(false);

  const handleSuccess = () => {
    // Allows testing locally where 'window.location.search' will contain '?redirect=URL'
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get('redirect');
    if (redirectUrl) {
      setRedirecting(true);
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 1500);
    }
  };

  return (
    <div className="flex flex-col mx-auto w-full max-w-4xl min-h-screen bg-[#FDFBF7] font-sans selection:bg-transparent touch-none p-6 sm:p-12 text-[#4A4A3A]">
      <header className="w-full flex justify-between items-start">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest font-sans font-semibold opacity-60">Security Terminal</span>
          <h1 className="text-4xl font-serif mt-2">Anti-Bot Verification</h1>
        </div>
      </header>

      <main className="relative flex flex-col items-center justify-center flex-grow py-12">
        <AnimatePresence mode="wait">
          {redirecting ? (
            <motion.div
              key="redirecting"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-2xl font-serif text-[#4A6040]"
            >
              Redirecting...
            </motion.div>
          ) : (
            <motion.div
              key="captcha"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <AntiBotCaptcha onSuccess={handleSuccess} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="w-full flex justify-between items-center border-t border-[#E8E2D0] pt-6 pb-2">
        <button className="text-xs uppercase tracking-widest font-sans font-bold hover:text-[#5A5A40] transition-colors">Emergency Call</button>
        <div className="flex space-x-6 sm:space-x-8">
          <button className="text-xs uppercase tracking-widest font-sans font-bold hover:text-[#5A5A40] transition-colors">Report Issue</button>
        </div>
      </footer>
    </div>
  );
}
