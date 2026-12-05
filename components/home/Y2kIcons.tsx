"use client";

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function IconSpark({ size = 14, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 1.5 14.7 9.3 22.5 12l-7.8 2.7L12 22.5l-2.7-7.8L1.5 12l7.8-2.7L12 1.5Z" />
    </svg>
  );
}

export function IconVolumeOn({ size = 15, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.22" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

export function IconVolumeOff({ size = 15, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" fillOpacity="0.14" />
      <path d="m22 9-6 6" />
      <path d="m16 9 6 6" />
    </svg>
  );
}

export function IconFolder({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M2.5 6.5A2 2 0 0 1 4.5 4.5h4.7l2 2.2h8.3a2 2 0 0 1 2 2v9.8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-12Z" fill="#78d9ff" stroke="#ffffff" strokeWidth="1.5" />
      <path d="M3.5 9.5h17v8a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-8Z" fill="#1b8aff" fillOpacity="0.85" />
      <path d="M5 11.2h14" stroke="#d8f5ff" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconDisc({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9.5" fill="#d9f2ff" stroke="#ffffff" strokeWidth="1.5" />
      <path d="M12 2.5A9.5 9.5 0 0 1 21.5 12L12 12Z" fill="#63d8ff" fillOpacity="0.7" />
      <path d="M12 21.5A9.5 9.5 0 0 1 2.5 12L12 12Z" fill="#8fa8ff" fillOpacity="0.6" />
      <circle cx="12" cy="12" r="3.2" fill="#0a4da8" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="1.2" fill="#ffffff" />
    </svg>
  );
}

export function IconBolt({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M13.5 2.5 4.5 13.5h6.5L9.8 21.5l9.7-11.2h-6.6l.6-7.8Z" fill="#7be8ff" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function IconPhone({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="6.5" y="2.5" width="11" height="19" rx="3" fill="#2c97ff" stroke="#ffffff" strokeWidth="1.5" />
      <rect x="8.8" y="5.2" width="6.4" height="5.5" rx="1" fill="#9cf3ff" />
      <circle cx="9.6" cy="13.8" r="0.9" fill="#ffffff" />
      <circle cx="12" cy="13.8" r="0.9" fill="#ffffff" />
      <circle cx="14.4" cy="13.8" r="0.9" fill="#ffffff" />
      <circle cx="9.6" cy="16.4" r="0.9" fill="#ffffff" />
      <circle cx="12" cy="16.4" r="0.9" fill="#ffffff" />
      <circle cx="14.4" cy="16.4" r="0.9" fill="#ffffff" />
    </svg>
  );
}

export function IconEqualizer({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3" y="4" width="18" height="16" rx="3" fill="#0d4fa8" stroke="#ffffff" strokeWidth="1.5" />
      <rect x="6.2" y="11" width="2.4" height="6" rx="0.8" fill="#7bf0ff" />
      <rect x="10.8" y="7" width="2.4" height="10" rx="0.8" fill="#ffffff" />
      <rect x="15.4" y="9.5" width="2.4" height="7.5" rx="0.8" fill="#5ce1ff" />
    </svg>
  );
}

export function IconExpand({ size = 14, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="m21 3-7 7" />
      <path d="m3 21 7-7" />
    </svg>
  );
}

export function IconRefresh({ size = 13, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export function IconPlay({ size = 12, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6 4.5 20 12 6 19.5V4.5Z" />
    </svg>
  );
}

export function IconPause({ size = 12, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <rect x="5" y="4" width="5" height="16" rx="1.2" />
      <rect x="14" y="4" width="5" height="16" rx="1.2" />
    </svg>
  );
}

export function IconMonitor({ size = 14, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="3" y="4" width="18" height="13" rx="2.5" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  );
}

export function IconGlobe({ size = 15, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3.5 12h17" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18 13.5 13.5 0 0 1 0-18Z" />
    </svg>
  );
}

export function IconArrowDown({ size = 13, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}
