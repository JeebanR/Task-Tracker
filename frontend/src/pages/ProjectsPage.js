import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Card, Btn, Modal, FormField, Input, Textarea, Spinner, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function ProjectsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsApi.list().then(r => r.data.data.projects),
  });

  const mutation = useMutation({
    mutationFn: (d) => editProject ? projectsApi.update(editProject.id, d) : projectsApi.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); toast.success(editProject ? 'Project updated' : 'Project created'); setShowModal(false); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => projectsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); toast.success('Project deleted'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const canManage = ['ADMIN', 'MANAGER'].includes(user?.role);
  const canDelete = user?.role === 'ADMIN';

  const openCreate = () => { setEditProject(null); setForm({ name: '', description: '' }); setShowModal(true); };
  const openEdit = (p) => { setEditProject(p); setForm({ name: p.name, description: p.description || '' }); setShowModal(true); };

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${data?.length || 0} projects`}
        action={canManage && <Btn onClick={openCreate}>+ New Project</Btn>}
      />

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
      ) : !data?.length ? (
        <EmptyState icon="◫" title="No projects yet" subtitle={canManage ? 'Create a project to organize your tasks' : 'No projects have been created yet'} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {data.map(project => (
            <Card key={project.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{project.name}</div>
                  {project.description && <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{project.description}</p>}
                </div>
                <div style={{ display: 'flex', gap: 4, marginLeft: 8 }}>
                  {canManage && <Btn size="sm" variant="secondary" onClick={() => openEdit(project)}>Edit</Btn>}
                  {canDelete && <Btn size="sm" variant="danger" onClick={() => { if (window.confirm('Delete project and all tasks?')) deleteMutation.mutate(project.id); }}>Del</Btn>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ background: 'var(--bg-elevated)', padding: '2px 8px', borderRadius: 99, color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {project._count?.tasks || 0} tasks
                  </span>
                </span>
                <span>Created {format(new Date(project.createdAt), 'MMM d, yyyy')}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editProject ? 'Edit Project' : 'New Project'}>
        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(form); }}>
          <FormField label="Name *">
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </FormField>
          <FormField label="Description">
            <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
          </FormField>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <Btn type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Btn>
            <Btn type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : editProject ? 'Save' : 'Create'}</Btn>
          </div>
        </form>
      </Modal>
    </div>
  );
}
