import React from 'react';
import { Separator } from "@/components/ui/separator";

const Footer: React.FC = () => (
  <footer className="w-full mt-12 bg-transparent">
    <Separator className="bg-[#313244]" />
    <div className="max-w-2xl mx-auto px-4 py-6">
      <p className="text-center text-xs text-[#a6adc8] font-sans">
        &copy; {new Date().getFullYear()} Antonino Incorvaia. Product data from Euronics, Amazon or other retailers. Affiliate commissions may apply.
      </p>
      <p className="text-center text-xs mt-2">
        <a href="/termini" className="underline text-[#a6adc8] hover:text-[#cdd6f4]">Termini di Servizio e Copyright</a>
      </p>
    </div>
  </footer>
);

export default Footer;
