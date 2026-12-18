'use client';
import { useState } from 'react';
import PAKISTAN_DATA from '@/lib/data/pakistan-geography.json';

// One location picker for every form and filter (FE-05), backed by the same JSON file.
export default function LocationSelect({ defaults = {}, required = false, showTehsil = true, errors = {}, className = 'field', labelled = true, anyLabel }) {
  const [province, setProvince] = useState(defaults.province || '');
  const [district, setDistrict] = useState(defaults.district || '');
  const [tehsil, setTehsil] = useState(defaults.tehsil || '');
  const districts = province ? Object.keys(PAKISTAN_DATA[province] || {}) : [];
  const tehsils = province && district ? PAKISTAN_DATA[province]?.[district] || [] : [];
  const any = (word) => anyLabel ? `${anyLabel} ${word.toLowerCase()}` : `Select ${word.toLowerCase()}`;

  const field = (name, label, value, onChange, options, disabled) => (
    <div>
      {labelled && <label className="field-label" htmlFor={`loc-${name}`}>{label}{required ? ' *' : ''}</label>}
      <select aria-label={label} className={className} disabled={disabled} id={`loc-${name}`} name={name} onChange={(e) => onChange(e.target.value)} required={required && !disabled} value={value}>
        <option value="">{any(label)}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );

  return (
    <>
      {field('province', 'Province', province, (v) => { setProvince(v); setDistrict(''); setTehsil(''); }, Object.keys(PAKISTAN_DATA), false)}
      {field('district', 'District', district, (v) => { setDistrict(v); setTehsil(''); }, districts, !province)}
      {showTehsil && field('tehsil', 'Tehsil', tehsil, setTehsil, tehsils, !district)}
    </>
  );
}
