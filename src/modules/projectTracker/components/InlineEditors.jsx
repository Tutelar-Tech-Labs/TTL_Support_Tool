// Small inline-editable cells used throughout the tracker. Every field saves on
// blur/change individually — there is no form-level "Save" button and nothing is
// required, matching the "no mandatory fields, save incomplete info" requirement.

import { useState, useEffect } from "react";

const baseInputClasses =
  "w-full bg-transparent text-sm text-gray-800 dark:text-slate-200 px-1.5 py-1 rounded " +
  "border border-transparent hover:border-gray-300 dark:hover:border-slate-600 " +
  "focus:border-primary-500 focus:bg-white dark:focus:bg-servicenow-dark focus:outline-none transition-colors";

export function InlineText({ value, onSave, placeholder = "—" }) {
  const [val, setVal] = useState(value || "");
  useEffect(() => setVal(value || ""), [value]);
  return (
    <input
      type="text"
      className={baseInputClasses}
      value={val}
      placeholder={placeholder}
      onChange={(e) => setVal(e.target.value)}
      onBlur={() => {
        if (val !== (value || "")) onSave(val);
      }}
    />
  );
}

export function InlineTextArea({ value, onSave, placeholder = "—", rows = 2 }) {
  const [val, setVal] = useState(value || "");
  useEffect(() => setVal(value || ""), [value]);
  return (
    <textarea
      className={`${baseInputClasses} resize-y`}
      rows={rows}
      value={val}
      placeholder={placeholder}
      onChange={(e) => setVal(e.target.value)}
      onBlur={() => {
        if (val !== (value || "")) onSave(val);
      }}
    />
  );
}

export function InlineDate({ value, onSave }) {
  return (
    <input
      type="date"
      className={baseInputClasses}
      value={value || ""}
      onChange={(e) => onSave(e.target.value)}
    />
  );
}

export function InlineNumber({ value, onSave, placeholder = "—" }) {
  const [val, setVal] = useState(value ?? "");
  useEffect(() => setVal(value ?? ""), [value]);
  return (
    <input
      type="number"
      min="0"
      className={baseInputClasses}
      value={val}
      placeholder={placeholder}
      onChange={(e) => setVal(e.target.value)}
      onBlur={() => {
        const next = val === "" ? null : Number(val);
        if (next !== (value ?? null)) onSave(next);
      }}
    />
  );
}

export function InlineSelect({ value, options, onSave }) {
  return (
    <select
      className={`${baseInputClasses} cursor-pointer`}
      value={value || options[0]}
      onChange={(e) => onSave(e.target.value)}
    >
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

export function InlineUserSelect({ value, employees, onSave, placeholder = "Unassigned" }) {
  return (
    <select
      className={`${baseInputClasses} cursor-pointer`}
      value={value || ""}
      onChange={(e) => onSave(e.target.value || null)}
    >
      <option value="">{placeholder}</option>
      {employees.map((e) => (
        <option key={e.id} value={e.id}>{e.name}</option>
      ))}
    </select>
  );
}
