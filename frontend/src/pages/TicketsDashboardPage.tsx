import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/Badges';
import { Ticket } from '../types';

export const TicketsDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const fetchTickets = () => {
    api
      .get<Ticket[]>('/tickets')
      .then((res) => setTickets(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchTickets();
    socket.on('ticket:created', refresh);
    socket.on('ticket:updated', refresh);
    socket.on('ticket:commented', refresh);
    socket.on('ticket:sla_breached', refresh);
    return () => {
      socket.off('ticket:created', refresh);
      socket.off('ticket:updated', refresh);
      socket.off('ticket:commented', refresh);
      socket.off('ticket:sla_breached', refresh);
    };
  }, [socket]);

  const filtered = tickets.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
      t.customerName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.role === 'CUSTOMER' ? 'My Support Tickets' : 'Support Ticket Queue'}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.role === 'CUSTOMER'
              ? 'Track your requests, upload files, and chat with support.'
              : 'Review incoming queries, AI triage suggestions, and SLA deadlines.'}
          </p>
        </div>

        <Link
          to="/tickets/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          New Ticket
        </Link>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ticket #, title, or customer..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="WAITING_ON_CUSTOMER">Waiting on Customer</option>
          <option value="ESCALATED">Escalated</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
        >
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
          Loading tickets...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
          No tickets match your current filters.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned</th>
                  <th className="py-3 px-4">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4">
                      <Link to={`/tickets/${t.id}`} className="block group">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-indigo-600">
                            {t.ticketNumber}
                          </span>
                          {user?.role !== 'CUSTOMER' && t.latestAiSuggestion && !t.latestAiSuggestion.appliedByAgent && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-medium"
                              title="AI suggestion ready for review"
                            >
                              <Sparkles className="w-3 h-3" /> AI Ready
                            </span>
                          )}
                        </div>
                        <div className="font-medium text-slate-900 group-hover:text-indigo-600 transition mt-0.5">
                          {t.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {t.customerName} • {new Date(t.createdAt).toLocaleString()}
                        </div>
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                      {t.category.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {t.assignedAgentName || <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <SlaBadge dueAt={t.slaDueAt} breached={t.slaBreached} status={t.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
