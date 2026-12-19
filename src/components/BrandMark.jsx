import React from 'react';

const BrandMark = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" role="img" aria-label="LeaveFlow">
    <rect width="48" height="48" rx="14" fill="#4e6cf1" />
    <path d="M15 18.5h18v16H15z" fill="none" stroke="white" strokeWidth="2.3" strokeLinejoin="round" />
    <path d="M19 14.5v7M29 14.5v7M15 23h18" stroke="white" strokeWidth="2.3" strokeLinecap="round" />
    <path d="m20 29 2.5 2.5 5.5-5.5" fill="none" stroke="#b9f1d8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default BrandMark;
