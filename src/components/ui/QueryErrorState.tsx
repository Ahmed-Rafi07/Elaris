import React from 'react';
import { GlassCard } from './GlassCard';
import { Button } from './Button';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface QueryErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export const QueryErrorState: React.FC<QueryErrorStateProps> = ({
  title = 'Unable to load workspace data',
  message = 'Check your connection and retry to sync your records.',
  onRetry,
}) => {
  return (
    <GlassCard className="p-8 text-center flex flex-col items-center justify-center border-[#D98282]/30">
      <div className="w-11 h-11 rounded-2xl bg-[#D98282]/10 border border-[#D98282]/30 flex items-center justify-center text-[#D98282] mb-3">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#F5F5F5]">{title}</h3>
      <p className="text-xs text-[#A1A1A1] max-w-sm mt-1 leading-relaxed">{message}</p>
      {onRetry && (
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={onRetry}
          className="mt-4 text-xs"
        >
          Retry
        </Button>
      )}
    </GlassCard>
  );
};
