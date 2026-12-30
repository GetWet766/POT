"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
export function Suggest({
  label,
  value,
  options,
  change,
  required = false,
}: {
  label: string;
  value: string;
  options: string[];
  change: (v: string) => void;
  required?: boolean;
}) {
  const [open, show] = useState(false),
    [active, set] = useState(-1);
  const items = options
    .filter((x) => x.toLowerCase().includes(value.toLowerCase().trim()))
    .slice(0, 35);
  return (
    <div
      className="suggest"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <label>
        {label}
        <span>
          <input
            required={required}
            autoComplete="off"
            placeholder="Выберите или введите"
            value={value}
            onChange={(e) => {
              change(e.target.value);
              show(true);
              set(-1);
            }}
            onFocus={() => show(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                show(true);
                set(
                  Math.max(
                    0,
                    Math.min(
                      items.length - 1,
                      active + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  ),
                );
              }
              if (open && e.key === "Escape") {
                e.preventDefault();
                show(false);
              }
              if (open && e.key === "Enter" && items[active]) {
                e.preventDefault();
                change(items[active]);
                show(false);
              }
            }}
          />
          <ChevronDown />
        </span>
      </label>
      {open && items.length > 0 && (
        <div className="choices">
          {items.map((t, i) => (
            <button
              type="button"
              className={i === active ? "chosen" : ""}
              key={t}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                change(t);
                show(false);
                set(-1);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
