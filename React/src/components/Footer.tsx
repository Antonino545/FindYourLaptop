import React from 'react';
import { Separator } from "@/components/ui/separator";

const Footer: React.FC = () => (
  <footer className="w-full mt-12">
    <Separator />
    <div className="max-w-2xl mx-auto px-4 py-6">
      <p className="text-center text-xs text-muted-foreground font-sans">
        &copy; {new Date().getFullYear()} Antonino Incorvaia. Product data from Euronics, Amazon or other retailers. Affiliate commissions may apply.
      </p>
    </div>
  </footer>
);

export default Footer;
