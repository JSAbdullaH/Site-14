import { useRef, useState } from "react";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Called once all digits are in, e.g. to submit the form. */
  onComplete?: (value: string) => void;
  error?: string;
  length?: number;
  autoFocus?: boolean;
  disabled?: boolean;
};

export default function CodeInput({
  id,
  label,
  value,
  onChange,
  onComplete,
  error,
  length = 6,
  autoFocus,
  disabled,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const digits = value.slice(0, length).split("");
  const active = Math.min(digits.length, length - 1);

  function update(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, length);
    onChange(next);
    if (next.length === length && next !== value) onComplete?.(next);
  }

  const errorId = `${id}-error`;

  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="relative" onClick={() => inputRef.current?.focus()}>
        <div className="flex justify-between gap-2" aria-hidden="true">
          {Array.from({ length }, (_, i) => {
            const isActive = focused && i === active && !disabled;
            return (
              <div
                key={i}
                className={`flex h-12 flex-1 items-center justify-center rounded-lg border text-xl font-semibold tabular-nums transition-colors sm:h-14 ${
                  error
                    ? "border-destructive"
                    : isActive
                      ? "border-ring ring-[3px] ring-ring/50"
                      : digits[i]
                        ? "border-foreground/30"
                        : "border-input"
                } ${disabled ? "opacity-50" : ""}`}
              >
                {digits[i] ?? (isActive ? <span className="h-6 w-px animate-pulse bg-foreground" /> : null)}
              </div>
            );
          })}
        </div>
        <input
          ref={inputRef}
          id={id}
          name={id}
          value={value}
          onChange={(e) => update(e.target.value)}
          onFocus={(e) => {
            setFocused(true);
            const end = e.target.value.length;
            e.target.setSelectionRange(end, end);
          }}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          maxLength={length}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
