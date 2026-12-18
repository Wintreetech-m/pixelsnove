import React from 'react';
import './companyDetails.css';

export const SUPPORT_EMAIL = 'support@pixelsnove.com';

export default function CompanyDetails() {
  return <div className="company-details">
    <strong>VIREXONIX COP LTD</strong>
    <address>
      <span>International House, The McLaren Building</span>
      <span>46 The Priory Queensway</span>
      <span>Birmingham, B4 7LR</span>
      <span>United Kingdom</span>
      <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
    </address>
  </div>;
}
