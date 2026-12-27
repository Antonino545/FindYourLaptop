import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from './button';

const scrollToTop = () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
};

const ScrollToTop: React.FC = () => {
    const [isVisible, setIsVisible] = useState(false);

    // Show button when page is scrolled down past 400px
    const toggleVisibility = () => {
        if (window.scrollY > 400) {
            setIsVisible(true);
        } else {
            setIsVisible(false);
        }
    };

    // Set the scroll event listener
    useEffect(() => {
        window.addEventListener('scroll', toggleVisibility, { passive: true });
        return () => {
            window.removeEventListener('scroll', toggleVisibility);
        };
    }, []);

    if (!isVisible) return null;

    return (
        // Sits above the comparison bar
        <Button
            variant="outline"
            size="icon"
            onClick={scrollToTop}
            className="fixed right-4 bottom-32 z-30 bg-card sm:right-6 sm:bottom-24"
            aria-label="Scroll to top"
        >
            <ArrowUp />
        </Button>
    );
};

export default ScrollToTop;
