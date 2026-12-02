import React from 'react';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { Plus, Calendar, Timer, Code2, Bot, Sparkles, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { shiftDateString, getTodayDateString } from '@/lib/utils';

interface QuickActionsProps {
  onAddTask: () => void;
  onRecordCoding: () => void;
  onOpenAiPlanner?: () => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({ onAddTask, onRecordCoding, onOpenAiPlanner }) => {
  const navigate = useNavigate();
  const today = getTodayDateString();
  const tomorrow = shiftDateString(today, 1);

  return (
    <GlassCard className="p-4 sm:p-5">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none flex-wrap sm:flex-nowrap">
        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          onClick={onAddTask}
          className="text-xs whitespace-nowrap"
        >
          Add Task
        </Button>

        {onOpenAiPlanner && (
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Sparkles className="w-3.5 h-3.5 text-[#E8CFA5]" />}
            onClick={onOpenAiPlanner}
            className="text-xs whitespace-nowrap border-[#E8CFA5]/30 hover:border-[#E8CFA5]/50"
          >
            AI Daily Planner
          </Button>
        )}

        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Bot className="w-3.5 h-3.5 text-[#DFA45D]" />}
          onClick={() => navigate('/app/ai-coach')}
          className="text-xs whitespace-nowrap"
        >
          AI Coach Debrief
        </Button>

        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Timer className="w-3.5 h-3.5 text-[#C98260]" />}
          onClick={() => navigate('/app/focus')}
          className="text-xs whitespace-nowrap"
        >
          Focus Mode
        </Button>

        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Code2 className="w-3.5 h-3.5 text-[#CE918B]" />}
          onClick={onRecordCoding}
          className="text-xs whitespace-nowrap"
        >
          Record Coding
        </Button>

        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Calendar className="w-3.5 h-3.5" />}
          onClick={() => navigate(`/app/planner?date=${tomorrow}`)}
          className="text-xs whitespace-nowrap"
        >
          Plan Tomorrow
        </Button>

        <Button
          size="sm"
          variant="secondary"
          leftIcon={<BookOpen className="w-3.5 h-3.5" />}
          onClick={() => navigate('/app/journal')}
          className="text-xs whitespace-nowrap"
        >
          Reflection
        </Button>
      </div>
    </GlassCard>
  );
};
