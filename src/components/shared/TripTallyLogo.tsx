"use client";

import React from "react";

/**
 * Crisp scalable TripTally Logo Mark (stylized T + road arc + verified check badge)
 * Styled in Deep Ocean Navy (#1B4965), Teal (#62B6CB), Carolina Blue (#5FA8D3), Mint (#BEE9E8), Ice Blue (#CAE9FF).
 */
export function TripTallyLogo({
  size = 40,
  showWordmark = true,
  subtitle,
  forceLightText = false,
}: {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  forceLightText?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 rounded-xl shadow-[0_6px_18px_-4px_rgba(27,73,101,0.35)]"
        aria-label="TripTally Logo"
      >
        <defs>
          <linearGradient id="tt-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#123347" />
            <stop offset="55%" stopColor="#1B4965" />
            <stop offset="100%" stopColor="#2B678C" />
          </linearGradient>
          <linearGradient id="tt-accent" x1="10" y1="10" x2="56" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#CAE9FF" />
            <stop offset="55%" stopColor="#BEE9E8" />
            <stop offset="100%" stopColor="#62B6CB" />
          </linearGradient>
          <linearGradient id="tt-check" x1="36" y1="36" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BEE9E8" />
            <stop offset="100%" stopColor="#62B6CB" />
          </linearGradient>
        </defs>

        <rect width="64" height="64" rx="16" fill="url(#tt-bg)" />
        <rect
          x="1"
          y="1"
          width="62"
          height="62"
          rx="15"
          stroke="url(#tt-accent)"
          strokeOpacity="0.48"
          strokeWidth="1.5"
        />

        {/* Stylized Ribbon "T" */}
        <path
          d="M14 19C14 15.6863 16.6863 13 20 13H47C48.6569 13 50 14.3431 50 16C50 19.3137 47.3137 22 44 22H35.5L30.5 47.5C30.1 49.5 28.4 51 26.3 51H21.5C19.8 51 18.6 49.4 18.9 47.7L24 22H17C15.3431 22 14 20.6569 14 19Z"
          fill="url(#tt-accent)"
        />

        {/* Sweeping Highway / Route Curve */}
        <path
          d="M10 40.5C21 36 37 31 54 27.5"
          stroke="#CAE9FF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.92"
        />
        <path
          d="M14 44.5C24 40.5 38 36 52 32.5"
          stroke="#62B6CB"
          strokeWidth="1.5"
          strokeDasharray="3.5 3.5"
          strokeLinecap="round"
        />

        {/* Verified Approval Badge */}
        <circle cx="46.5" cy="46.5" r="10.5" fill="url(#tt-check)" stroke="#1B4965" strokeWidth="2" />
        <path
          d="M42.2 46.6L45.1 49.5L51.2 43.4"
          stroke="#1B4965"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-0.5">
            <span
              className={`font-extrabold text-base tracking-tight ${
                forceLightText ? "text-[#CAE9FF]" : "tt-brand-white"
              }`}
            >
              Trip
            </span>
            <span
              className={`font-extrabold text-base tracking-tight ${
                forceLightText ? "text-[#62B6CB]" : "text-gradient-brand"
              }`}
            >
              Tally
            </span>
          </div>
          {subtitle && (
            <p className="text-[10.5px] font-medium text-[#62B6CB] truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
}
