import * as React from "react";
import { useState } from "react";
import { format, formatISO } from "date-fns";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";

interface DatePickerProps {
  value: string | null;
  onChange: (isoString: string | null) => void;
}

export const DatePicker: React.FC<DatePickerProps> = ({ value, onChange }) => {
  const [date, setDate] = useState<Date | undefined>(
    value ? new Date(value) : undefined
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start text-left">
          {date ? format(date, "d MMM yyyy") : "Preorder close date"}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-2">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => {
            setDate(d ?? undefined);
            onChange(d ? formatISO(d) : null);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
