import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Ticket, TicketCategory, TicketPriority, TicketStatus, UserSummary } from '../types';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [agents, setAgents] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);

  const isStaff = user?.role === 'AGENT' || user?.role === 'ADMIN';

  const fetchTicket = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<Ticket>(`/tickets/${id}`);
      setTicket(res.data);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
    if (isStaff) {
      api.get<UserSummary[]>('/tickets/agents').then((res) => setAgents(res.data)).catch(() => {});
    }
  }, [fetchTicket, isStaff]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('join:ticket', Number(id));
    const onUpdate = (payload: any) => {
      if (String(payload?.ticketId) === String(id)) {
        fetchTicket();
      }
    };
    socket.on('ticket:updated', onUpdate);
    socket.on('ticket:commented', onUpdate);
    return () => {
      socket.emit('leave:ticket', Number(id));
      socket.off('ticket:updated', onUpdate);
      socket.off('ticket:commented', onUpdate);
    };
  }, [socket, id, fetchTicket]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !id) return;
    setSending(true);
    try {
      await api.post(`/tickets/${id}/comments`, { content: commentText, isInternal });
      setCommentText('');
      setIsInternal(false);
      await fetchTicket();
    } finally {
      setSending(false);
    }
  };

  const handleUpdateField = async (patch: {
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: TicketCategory;
    assignedAgentId?: number;
  }) => {
    if (!id) return;
    const res = await api.patch<Ticket>(`/tickets/${id}`, patch);
    setTicket(res.data);
  };

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    const formData = new FormData();
    formData.append('file', file);
    await api.post(`/attachments/ticket/${id}`, formData);
    await fetchTicket();
  };

  const handleReanalyzeAi = async () => {
    if (!id) return;
    setAiBusy(true);
    try {
      const res = await api.post<Ticket>(`/tickets/${id}/ai/analyze`);
      setTicket(res.data);
    } finally {
      setAiBusy(false);
    }
  };

  const handleApplyAi = async () => {
    if (!id) return;
    setAiBusy(true);
    try {
      const res = await api.post<Ticket>(`/tickets/${id}/ai/apply`);
      setTicket(res.data);
    } finally {
      setAiBusy(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 text-sm">Loading ticket details...</div>;
  }
  if (!ticket) {
    return <div className="p-8 text-center text-slate-500 text-sm">Ticket not found.</div>;
  }

  const ai = ticket.latestAiSuggestion;
  const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/api$/, '');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600">
          <ArrowLeft className="w-4 h-4" />
          Back to tickets
        </Link>
        <div className="flex items-center gap-2">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Conversation Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
              <span className="font-mono font-semibold text-indigo-600">{ticket.ticketNumber}</span>
              <span>•</span>
              <span>{ticket.category.replace('_', ' ')}</span>
              <span>•</span>
              <span>Opened by {ticket.customerName}</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-3">{ticket.title}</h1>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{ticket.description}</p>

            {/* Attachments */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  Attachments ({ticket.attachments.length})
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload file
                  <input type="file" className="hidden" onChange={handleUploadAttachment} />
                </label>
              </div>
              {ticket.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {ticket.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={`${apiOrigin}${att.downloadUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-medium"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {att.originalFilename}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Comments Thread */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Conversation</h2>
            <div className="space-y-3">
              {ticket.comments.length === 0 ? (
                <p className="text-sm text-slate-400">No messages yet.</p>
              ) : (
                ticket.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 rounded-xl border text-sm ${
                      c.isInternal
                        ? 'bg-amber-50 border-amber-200'
                        : c.authorRole === 'CUSTOMER'
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-indigo-50/60 border-indigo-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{c.authorName}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                          {c.authorRole}
                        </span>
                        {c.isInternal && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-medium">
                            Internal Note
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap">{c.content}</p>
                  </div>
                ))
              )}
            </div>

            {/* Reply Form */}
            <form onSubmit={handleAddComment} className="pt-3 border-t border-slate-100 space-y-3">
              <textarea
                rows={3}
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a reply..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex items-center justify-between">
                {isStaff ? (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Internal note (hidden from customer)
                  </label>
                ) : (
                  <div />
                )}
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {sending ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar: Workflow & AI Intelligence */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Ticket Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">SLA Status</span>
                <SlaBadge dueAt={ticket.slaDueAt} breached={ticket.slaBreached} status={ticket.status} />
              </div>

              {isStaff ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                    <select
                      value={ticket.status}
                      onChange={(e) => handleUpdateField({ status: e.target.value as TicketStatus })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="WAITING_ON_CUSTOMER">Waiting on Customer</option>
                      <option value="ESCALATED">Escalated</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Priority</label>
                    <select
                      value={ticket.priority}
                      onChange={(e) => handleUpdateField({ priority: e.target.value as TicketPriority })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                    <select
                      value={ticket.category}
                      onChange={(e) => handleUpdateField({ category: e.target.value as TicketCategory })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                    >
                      <option value="GENERAL">General</option>
                      <option value="BILLING">Billing</option>
                      <option value="TECHNICAL">Technical</option>
                      <option value="ACCOUNT">Account</option>
                      <option value="FEATURE_REQUEST">Feature Request</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Assigned Agent</label>
                    <select
                      value={ticket.assignedAgentId || ''}
                      onChange={(e) =>
                        handleUpdateField({ assignedAgentId: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                    >
                      <option value="" disabled>
                        Select agent...
                      </option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.department || 'Support'})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Assigned Agent</span>
                  <span className="font-medium text-slate-800">
                    {ticket.assignedAgentName || 'Pending assignment'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* AI Ticket Intelligence Panel (Agents & Admins) */}
          {isStaff && (
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl border border-purple-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <h3 className="text-sm font-bold text-purple-950">AI Ticket Intelligence</h3>
                </div>
                <button
                  type="button"
                  onClick={handleReanalyzeAi}
                  disabled={aiBusy}
                  title="Re-run AI analysis"
                  className="p-1.5 rounded-md hover:bg-purple-100 text-purple-700 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${aiBusy ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {ai ? (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs text-purple-800">
                    <span>Provider: {ai.provider.toUpperCase()}</span>
                    <span>Confidence: {Math.round(ai.confidenceScore * 100)}%</span>
                  </div>

                  <div className="bg-white/80 rounded-lg p-3 border border-purple-100">
                    <div className="text-xs font-semibold text-purple-900 mb-1">Summary</div>
                    <p className="text-xs text-slate-700 leading-relaxed">{ai.summary}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white/80 rounded-lg p-2.5 border border-purple-100">
                      <span className="text-slate-500 block">Suggested Category</span>
                      <span className="font-semibold text-slate-900">{ai.suggestedCategory}</span>
                    </div>
                    <div className="bg-white/80 rounded-lg p-2.5 border border-purple-100">
                      <span className="text-slate-500 block">Suggested Priority</span>
                      <span className="font-semibold text-slate-900">{ai.suggestedPriority}</span>
                    </div>
                  </div>

                  <div className="bg-white/80 rounded-lg p-3 border border-purple-100">
                    <div className="text-xs font-semibold text-purple-900 mb-1">Recommended Reply</div>
                    <p className="text-xs text-slate-700 leading-relaxed">{ai.suggestedReply}</p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleApplyAi}
                      disabled={aiBusy || ai.appliedByAgent}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {ai.appliedByAgent ? 'Classification Applied' : 'Apply Category & Priority'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommentText(ai.suggestedReply)}
                      className="w-full px-3 py-2 rounded-lg bg-white hover:bg-purple-50 border border-purple-200 text-purple-800 text-xs font-medium cursor-pointer"
                    >
                      Copy Draft into Reply Box
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-purple-800">
                  No AI analysis yet. Click refresh to analyze this ticket.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
