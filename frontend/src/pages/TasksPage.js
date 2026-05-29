import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi, usersApi, projectsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusBadge, PriorityBadge, Btn, Spinner, EmptyState, Select, STATUS_LABELS, STATUS_COLORS } from '../components/UI';
import TaskModal from '../components/TaskModal';
import toast from 'react-hot-toast';
import { format, isAfter } from 'date-fns';

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED'];
const TRANSITIONS = { TODO: ['IN_PROGRESS', 'BLOCKED'], IN_PROGRESS: ['IN_REVIEW', 'BLOCKED'], IN_REVIEW: ['DONE', 'IN_PROGRESS', 'BLOCKED'], DONE: [], BLOCKED: ['TODO', 'IN_PROGRESS'] };

export default function TasksPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [view, setView] = useState('board');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [filters, setFilters] = useState({ status: '', priority: '', assigneeId: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => {
      const params = { limit: 100, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
      return tasksApi.list(params).then(r => r.data.data.tasks);
    },
  });

  const { data: users } = useQuery({ queryKey: ['users'], queryFn: () => usersApi.list().then(r => r.data.data.users) });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => tasksApi.updateStatus(id, status),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Status updated'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => tasksApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task deleted'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const tasks = data || [];
  const canManage = ['ADMIN', 'MANAGER'].includes(user?.role);

  const tasksByStatus = STATUSES.reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s);
    return acc;
  }, {});

  return (
    <div>
      <style>{`
        .board { display: flex; gap: 14px; overflow-x: auto; padding-bottom: 8px; }
        .board-col { min-width: 260px; max-width: 300px; flex-shrink: 0; }
        .col-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-radius: 8px 8px 0 0; font-size: 13px; font-weight: 600; margin-bottom: 8px; border: 1px solid; border-bottom: none; }
        .task-card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: 8px; padding: 12px; margin-bottom: 8px; transition: all 0.15s; cursor: pointer; }
        .task-card:hover { border-color: var(--accent); transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
        .task-title { font-size: 13px; font-weight: 600; margin-bottom: 8px; line-height: 1.4; }
        .task-meta { display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 8px; }
        .task-footer { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--text-muted); }
        .avatar-sm { width: 22px; height: 22px; border-radius: 50%; background: var(--accent); color: white; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; flex-shrink: 0; }
        .filter-bar { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
        .view-toggle { display: flex; gap: 4px; background: var(--bg-surface); padding: 3px; border-radius: 8px; border: 1px solid var(--border); }
        .view-btn { padding: 5px 12px; background: none; border: none; color: var(--text-secondary); font-size: 13px; border-radius: 6px; transition: all 0.15s; }
        .view-btn.active { background: var(--bg-elevated); color: var(--text-primary); }
        .list-row { display: grid; grid-template-columns: 1fr auto auto auto auto; gap: 12px; align-items: center; padding: 12px 16px; background: var(--bg-surface); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 6px; transition: all 0.15s; }
        .list-row:hover { border-color: var(--accent); }
        .status-select { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: 6px; color: var(--text-primary); padding: 4px 8px; font-size: 12px; font-family: var(--font); cursor: pointer; outline: none; }
      `}</style>

      <PageHeader
        title="Tasks"
        subtitle={`${tasks.length} task${tasks.length !== 1 ? 's' : ''}`}
        action={
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="view-toggle">
              <button className={`view-btn${view === 'board' ? ' active' : ''}`} onClick={() => setView('board')}>Board</button>
              <button className={`view-btn${view === 'list' ? ' active' : ''}`} onClick={() => setView('list')}>List</button>
            </div>
            {canManage && <Btn onClick={() => { setEditTask(null); setShowModal(true); }}>+ New Task</Btn>}
          </div>
        }
      />

      <div className="filter-bar">
        <Select style={{ width: 140 }} value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </Select>
        <Select style={{ width: 130 }} value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}>
          <option value="">All priorities</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </Select>
        {canManage && (
          <Select style={{ width: 160 }} value={filters.assigneeId} onChange={e => setFilters(f => ({ ...f, assigneeId: e.target.value }))}>
            <option value="">All assignees</option>
            {users?.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
        {(filters.status || filters.priority || filters.assigneeId) && (
          <Btn size="sm" variant="ghost" onClick={() => setFilters({ status: '', priority: '', assigneeId: '' })}>✕ Clear</Btn>
        )}
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
      ) : view === 'board' ? (
        <div className="board">
          {STATUSES.map(status => {
            const col = tasksByStatus[status];
            const color = STATUS_COLORS[status];
            return (
              <div className="board-col" key={status}>
                <div className="col-header" style={{ background: `${color}15`, borderColor: `${color}30`, color }}>
                  {STATUS_LABELS[status]}
                  <span style={{ background: `${color}25`, padding: '1px 7px', borderRadius: 99, fontSize: 11 }}>{col.length}</span>
                </div>
                {col.length === 0 && (
                  <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, background: 'var(--bg-surface)', border: '1px dashed var(--border)', borderRadius: 8 }}>
                    No tasks
                  </div>
                )}
                {col.map(task => (
                  <TaskCard key={task.id} task={task} canManage={canManage} user={user}
                    onEdit={() => { setEditTask(task); setShowModal(true); }}
                    onDelete={() => { if (window.confirm('Delete this task?')) deleteMutation.mutate(task.id); }}
                    onStatusChange={(s) => statusMutation.mutate({ id: task.id, status: s })}
                    transitions={TRANSITIONS[task.status]}
                  />
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          {tasks.length === 0 ? <EmptyState icon="◈" title="No tasks found" subtitle="Create a task or adjust filters" /> : tasks.map(task => (
            <div className="list-row" key={task.id}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{task.title}</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {task.project && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{task.project.name}</span>}
                  {task.assignee && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>→ {task.assignee.name}</span>}
                </div>
              </div>
              <PriorityBadge priority={task.priority} />
              <StatusBadge status={task.status} />
              {task.dueDate && (
                <span style={{ fontSize: 12, color: isAfter(new Date(), new Date(task.dueDate)) && task.status !== 'DONE' ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {format(new Date(task.dueDate), 'MMM d')}
                </span>
              )}
              <div style={{ display: 'flex', gap: 4 }}>
                {(canManage || task.assigneeId === user?.id) && TRANSITIONS[task.status]?.length > 0 && (
                  <select className="status-select" defaultValue="" onChange={e => { if (e.target.value) statusMutation.mutate({ id: task.id, status: e.target.value }); }}>
                    <option value="" disabled>Move to…</option>
                    {TRANSITIONS[task.status].map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                )}
                {canManage && <Btn size="sm" variant="ghost" onClick={() => { setEditTask(task); setShowModal(true); }}>Edit</Btn>}
                {canManage && <Btn size="sm" variant="danger" onClick={() => { if (window.confirm('Delete?')) deleteMutation.mutate(task.id); }}>Del</Btn>}
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskModal open={showModal} onClose={() => { setShowModal(false); setEditTask(null); }} task={editTask} />
    </div>
  );
}

function TaskCard({ task, canManage, user, onEdit, onDelete, onStatusChange, transitions }) {
  const isOverdue = task.dueDate && isAfter(new Date(), new Date(task.dueDate)) && task.status !== 'DONE';
  const canChangeStatus = canManage || task.assigneeId === user?.id;

  return (
    <div className="task-card" onClick={onEdit}>
      <div className="task-title">{task.title}</div>
      <div className="task-meta">
        <PriorityBadge priority={task.priority} />
        {task.project && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '2px 6px', background: 'var(--bg-elevated)', borderRadius: 4 }}>
            {task.project.name}
          </span>
        )}
      </div>
      <div className="task-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {task.assignee && (
            <>
              <div className="avatar-sm">{task.assignee.name[0]}</div>
              <span style={{ fontSize: 11 }}>{task.assignee.name.split(' ')[0]}</span>
            </>
          )}
        </div>
        <div style={{ display: 'flex', align: 'center', gap: 6 }}>
          {task.dueDate && (
            <span style={{ color: isOverdue ? 'var(--danger)' : 'var(--text-muted)' }}>
              {isOverdue ? '⚑ ' : ''}{format(new Date(task.dueDate), 'MMM d')}
            </span>
          )}
        </div>
      </div>
      {(canChangeStatus && transitions?.length > 0) && (
        <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
          {transitions.map(s => (
            <button key={s} onClick={() => onStatusChange(s)} style={{ padding: '2px 8px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 5, fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s' }}>
              → {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      )}
      {canManage && (
        <div style={{ marginTop: 6, display: 'flex', gap: 4, justifyContent: 'flex-end' }} onClick={e => e.stopPropagation()}>
          <Btn size="sm" variant="ghost" onClick={onDelete} style={{ fontSize: 11, padding: '2px 6px', color: 'var(--danger)' }}>Delete</Btn>
        </div>
      )}
    </div>
  );
}
