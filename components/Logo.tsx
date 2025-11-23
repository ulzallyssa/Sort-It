import React from 'react';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 512 512" className={className} xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="logo_bg_grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FACC15" />
        <stop offset="50%" stopColor="#D946EF" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
      <linearGradient id="logo_check_grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#D946EF" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="512" height="512" rx="128" fill="url(#logo_bg_grad)" />
    <rect x="64" y="64" width="384" height="384" rx="96" fill="white" />
    <path 
      d="M144 272L224 352L368 192" 
      fill="none" 
      stroke="url(#logo_check_grad)" 
      strokeWidth="48" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </svg>
);

export default Logo;