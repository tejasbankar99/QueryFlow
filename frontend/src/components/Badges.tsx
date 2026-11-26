import React from 'react';
import { TicketPriority, TicketStatus } from '../types';

const STATUS_STYLES: Record<TicketStatus, string> = {
  OPEN: 'bg-sky-100 text-sky-800 border-sky-200',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  WAITING_ON_CUSTOMER: 'bg-amber-100 text-amber-800 border-amber-200',
  ESCALATED: 'bg-rose-100 text-rose-800 border-rose-200',
  RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-200 text-slate-700 border-slate-300',
};

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-blue-100 text-blue-800 border-blue-200',
  HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
  URGENT: 'bg-red-100 text-red-800 border-red-200 font-semibold',
};

export const StatusBadge: React.FC<{ status: TicketStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[status]}`}>
    {status.replace(/_/g, ' ')}
  </span>
);

export const PriorityBadge: React.FC<{ priority: TicketPriority }> = ({ priority }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${PRIORITY_STYLES[priority]}`}>
    {priority}
  </span>
);

export const SlaBadge: React.FC<{ dueAt?: string | null; breached: boolean; status: TicketStatus }> = ({
  dueAt,
  breached,
  status,
}) => {
  if (status === 'RESOLVED' || status === 'CLOSED') {
    return <span className="text-xs text-emerald-600 font-medium">Completed</span>;
  }
  if (breached) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-600 text-white">
        SLA Breached
      </span>
    );
  }
  if (!dueAt) return <span className="text-xs text-slate-400">—</span>;
  const diffMin = Math.round((new Date(dueAt).getTime() - Date.now()) / 60000);
  if (diffMin <= 0) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-600 text-white">
        Overdue
      </span>
    );
  }
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return (
    <span className={`text-xs font-medium ${diffMin < 60 ? 'text-amber-600' : 'text-slate-600'}`}>
      Due in {hrs > 0 ? `${hrs}h ` : ''}{mins}m
    </span>
  );
};
