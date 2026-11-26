import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Ticket as TicketIcon, Users } from 'lucide-react';
import { api } from '../api/client';
import { DashboardAnalytics, Role, SlaPolicy, UserSummary } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [policies, setPolicies] = useState<SlaPolicy[]>([]);

  const loadAll = () => {
    api.get<DashboardAnalytics>('/analytics').then((res) => setAnalytics(res.data));
    api.get<UserSummary[]>('/admin/users').then((res) => setUsers(res.data));
    api.get<SlaPolicy[]>('/admin/sla-policies').then((res) => setPolicies(res.data));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRoleChange = async (userId: number, role: Role) => {
    await api.patch(`/admin/users/${userId}`, { role });
    loadAll();
  };

  const handleToggleActive = async (userId: number, active: boolean) => {
    await api.patch(`/admin/users/${userId}`, { active: !active });
    loadAll();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin &amp; SLA Analytics</h1>
        <p className="text-sm text-slate-500">
          Monitor support performance, SLA compliance, and manage team access.
        </p>
      </div>

      {/* KPI Cards */}
      {analytics && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>Total Tickets</span>
                <TicketIcon className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-3xl font-bold text-slate-900">{analytics.totalTickets}</div>
              <div className="text-xs text-slate-500 mt-1">
                {analytics.openTickets} open • {analytics.escalatedTickets} escalated
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>SLA Compliance</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-bold text-emerald-600">
                {analytics.slaComplianceRate}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {analytics.slaBreachedTickets} breached tickets
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>Avg Resolution Time</span>
                <Clock className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-3xl font-bold text-slate-900">
                {analytics.avgResolutionHours}h
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {analytics.resolvedTickets} resolved total
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>Active Escalations</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-3xl font-bold text-rose-600">{analytics.escalatedTickets}</div>
              <div className="text-xs text-slate-500 mt-1">Requires immediate attention</div>
            </div>
          </div>

          {/* Breakdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Tickets by Category</h2>
              <div className="space-y-3">
                {Object.entries(analytics.byCategory).map(([cat, count]) => (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{cat.replace('_', ' ')}</span>
                      <span>{count}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{
                          width: `${analytics.totalTickets ? (count / analytics.totalTickets) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">SLA Policies (Minutes)</h2>
              <div className="divide-y divide-slate-100">
                {policies.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{p.priority}</span>
                    <span className="text-xs text-slate-500">
                      Response: {p.responseTimeMinutes}m • Resolution: {p.resolutionTimeMinutes}m
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* User Management */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">User Management</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <tr>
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
                      className="px-2 py-1 border border-slate-200 rounded text-xs bg-white"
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
                      onClick={() => handleToggleActive(u.id, u.active)}
                      className="text-xs font-medium text-indigo-600 hover:underline"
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
