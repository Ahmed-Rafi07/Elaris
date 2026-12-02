import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ReflectionEditor } from '@/components/journal/ReflectionEditor';
import { DatePickerNav } from '@/components/planner/DatePickerNav';
import { getTodayDateString } from '@/lib/utils';

export const JournalPage: React.FC = () => {
  const { profile } = useAuth();
  const todayStr = getTodayDateString(profile?.timezone);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
          Daily Journal & Reflection
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 mt-1">
          Capture key insights, lessons, and victories. Keep private records of your mental models and challenges.
        </p>
      </div>

      <DatePickerNav
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        timezone={profile?.timezone}
      />

      <ReflectionEditor date={selectedDate} />
    </div>
  );
};
