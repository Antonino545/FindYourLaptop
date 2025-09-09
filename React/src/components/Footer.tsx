import React from 'react';
import { Separator } from "@/components/ui/separator";

interface FooterProps {
  onShowTerms?: () => void;
}

const Footer: React.FC<FooterProps> = ({ onShowTerms }) => (
  <footer className="w-full mt-12 bg-transparent">
    <Separator className="bg-[#313244]" />
    <div className="max-w-2xl mx-auto px-4 py-6">
      <p className="text-center text-xs text-[#a6adc8] font-sans">
        &copy; {new Date().getFullYear()} Antonino Incorvaia. Product data from Euronics, Amazon or other retailers. Affiliate commissions may apply.
      </p>
      <p className="text-center text-xs mt-2">
        <button
          type="button"
          className="underline text-[#a6adc8] hover:text-[#cdd6f4] bg-transparent border-none cursor-pointer p-0 font-inherit"
          onClick={onShowTerms}
        >
          Termini di Servizio e Copyright
        </button>
      </p>
    </div>
  </footer>
);

export default Footer;
