'use client';
import React, { memo } from 'react';
import { Play, Code, Blocks, Rocket } from 'lucide-react';

interface PlatformIconProps {
    platform: string;
    className?: string;
}

const PlatformIcon = memo(({ platform, className = 'w-5 h-5' }: PlatformIconProps) => {
    const icons: Record<string, React.ComponentType<{ className?: string }>> = {
        'Code.org': Code,
        'Scratch': Blocks,
        'Replit': Play,
        'Python': Code,
        'JavaScript': Code,
        'HTML/CSS': Code,
        'Unity': Rocket,
    };

    const Icon = icons[platform] ?? Code;
    return <Icon className={className} />;
});

PlatformIcon.displayName = 'PlatformIcon';

export default PlatformIcon;