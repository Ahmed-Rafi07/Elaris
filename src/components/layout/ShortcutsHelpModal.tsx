import React from 'react';
import { Modal } from '@/ui/Modal';
import { Keyboard } from 'lucide-react';

export const ShortcutsHelpModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const shortcuts = [
    { key: 'N', description: 'Quick-add new task for today' },
    { key: '/ or ⌘K', description: 'Open universal search dialog' },
    { key: '?', description: 'Open keyboard shortcuts reference' },
    { key: 'G then D', description: 'Navigate to Dashboard' },
    { key: 'G then T', description: 'Navigate to My Day' },
    { key: 'G then P', description: 'Navigate to Daily Planner' },
    { key: 'G then C', description: 'Navigate to Coding Platform Tracker' },
    { key: 'G then S', description: 'Navigate to Study Room' },
    { key: 'G then A', description: 'Navigate to Analytics' },
    { key: 'Esc', description: 'Close any active dialog or modal' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Keyboard Shortcuts" maxWidth="md">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-[#A1A1A1]">
          <Keyboard className="w-4 h-4 text-[#238636]" />
          <span>Press these keys anytime outside of text input fields:</span>
        </div>

        <div className="divide-y divide-[#292929]">
          {shortcuts.map((s) => (
            <div key={s.key} className="flex items-center justify-between py-2.5">
              <span className="text-sm text-[#F5F5F5]">{s.description}</span>
              <kbd className="px-2.5 py-1 text-xs font-mono font-semibold text-[#F5F5F5] bg-[#101010] border border-[#292929] rounded-md shadow-sm">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
