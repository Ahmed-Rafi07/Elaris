import React from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { formatFriendlyDate, shiftDateString, getTodayDateString } from '@/lib/utils';
import { Button } from '@/ui/Button';

interface DatePickerNavProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  timezone?: string;
}

export const DatePickerNav: React.FC<DatePickerNavProps> = ({
  selectedDate,
  onDateChange,
  timezone,
}) => {
  const todayStr = getTodayDateString(timezone);
  const isSelectedToday = selectedDate === todayStr;

  const handlePrevDay = () => {
    onDateChange(shiftDateString(selectedDate, -1));
  };

  const handleNextDay = () => {
    onDateChange(shiftDateString(selectedDate, 1));
  };

  const handleJumpToday = () => {
    onDateChange(todayStr);
  };

  return (
    <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md flex-wrap">
      {/* Date navigation controls */}
      <div className="flex items-center gap-1.5">
        <Button
          size="icon"
          variant="ghost"
          onClick={handlePrevDay}
          title="Previous day"
          aria-label="Previous day"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>

        <Button
          size="sm"
          variant={isSelectedToday ? 'primary' : 'secondary'}
          onClick={handleJumpToday}
          className="text-xs"
        >
          Today
        </Button>

        <Button
          size="icon"
          variant="ghost"
          onClick={handleNextDay}
          title="Next day"
          aria-label="Next day"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Date label & quick picker input */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-[#A3E635]" />
          <span className="text-sm font-semibold text-white tracking-tight">
            {formatFriendlyDate(selectedDate)}
          </span>
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => e.target.value && onDateChange(e.target.value)}
          className="bg-white/[0.05] border border-white/10 text-neutral-300 text-xs px-2 py-1 rounded-lg outline-none focus:border-[#A3E635]/50 transition-colors"
          title="Jump to date"
          aria-label="Jump to date"
        />
      </div>
    </div>
  );
};
