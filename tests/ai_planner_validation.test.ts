import { describe, it, expect } from 'vitest';
import { validateAndFormatTime } from '@/components/planner/AIDailyPlannerModal';

describe('AI Daily Planner Time & Date Validation', () => {
  it('validates and formats valid HH:mm times into PostgreSQL TIME format', () => {
    const res1 = validateAndFormatTime('09:30');
    expect(res1.isValid).toBe(true);
    expect(res1.normalized).toBe('09:30:00');

    const res2 = validateAndFormatTime('16:45');
    expect(res2.isValid).toBe(true);
    expect(res2.normalized).toBe('16:45:00');

    const res3 = validateAndFormatTime('00:00');
    expect(res3.isValid).toBe(true);
    expect(res3.normalized).toBe('00:00:00');

    const res4 = validateAndFormatTime('23:59');
    expect(res4.isValid).toBe(true);
    expect(res4.normalized).toBe('23:59:00');
  });

  it('allows empty or missing times for unscheduled tasks without inventing times', () => {
    const resEmpty = validateAndFormatTime('');
    expect(resEmpty.isValid).toBe(true);
    expect(resEmpty.normalized).toBeUndefined();

    const resWhitespace = validateAndFormatTime('   ');
    expect(resWhitespace.isValid).toBe(true);
    expect(resWhitespace.normalized).toBeUndefined();

    const resUndefined = validateAndFormatTime(undefined);
    expect(resUndefined.isValid).toBe(true);
    expect(resUndefined.normalized).toBeUndefined();
  });

  it('strictly rejects out of range minutes (e.g. 18:75) and reports clear error message', () => {
    const resOutOfRangeMinute = validateAndFormatTime('18:75');
    expect(resOutOfRangeMinute.isValid).toBe(false);
    expect(resOutOfRangeMinute.normalized).toBeUndefined();
    expect(resOutOfRangeMinute.error).toContain('Minute "75" is out of range');

    const resMinute60 = validateAndFormatTime('12:60');
    expect(resMinute60.isValid).toBe(false);
    expect(resMinute60.error).toContain('Minute "60" is out of range');
  });

  it('strictly rejects out of range hours (e.g. 25:00) and reports clear error message', () => {
    const resOutOfRangeHour = validateAndFormatTime('25:00');
    expect(resOutOfRangeHour.isValid).toBe(false);
    expect(resOutOfRangeHour.normalized).toBeUndefined();
    expect(resOutOfRangeHour.error).toContain('Hour "25" is out of range');

    const resHour24 = validateAndFormatTime('24:00');
    expect(resHour24.isValid).toBe(false);
    expect(resHour24.error).toContain('Hour "24" is out of range');
  });

  it('strictly rejects malformed non-time strings', () => {
    const res1 = validateAndFormatTime('not-a-time');
    expect(res1.isValid).toBe(false);
    expect(res1.error).toContain('Invalid time format');

    const res2 = validateAndFormatTime('12-30');
    expect(res2.isValid).toBe(false);
    expect(res2.error).toContain('Invalid time format');
  });
});
