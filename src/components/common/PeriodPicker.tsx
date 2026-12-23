import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Period } from "@/lib/finance";
import { MONTHS } from "@/lib/formatters";

interface PeriodPickerProps {
  period: Period;
  years: number[];
  onChange: (period: Period) => void;
}

export function PeriodPicker({ period, years, onChange }: PeriodPickerProps) {
  return (
    <div className="flex w-full gap-2 sm:w-auto">
      <Select
        value={period.month === null ? "all" : String(period.month)}
        onValueChange={(value) => onChange({ ...period, month: value === "all" ? null : Number(value) })}
      >
        <SelectTrigger className="flex-1 bg-card sm:w-[9.5rem] sm:flex-none" aria-label="Mês">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Ano inteiro</SelectItem>
          {MONTHS.map((name, month) => (
            <SelectItem key={name} value={String(month)}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={String(period.year)} onValueChange={(value) => onChange({ ...period, year: Number(value) })}>
        <SelectTrigger className="w-28 bg-card sm:w-24" aria-label="Ano">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((year) => (
            <SelectItem key={year} value={String(year)}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
