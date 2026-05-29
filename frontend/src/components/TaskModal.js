import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi, projectsApi, usersApi } from '../services/api';
import { Modal, FormField, Input, Select, Textarea, Btn } from './UI';
import toast from 'react-hot-toast';

export default function TaskModal({ open, onClose, task }) {
  const qc = useQueryClient();
  const isEdit = !!task;

  const [form, setForm] = useState({
    title: '', description: '', priority: 'MEDIUM',
    assigneeId: '', projectId: '', dueDate: '',
  });

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'MEDIUM',
        assigneeId: task.assigneeId || '',
        projectId: task.projectId || '',
        dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      });
    } else {
      setForm({ title: '', description: '', priority: 'MEDIUM', assigneeId: '', projectId: '', dueDate: '' });
    }
  }, [task, open]);

  const { data: users } = useQuery({ queryKey: ['users'], queryFn: () => usersApi.list().then(r => r.data.data.users) });
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: () => projectsApi.list().then(r => r.data.data.projects) });

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? tasksApi.update(task.id, data) : tasksApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success(isEdit ? 'Task updated' : 'Task created');
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save task'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form };
    if (!data.assigneeId) delete data.assigneeId;
    if (!data.projectId) delete data.projectId;
    if (!data.dueDate) delete data.dueDate;
    else data.dueDate = new Date(data.dueDate).toISOString();
    mutation.mutate(data);
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Task' : 'New Task'}>
      <form onSubmit={handleSubmit}>
        <FormField label="Title *">
          <Input value={form.title} onChange={set('title')} required placeholder="Task title" />
        </FormField>
        <FormField label="Description">
          <Textarea value={form.description} onChange={set('description')} placeholder="Optional description" rows={3} />
        </FormField>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <FormField label="Priority">
            <Select value={form.priority} onChange={set('priority')}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </Select>
          </FormField>
          <FormField label="Due Date">
            <Input type="date" value={form.dueDate} onChange={set('dueDate')} min={new Date().toISOString().slice(0, 10)} />
          </FormField>
        </div>
        <FormField label="Assignee">
          <Select value={form.assigneeId} onChange={set('assigneeId')}>
            <option value="">Unassigned</option>
            {users?.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
          </Select>
        </FormField>
        <FormField label="Project">
          <Select value={form.projectId} onChange={set('projectId')}>
            <option value="">No project</option>
            {projects?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </FormField>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
          <Btn type="button" variant="secondary" onClick={onClose}>Cancel</Btn>
          <Btn type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}</Btn>
        </div>
      </form>
    </Modal>
  );
}
