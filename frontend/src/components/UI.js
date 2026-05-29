import React from 'react';

export const STATUS_LABELS = {
  TODO: 'To Do', IN_PROGRESS: 'In Progress', IN_REVIEW: 'In Review', DONE: 'Done', BLOCKED: 'Blocked',
};
export const STATUS_COLORS = {
  TODO: '#475569', IN_PROGRESS: '#6366f1', IN_REVIEW: '#f59e0b', DONE: '#22c55e', BLOCKED: '#ef4444',
};
export const PRIORITY_COLORS = { LOW: '#22c55e', MEDIUM: '#f59e0b', HIGH: '#ef4444' };

export const Badge = ({ label, color, size = 'sm' }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 4,
    padding: size === 'sm' ? '2px 8px' : '4px 10px',
    background: `${color}20`, color, borderRadius: 99,
    fontSize: size === 'sm' ? 11 : 12, fontWeight: 600,
    border: `1px solid ${color}40`, whiteSpace: 'nowrap',
  }}>
    {label}
  </span>
);

export const StatusBadge = ({ status }) => (
  <Badge label={STATUS_LABELS[status] || status} color={STATUS_COLORS[status] || '#475569'} />
);

export const PriorityBadge = ({ priority }) => (
  <Badge label={priority} color={PRIORITY_COLORS[priority] || '#475569'} />
);

export const Spinner = ({ size = 20 }) => (
  <span style={{
    display: 'inline-block', width: size, height: size,
    border: `2px solid var(--bg-elevated)`, borderTopColor: 'var(--accent)',
    borderRadius: '50%', animation: 'spin 0.7s linear infinite',
  }} />
);

export const PageHeader = ({ title, subtitle, action }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 2 }}>{title}</h1>
      {subtitle && <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const Card = ({ children, style }) => (
  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, ...style }}>
    {children}
  </div>
);

export const StatCard = ({ label, value, color, icon }) => (
  <Card style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <div style={{ width: 44, height: 44, background: `${color}20`, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
      {icon}
    </div>
    <div>
      <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{label}</div>
    </div>
  </Card>
);

export const Modal = ({ open, onClose, title, children, width = 480 }) => {
  if (!open) return null;
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: `min(${width}px, calc(100vw - 32px))`, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 28, zIndex: 101, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 20, lineHeight: 1, padding: 4, borderRadius: 6, transition: 'color 0.15s' }}>✕</button>
        </div>
        {children}
      </div>
    </>
  );
};

export const FormField = ({ label, children, hint }) => (
  <div style={{ marginBottom: 14 }}>
    <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>{label}</label>
    {children}
    {hint && <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{hint}</p>}
  </div>
);

const inputStyle = { width: '100%', padding: '9px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: 14, outline: 'none', fontFamily: 'var(--font)' };

export const Input = (props) => <input style={inputStyle} {...props} />;
export const Select = ({ children, ...props }) => (
  <select style={{ ...inputStyle, cursor: 'pointer' }} {...props}>{children}</select>
);
export const Textarea = (props) => (
  <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }} {...props} />
);

export const Btn = ({ children, variant = 'primary', size = 'md', style: s, ...props }) => {
  const base = { display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font)', fontWeight: 600, borderRadius: 'var(--radius-sm)', border: 'none', cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap' };
  const sizes = { sm: { padding: '5px 12px', fontSize: 12 }, md: { padding: '8px 16px', fontSize: 14 }, lg: { padding: '11px 22px', fontSize: 15 } };
  const variants = {
    primary: { background: 'var(--accent)', color: 'white' },
    secondary: { background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border)' },
    danger: { background: 'rgba(239,68,68,0.15)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' },
    ghost: { background: 'none', color: 'var(--text-secondary)' },
  };
  return <button style={{ ...base, ...sizes[size], ...variants[variant], ...s }} {...props}>{children}</button>;
};

export const EmptyState = ({ icon, title, subtitle }) => (
  <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-secondary)' }}>
    <div style={{ fontSize: 40, marginBottom: 12 }}>{icon}</div>
    <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)', marginBottom: 4 }}>{title}</div>
    {subtitle && <div style={{ fontSize: 13 }}>{subtitle}</div>}
  </div>
);
