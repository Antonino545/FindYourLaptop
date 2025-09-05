import { Briefcase, PenTool, Gamepad2, Monitor, Book, Plane, UserSquare, Building2 } from 'lucide-react';

export interface Category {
    id: string;
    title: string;
    description: string;
    icon: any;
    color: string;
    emoji: string;
}

export class CategoryData {
    static categories: Category[] = [
        {
            id: 'Workstation',
            title: 'Workstation',
            description: 'Alte prestazioni',
            icon: Briefcase,
            color: 'from-blue-800 to-gray-600',
            emoji: '💼'
        },
        {
            id: 'Creative',
            title: 'Creativo',
            description: 'Grafica, video, design',
            icon: PenTool,
            color: 'from-orange-500 to-pink-500',
            emoji: '🎨'
        },
        {
            id: 'Travel',
            title: 'Viaggio',
            description: 'Portabilità e autonomia',
            icon: Plane,
            color: 'from-teal-400 to-blue-400',
            emoji: '✈️'
        },
        {
            id: 'Education',
            title: 'Studio',
            description: 'Per studenti',
            icon: Book,
            color: 'from-green-500 to-teal-500',
            emoji: '📚'
        },
        {
            id: 'Everyday',
            title: 'Quotidiano',
            description: 'Uso di tutti i giorni',
            icon: Monitor,
            color: 'from-gray-400 to-blue-400',
            emoji: '💻'
        },
        {
            id: 'Gaming',
            title: 'Gaming',
            description: 'Videogiochi',
            icon: Gamepad2,
            color: 'from-purple-500 to-pink-500',
            emoji: '🎮'
        },
        {
            id: 'Professional',
            title: 'Professionale',
            description: "Lavoro d'ufficio",
            icon: UserSquare,
            color: 'from-cyan-500 to-blue-500',
            emoji: '🧑‍💼'
        },
        {
            id: 'Business',
            title: 'Business',
            description: 'Produttività aziendale',
            icon: Building2,
            color: 'from-indigo-500 to-blue-700',
            emoji: '🏢'
        }
    ];
}

