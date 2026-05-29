import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { tasksApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatCard, Card, StatusBadge, PriorityBadge, Spinner, EmptyState } from '../components/UI';
import { format, isAfter } from 'date-fns';

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: allTasks, isLoading } = useQuery({
    queryKey: ['tasks', 'dashboard'],
    queryFn: () => tasksApi.list({ limit: 100 }).then(r => r.data.data.tasks),
  });

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>;

  const tasks = allTasks || [];
  const todo = tasks.filter(t => t.status === 'TODO').length;
  const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const inReview = tasks.filter(t => t.status === 'IN_REVIEW').length;
  const done = tasks.filter(t => t.status === 'DONE').length;
  const overdue = tasks.filter(t => t.dueDate && isAfter(new Date(), new Date(t.dueDate)) && t.status !== 'DONE').length;
  const recent = [...tasks].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 8);

  return (
    <div>
      <PageHeader
        title={`Good day, ${user?.name?.split(' ')[0]} 👋`}
        subtitle="Here's what's happening with your team's tasks"
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 28 }}>
        <StatCard label="To Do" value={todo} color="#475569" icon="○" />
        <StatCard label="In Progress" value={inProgress} color="#6366f1" icon="◔" />
        <StatCard label="In Review" value={inReview} color="#f59e0b" icon="◑" />
        <StatCard label="Done" value={done} color="#22c55e" icon="●" />
        {overdue > 0 && <StatCard label="Overdue" value={overdue} color="#ef4444" icon="⚑" />}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card>
          <div style={{ fontWeight: 600, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            Recent Activity
            <Link to="/tasks" style={{ fontSize: 12, color: 'var(--accent-hover)' }}>View all →</Link>
          </div>
          {recent.length === 0
            ? <EmptyState icon="◈" title="No tasks yet" subtitle="Create your first task to get started" />
            : recent.map(task => (
              <div key={task.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.title}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <StatusBadge status={task.status} />
                    <PriorityBadge priority={task.priority} />
                  </div>
                </div>
                {task.dueDate && (
                  <span style={{ fontSize: 11, color: isAfter(new Date(), new Date(task.dueDate)) && task.status !== 'DONE' ? 'var(--danger)' : 'var(--text-muted)', flexShrink: 0 }}>
                    {format(new Date(task.dueDate), 'MMM d')}
                  </span>
                )}
              </div>
            ))
          }
        </Card>

        <Card>
          <div style={{ fontWeight: 600, marginBottom: 16 }}>Progress Overview</div>
          {[
            { label: 'To Do', count: todo, color: '#475569', total: tasks.length },
            { label: 'In Progress', count: inProgress, color: '#6366f1', total: tasks.length },
            { label: 'In Review', count: inReview, color: '#f59e0b', total: tasks.length },
            { label: 'Done', count: done, color: '#22c55e', total: tasks.length },
            { label: 'Blocked', count: tasks.filter(t => t.status === 'BLOCKED').length, color: '#ef4444', total: tasks.length },
          ].map(({ label, count, color, total }) => (
            <div key={label} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: total ? `${(count / total) * 100}%` : '0%', background: color, borderRadius: 3, transition: 'width 0.6s ease' }} />
              </div>
            </div>
          ))}
          {tasks.length === 0 && <EmptyState icon="◎" title="No data yet" />}
        </Card>
      </div>
    </div>
  );
}
