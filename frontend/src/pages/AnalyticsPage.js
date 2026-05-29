import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../services/api';
import { PageHeader, Card, StatCard, Spinner, EmptyState } from '../components/UI';

const STATUS_COLORS = { TODO: '#475569', IN_PROGRESS: '#6366f1', IN_REVIEW: '#f59e0b', DONE: '#22c55e', BLOCKED: '#ef4444' };
const PRIORITY_COLORS = { LOW: '#22c55e', MEDIUM: '#f59e0b', HIGH: '#ef4444' };

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => analyticsApi.get().then(r => r.data.data),
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>;

  const { summary, overdueByUser, avgCompletionByUser } = data || {};

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Performance overview for your organization" />

      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 28 }}>
          <StatCard label="Total Tasks" value={summary.totalTasks} color="#6366f1" icon="◈" />
          <StatCard label="Done" value={summary.byStatus?.DONE || 0} color="#22c55e" icon="●" />
          <StatCard label="In Progress" value={summary.byStatus?.IN_PROGRESS || 0} color="#6366f1" icon="◔" />
          <StatCard label="Blocked" value={summary.byStatus?.BLOCKED || 0} color="#ef4444" icon="⊘" />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <Card>
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Tasks by Status</div>
          {summary?.byStatus ? Object.entries(summary.byStatus).map(([status, count]) => (
            <div key={status} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{status.replace('_', ' ')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: summary.totalTasks ? `${(count / summary.totalTasks) * 100}%` : '0%', background: STATUS_COLORS[status] || '#6366f1', borderRadius: 3 }} />
              </div>
            </div>
          )) : <EmptyState icon="◎" title="No data" />}
        </Card>

        <Card>
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Tasks by Priority</div>
          {summary?.byPriority ? Object.entries(summary.byPriority).map(([priority, count]) => (
            <div key={priority} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{priority}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: summary.totalTasks ? `${(count / summary.totalTasks) * 100}%` : '0%', background: PRIORITY_COLORS[priority] || '#6366f1', borderRadius: 3 }} />
              </div>
            </div>
          )) : <EmptyState icon="◎" title="No data" />}
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card>
          <div style={{ fontWeight: 600, marginBottom: 16 }}>⚑ Overdue Tasks by Member</div>
          {!overdueByUser?.length ? (
            <EmptyState icon="✓" title="No overdue tasks" subtitle="Great work, team!" />
          ) : overdueByUser.map(({ user, overdueCount }) => (
            <div key={user.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#ef444430', border: '1px solid #ef444450', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#ef4444' }}>
                  {user.name?.[0] || '?'}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{user.name || 'Unknown'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user.email}</div>
                </div>
              </div>
              <span style={{ fontWeight: 700, color: '#ef4444', fontSize: 16 }}>{overdueCount}</span>
            </div>
          ))}
        </Card>

        <Card>
          <div style={{ fontWeight: 600, marginBottom: 16 }}>⏱ Avg Completion Time</div>
          {!avgCompletionByUser?.length ? (
            <EmptyState icon="○" title="No completed tasks yet" />
          ) : avgCompletionByUser.map(({ user, avgCompletionHours, completedCount }) => (
            <div key={user.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#22c55e30', border: '1px solid #22c55e50', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#22c55e' }}>
                  {user.name?.[0] || '?'}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{user.name || 'Unknown'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{completedCount} tasks done</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#22c55e' }}>
                  {avgCompletionHours < 24 ? `${avgCompletionHours}h` : `${Math.round(avgCompletionHours / 24)}d`}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>avg</div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
