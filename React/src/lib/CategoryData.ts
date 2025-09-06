import { Briefcase, PenTool, Gamepad2, Monitor, Book, Plane, UserSquare, Building2 } from 'lucide-react';

export interface Category {
    id: string;
    titleKey: string;
    descriptionKey: string;
    icon: any;
    color: string;
    emoji: string;
}

export class CategoryData {
    static categories: Category[] = [
        {
            id: 'Workstation',
            titleKey: 'category_workstation_title',
            descriptionKey: 'category_workstation_desc',
            icon: Briefcase,
            color: 'from-blue-800 to-gray-600',
            emoji: '💼'
        },
        {
            id: 'Creative',
            titleKey: 'category_creative_title',
            descriptionKey: 'category_creative_desc',
            icon: PenTool,
            color: 'from-orange-500 to-pink-500',
            emoji: '🎨'
        },
        {
            id: 'Travel',
            titleKey: 'category_travel_title',
            descriptionKey: 'category_travel_desc',
            icon: Plane,
            color: 'from-teal-400 to-blue-400',
            emoji: '✈️'
        },
        {
            id: 'Education',
            titleKey: 'category_education_title',
            descriptionKey: 'category_education_desc',
            icon: Book,
            color: 'from-green-400 to-blue-400',
            emoji: '📚'
        },
        {
            id: 'Gaming',
            titleKey: 'category_gaming_title',
            descriptionKey: 'category_gaming_desc',
            icon: Gamepad2,
            color: 'from-purple-500 to-pink-500',
            emoji: '🎮'
        },
        {
            id: 'Everyday',
            titleKey: 'category_everyday_title',
            descriptionKey: 'category_everyday_desc',
            icon: Monitor,
            color: 'from-gray-400 to-blue-400',
            emoji: '💻'
        },
        {
            id: 'Professional',
            titleKey: 'category_professional_title',
            descriptionKey: 'category_professional_desc',
            icon: UserSquare,
            color: 'from-blue-400 to-gray-400',
            emoji: '🧑‍💼'
        },
        {
            id: 'Office',
            titleKey: 'category_business_title',
            descriptionKey: 'category_business_desc',
            icon: Building2,
            color: 'from-gray-800 to-blue-800',
            emoji: '🏢'
        }
    ];
}
