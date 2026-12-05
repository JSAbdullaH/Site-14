import type { ReactNode } from "react";
import { cn } from "cn";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type SelectOption = { value: string; label: ReactNode; disabled?: boolean };
export type SelectOptionGroup = { label: ReactNode; options: SelectOption[] };

type Props = {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectOptionGroup[];
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
};

export default function AppSelect({
  id,
  value,
  onValueChange,
  options = [],
  groups = [],
  disabled,
  invalid,
  className,
  "aria-label": ariaLabel,
}: Props) {
  const items = [...options, ...groups.flatMap((g) => g.options)].map((o) => ({ value: o.value, label: o.label }));

  return (
    <Select
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(next) => onValueChange(next == null ? "" : String(next))}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn("h-9 w-full", className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" className="p-1">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={o.disabled} className="py-1.5 ps-2">
            {o.label}
          </SelectItem>
        ))}
        {groups.map((g, i) =>
          g.options.length ? (
            <SelectGroup key={i}>
              <SelectLabel>{g.label}</SelectLabel>
              {g.options.map((o) => (
                <SelectItem key={o.value} value={o.value} disabled={o.disabled} className="py-1.5 ps-2">
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ) : null,
        )}
      </SelectContent>
    </Select>
  );
}
