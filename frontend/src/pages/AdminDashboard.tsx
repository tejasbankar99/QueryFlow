import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Shield, Ticket as TicketIcon, Users } from 'lucide-react';
import { api } from '../api/client';
import { DashboardAnalytics, Role, SlaPolicy, UserSummary } from '../types';

export const AdminDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [slaPolicies, setSlaPolicies] = useState<SlaPolicy[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [aRes, uRes, sRes] = await Promise.all([
        api.get<DashboardAnalytics>('/analytics'),
        api.get<UserSummary[]>('/admin/users'),
        api.get<SlaPolicy[]>('/admin/sla-policies'),
      ]);
      setAnalytics(aRes.data);
      setUsers(uRes.data);
      setSlaPolicies(sRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRoleChange = async (userId: number, role: Role) => {
    await api.patch(`/admin/users/${userId}`, { role });
    await loadAll();
  };

  const handleToggleActive = async (u: UserSummary) => {
    await api.patch(`/admin/users/${u.id}`, { active: !u.active });
    await loadAll();
  };

  if (loading || !analytics) {
    return <div className="p-8 text-center text-slate-500 text-sm">Loading analytics...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin & Analytics Dashboard</h1>
        <p className="text-sm text-slate-500">Monitor SLA compliance, ticket distribution, and manage team access.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            Total Tickets
            <TicketIcon className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{analytics.totalTickets}</div>
          <div className="text-xs text-slate-500 mt-1">{analytics.openTickets} open • {analytics.escalatedTickets} escalated</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            SLA Compliance
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{analytics.slaComplianceRate}%</div>
          <div className="text-xs text-slate-500 mt-1">{analytics.slaBreachedTickets} breached tickets</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            Avg Resolution Time
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{analytics.avgResolutionHours}h</div>
          <div className="text-xs text-slate-500 mt-1">{analytics.resolvedTickets} resolved</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            Escalated / Breached
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-2">
            {analytics.escalatedTickets + analytics.slaBreachedTickets}
          </div>
          <div className="text-xs text-slate-500 mt-1">Requires attention</div>
        </div>
      </div>

      {/* Category & Priority Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-slate-900">Tickets by Category</h2>
          {Object.entries(analytics.byCategory).map(([cat, count]) => (
            <div key={cat} className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{cat.replace('_', ' ')}</span>
                <span>{count}</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full"
                  style={{ width: `${analytics.totalTickets ? (count / analytics.totalTickets) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-slate-900">Tickets by Priority</h2>
          {Object.entries(analytics.byPriority).map(([pri, count]) => (
            <div key={pri} className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{pri}</span>
                <span>{count}</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-600 rounded-full"
                  style={{ width: `${analytics.totalTickets ? (count / analytics.totalTickets) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SLA Policies */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Configured SLA Policies</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {slaPolicies.map((p) => (
            <div key={p.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="font-bold text-sm text-slate-900">{p.priority}</div>
              <div className="text-xs text-slate-600 mt-1">Response: {p.responseTimeMinutes} mins</div>
              <div className="text-xs text-slate-600">Resolution: {p.resolutionTimeMinutes} mins</div>
            </div>
          ))}
        </div>
      </div>

      {/* User Management */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-slate-200 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">User Management</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium text-slate-900">{u.name}</td>
                  <td className="py-3 px-4 text-slate-600">{u.email}</td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                      className="px-2.5 py-1 rounded border border-slate-200 text-xs bg-white"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="AGENT">AGENT</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        u.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {u.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleToggleActive(u)}
                      className="text-xs text-indigo-600 hover:underline font-medium cursor-pointer"
                    >
                      {u.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
