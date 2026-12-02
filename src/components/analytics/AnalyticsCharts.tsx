import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { Task, StudySession, PlatformActivityEntry } from '@/types';
import { formatShortDate, shiftDateString, getTodayDateString } from '@/lib/utils';
import { BarChart3, Clock, Code2 } from 'lucide-react';

interface AnalyticsChartsProps {
  tasks: Task[];
  studySessions: StudySession[];
  platformActivities: PlatformActivityEntry[];
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  tasks,
  studySessions,
  platformActivities,
}) => {
  const todayStr = getTodayDateString();

  // Aggregate past 14 days task completion & study time
  const past14Days = Array.from({ length: 14 }, (_, i) => shiftDateString(todayStr, -(13 - i)));

  const trendData = past14Days.map((dateStr) => {
    const dayTasks = tasks.filter((t) => t.plan_date === dateStr);
    const completedTasks = dayTasks.filter((t) => t.is_completed).length;
    const dayStudy = studySessions
      .filter((s) => s.session_date === dateStr)
      .reduce((acc, s) => acc + s.duration_minutes, 0);

    return {
      date: formatShortDate(dateStr),
      rawDate: dateStr,
      planned: dayTasks.length,
      completed: completedTasks,
      studyHours: +(dayStudy / 60).toFixed(1),
    };
  });

  // Aggregate coding activity by platform
  const codingByPlatformMap = new Map<string, number>();
  for (const act of platformActivities) {
    const platName = act.platform?.name || 'Other';
    codingByPlatformMap.set(platName, (codingByPlatformMap.get(platName) || 0) + act.metric_value);
  }

  const codingPlatformData = Array.from(codingByPlatformMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  // Aggregate study by subject
  const studyBySubjectMap = new Map<string, number>();
  for (const s of studySessions) {
    const name = s.subject?.name || 'General Study';
    studyBySubjectMap.set(name, (studyBySubjectMap.get(name) || 0) + s.duration_minutes);
  }

  const studySubjectData = Array.from(studyBySubjectMap.entries()).map(([name, mins]) => ({
    name: name.length > 18 ? name.substring(0, 16) + '...' : name,
    hours: +(mins / 60).toFixed(1),
  }));

  return (
    <div className="space-y-6">
      {/* 14-Day Task Execution & Study Trend */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#E8CFA5]" />
            <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
              14-Day Execution Trajectory
            </h3>
          </div>
          <span className="text-xs font-mono text-[#A6A19B]">Tasks Completed vs Planned</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E8CFA5" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#DFA45D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#77716A" fontSize={11} tickLine={false} />
              <YAxis stroke="#77716A" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111111',
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: '#F5F2ED',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="planned"
                stroke="#77716A"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fill="none"
                name="Planned Tasks"
              />
              <Area
                type="monotone"
                dataKey="completed"
                stroke="#E8CFA5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#completedGrad)"
                name="Completed Tasks"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Grid: Study Distribution & Coding Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Study Hours by Subject */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#DFA45D]" />
              <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
                Study Time by Course (Hours)
              </h3>
            </div>
          </div>

          <div className="h-56 w-full">
            {studySubjectData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#77716A] italic">
                No study sessions logged yet. Use the focus timer to track deep work.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={studySubjectData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#77716A" fontSize={10} tickLine={false} />
                  <YAxis stroke="#77716A" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111111',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#F5F2ED',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" fill="#DFA45D" radius={[6, 6, 0, 0]} name="Hours" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>

        {/* Coding Activity by Platform */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-[#C98260]" />
              <h3 className="text-base font-semibold text-[#F5F2ED] tracking-tight">
                Coding Volume by Platform
              </h3>
            </div>
          </div>

          <div className="h-56 w-full">
            {codingPlatformData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#77716A] italic">
                No coding logs recorded yet. Record submissions from the Coding page.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={codingPlatformData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#77716A" fontSize={11} tickLine={false} />
                  <YAxis stroke="#77716A" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111111',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#F5F2ED',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" fill="#E8CFA5" radius={[6, 6, 0, 0]} name="Metric Total" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
