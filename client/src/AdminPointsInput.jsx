import React, { useId } from 'react';
import { Minus, Plus } from 'lucide-react';

export default function AdminPointsInput({ label, name, value, onChange, min = 0, max = Number.MAX_SAFE_INTEGER, disabled = false }) {
  const id = useId();
  const number = Number(value);
  const canDecrease = !disabled && value !== '' && number > min;
  const canIncrease = !disabled && number < max;

  function adjust(delta) {
    const next = value === '' ? min : Math.trunc(number) + delta;
    onChange(String(Math.min(max, Math.max(min, next))));
  }

  return <div className="admin-field">
    <label htmlFor={id}>{label}</label>
    <div className="admin-number">
      <button type="button" aria-label={`Decrease ${label}`} disabled={!canDecrease} onClick={() => adjust(-1)}><Minus size={17} aria-hidden="true" /></button>
      <input id={id} name={name} type="number" inputMode="numeric" min={min} max={max} step={1} value={value}
        onChange={event => onChange(event.target.value)} disabled={disabled} required />
      <span className="admin-number-unit" aria-hidden="true">pts</span>
      <button type="button" aria-label={`Increase ${label}`} disabled={!canIncrease} onClick={() => adjust(1)}><Plus size={17} aria-hidden="true" /></button>
    </div>
  </div>;
}
