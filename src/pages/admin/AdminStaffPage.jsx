import { useCallback, useEffect, useState } from 'react';
import { BellPlus, CheckSquare, KeyRound, Plus, ShieldCheck, UserCog, UserPlus } from 'lucide-react';
import { peopleService } from '../../services/peopleService';
import { staffRbacService } from '../../services/staff/staffRbacService';
import { PERMISSION_GROUPS } from '../../utils/permissions';
import { formatDate, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function AdminStaffPage() {
  const toast = useToast();
  const [tab, setTab] = useState('roster');
  const [users, setUsers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingUser, setEditingUser] = useState(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleChoice, setRoleChoice] = useState('staff');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState([]);
  const [selectedDirectPerms, setSelectedDirectPerms] = useState([]);
  const [deniedPerms, setDeniedPerms] = useState([]);
  const [saving, setSaving] = useState(false);

  const [templateModal, setTemplateModal] = useState(null);
  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplPerms, setTplPerms] = useState([]);

  const [taskModal, setTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInstructions, setTaskInstructions] = useState('');
  const [taskPriority, setTaskPriority] = useState('normal');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskDueAt, setTaskDueAt] = useState('');

  const [notifTarget, setNotifTarget] = useState(null);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');

  const [createStaffModal, setCreateStaffModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [roster, tpls, taskList] = await Promise.all([
        staffRbacService.listStaffRosterWithRbac(),
        staffRbacService.listRoleTemplates(),
        staffRbacService.listAdminTasks(),
      ]);
      setUsers(roster || []);
      setTemplates(tpls || []);
      setTasks(taskList || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openManage = (u) => {
    setEditingUser(u);
    setFullName(u.full_name || '');
    setPhone(u.phone || '');
    setRoleChoice(u.role === 'admin' ? 'admin' : 'staff');
    setSelectedTemplateIds(u.templateIds || []);
    setSelectedDirectPerms(u.directPermissions || []);
    setDeniedPerms(u.denials || []);
  };

  const toggleItem = (listSetter, key) => {
    listSetter((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSaveAccess = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      await staffRbacService.saveStaffAccess({
        userId: editingUser.id,
        role: roleChoice,
        templateIds: selectedTemplateIds,
        directPermissions: selectedDirectPerms,
        deniedPermissions: deniedPerms,
        fullName,
        phone,
      });
      toast.success('Staff access & RBAC permissions saved.');
      setEditingUser(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await staffRbacService.saveRoleTemplate({
        id: templateModal?.id,
        name: tplName,
        description: tplDesc,
        permissions: tplPerms,
      });
      toast.success('Role template saved.');
      setTemplateModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskAssignee) {
      toast.error('Select a staff member.');
      return;
    }
    setSaving(true);
    try {
      await staffRbacService.createStaffTask({
        title: taskTitle.trim(),
        instructions: taskInstructions.trim(),
        priority: taskPriority,
        assigned_to: taskAssignee,
        due_at: taskDueAt || null,
      });
      toast.success('Task assigned and notification delivered.');
      setTaskModal(false);
      setTaskTitle('');
      setTaskInstructions('');
      setTaskDueAt('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    if (!notifTarget) return;
    setSaving(true);
    try {
      await staffRbacService.sendStaffNotification({
        recipientId: notifTarget.id,
        title: notifTitle.trim(),
        message: notifMsg.trim(),
      });
      toast.success('Private staff notification sent.');
      setNotifTarget(null);
      setNotifTitle('');
      setNotifMsg('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStaffBackend = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await staffRbacService.createStaffViaBackend({
        email: newEmail,
        password: newPassword,
        fullName: newName,
        phone: newPhone,
      });
      toast.success('Staff account provisioned securely.');
      setCreateStaffModal(false);
      setNewEmail('');
      setNewPassword('');
      setNewName('');
      setNewPhone('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const staffAndAdmins = users.filter((u) => u.role === 'staff' || u.role === 'admin');
  const staffOnly = users.filter((u) => u.role === 'staff' && u.is_active);
  const candidates = users.filter((u) => u.role === 'customer');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff, RBAC Templates &amp; Task Oversight"
        description="Control staff accounts, role templates, explicit grant/deny overrides, activation status, and task assignments."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCreateStaffModal(true)}>
              <UserPlus className="w-4 h-4" /> Provision Staff
            </Button>
            <Button
              variant="gold"
              size="sm"
              onClick={() => {
                setTaskAssignee(staffOnly[0]?.id || '');
                setTaskModal(true);
              }}
              disabled={staffOnly.length === 0}
            >
              <CheckSquare className="w-4 h-4" /> Assign Task
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-ed-border pb-3">
        {[
          { id: 'roster', label: `Staff Roster (${staffAndAdmins.length})` },
          { id: 'templates', label: `Role Templates (${templates.length})` },
          { id: 'tasks', label: `Assigned Tasks (${tasks.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
              tab === t.id
                ? 'ed-gold-gradient text-ed-canvas font-semibold'
                : 'bg-ed-surface border border-ed-border text-ed-secondary hover:text-ed-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : tab === 'roster' ? (
        <>
          <Card className="p-4 bg-ed-surface-raised text-xs text-ed-secondary border-ed-border-strong">
            <strong className="text-ed-accent-light">Permission Precedence:</strong> Explicit Denials always override Role Templates and Direct Grants. Suspended staff lose all protected access immediately at the database level.
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="font-serif text-lg text-ed-primary">Active Staff &amp; Administrators ({staffAndAdmins.length})</h2>
            {staffAndAdmins.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="No staff assigned" description="Promote a registered user below or use Provision Staff." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Member</th>
                      <th className="py-2.5 px-3 text-left">Role &amp; Templates</th>
                      <th className="py-2.5 px-3 text-left">Effective Access</th>
                      <th className="py-2.5 px-3 text-left">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ed-border/70">
                    {staffAndAdmins.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 px-3">
                          <div className="font-medium text-ed-primary">{u.full_name || 'Unnamed'}</div>
                          <div className="text-xs text-ed-muted">{u.email}</div>
                          {u.phone && <div className="text-[11px] text-ed-muted">{u.phone}</div>}
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <Badge tone={u.role === 'admin' ? 'dark' : 'gold'}>{u.role.toUpperCase()}</Badge>
                          <div className="flex flex-wrap gap-1">
                            {(u.templates || []).map((tpl) => (
                              <Badge key={tpl.id} tone="neutral">{tpl.name}</Badge>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          {u.role === 'admin' ? (
                            <span className="text-ed-muted">Full Administrator Authority</span>
                          ) : (
                            <div className="space-y-1">
                              <span className="text-ed-primary font-medium">{u.effectivePermissions.length} permitted action(s)</span>
                              {u.denials.length > 0 && (
                                <div className="text-ed-error text-[11px]">{u.denials.length} explicit denial(s)</div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <Badge tone={u.is_active ? 'success' : 'danger'}>{u.is_active ? 'Active' : 'Suspended'}</Badge>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                          <Button variant="secondary" size="sm" onClick={() => openManage(u)}>
                            <UserCog className="w-3.5 h-3.5" /> Access
                          </Button>
                          {u.role === 'staff' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Send private notification"
                              onClick={() => setNotifTarget(u)}
                            >
                              <BellPlus className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Send password recovery email"
                            onClick={async () => {
                              try {
                                await staffRbacService.sendPasswordRecovery(u.email);
                                toast.success(`Password recovery email sent to ${u.email}.`);
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                await peopleService.setAccountActive(u.id, !u.is_active);
                                toast.success(`Account ${u.is_active ? 'suspended' : 'activated'}.`);
                                load();
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                          >
                            {u.is_active ? 'Suspend' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-serif text-lg text-ed-primary">Promote Registered User to Staff ({candidates.length})</h2>
            <div className="divide-y divide-ed-border/70">
              {candidates.slice(0, 20).map((u) => (
                <div key={u.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <div className="font-medium text-ed-primary">{u.full_name || 'Unnamed'}</div>
                    <div className="text-xs text-ed-muted">{u.email}</div>
                  </div>
                  <Button variant="gold" size="sm" onClick={() => openManage(u)}>Assign Staff Role</Button>
                </div>
              ))}
              {candidates.length === 0 && <p className="text-xs text-ed-muted">No unregistered-as-staff users found.</p>}
            </div>
          </Card>
        </>
      ) : tab === 'templates' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              variant="gold"
              size="sm"
              onClick={() => {
                setTemplateModal({});
                setTplName('');
                setTplDesc('');
                setTplPerms(['view_staff_dashboard']);
              }}
            >
              <Plus className="w-4 h-4" /> New Custom Role Template
            </Button>
          </div>
          {templates.length === 0 ? (
            <Card className="p-6">
              <EmptyState icon={ShieldCheck} title="Role templates unavailable" description="Run migration 0003 in Supabase SQL Editor to enable predefined & custom RBAC templates." />
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((t) => (
                <Card key={t.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg text-ed-primary">{t.name}</h3>
                      <p className="text-xs text-ed-secondary">{t.description}</p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setTemplateModal(t);
                        setTplName(t.name);
                        setTplDesc(t.description || '');
                        setTplPerms(t.permissions || []);
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {t.permissions.map((p) => (
                      <Badge key={p} tone="neutral">{p}</Badge>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <Card className="p-5 space-y-4">
          <h2 className="font-serif text-lg text-ed-primary">Assigned Staff Tasks ({tasks.length})</h2>
          {tasks.length === 0 ? (
            <EmptyState icon={CheckSquare} title="No staff tasks yet" description="Use Assign Task above to delegate work to active staff members." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Task</th>
                    <th className="py-2.5 px-3 text-left">Assignee</th>
                    <th className="py-2.5 px-3 text-left">Priority</th>
                    <th className="py-2.5 px-3 text-left">Status</th>
                    <th className="py-2.5 px-3 text-left">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ed-border/70">
                  {tasks.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-ed-primary">{t.title}</div>
                        {t.completion_notes && <div className="text-ed-muted">{t.completion_notes}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-ed-secondary">{t.assignee?.full_name || t.assignee?.email}</td>
                      <td className="py-2.5 px-3"><Badge tone={t.priority === 'urgent' ? 'danger' : 'neutral'}>{titleCase(t.priority)}</Badge></td>
                      <td className="py-2.5 px-3"><Badge tone={t.status === 'completed' ? 'success' : 'gold'}>{titleCase(t.status)}</Badge></td>
                      <td className="py-2.5 px-3 text-ed-muted">{t.due_at ? formatDate(t.due_at) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Staff Access & RBAC Overrides Modal */}
      <Modal open={Boolean(editingUser)} onClose={() => setEditingUser(null)} title={`Access Control: ${editingUser?.email || ''}`} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveAccess} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Select label="Account Role" value={roleChoice} onChange={(e) => setRoleChoice(e.target.value)}>
              <option value="staff">Staff (RBAC Controlled)</option>
              <option value="customer">Customer (Revoke Staff Access)</option>
              <option value="admin">Administrator (Full Authority)</option>
            </Select>
          </div>

          {roleChoice === 'staff' && (
            <>
              {templates.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-wider text-ed-secondary">Role Templates</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {templates.map((tpl) => (
                      <label key={tpl.id} className="flex items-start gap-2 p-2.5 rounded-xl border border-ed-border bg-ed-surface-raised text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedTemplateIds.includes(tpl.id)}
                          onChange={() => toggleItem(setSelectedTemplateIds, tpl.id)}
                          className="mt-0.5 accent-[#C99A58]"
                        />
                        <div>
                          <div className="font-medium text-ed-primary">{tpl.name}</div>
                          <div className="text-[11px] text-ed-muted">{tpl.permissions.length} defaults</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-medium uppercase tracking-wider text-ed-secondary">
                  Individual Grants &amp; Explicit Denials
                </div>
                <div className="max-h-72 overflow-y-auto border border-ed-border bg-ed-surface-raised rounded-xl p-3 space-y-4">
                  {PERMISSION_GROUPS.map((grp) => (
                    <div key={grp.group} className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ed-accent-light">{grp.group}</div>
                      {grp.items.map((opt) => (
                        <div key={opt.key} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-ed-border/40 last:border-0">
                          <div>
                            <div className="font-medium text-ed-primary">{opt.label}</div>
                            <div className="text-[11px] text-ed-muted">{opt.description}</div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedDirectPerms.includes(opt.key)}
                                onChange={() => toggleItem(setSelectedDirectPerms, opt.key)}
                                className="accent-[#C99A58]"
                              />
                              <span>Grant</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer text-ed-error">
                              <input
                                type="checkbox"
                                checked={deniedPerms.includes(opt.key)}
                                onChange={() => toggleItem(setDeniedPerms, opt.key)}
                                className="accent-[#D47770]"
                              />
                              <span>Deny</span>
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditingUser(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Staff Access</Button>
          </div>
        </form>
      </Modal>

      {/* Role Template Modal */}
      <Modal open={Boolean(templateModal)} onClose={() => setTemplateModal(null)} title={templateModal?.id ? `Edit Template: ${templateModal.name}` : 'Create Custom Role Template'} maxWidth="max-w-3xl">
        <form onSubmit={handleSaveTemplate} className="space-y-4">
          <Input label="Template Name" required value={tplName} onChange={(e) => setTplName(e.target.value)} />
          <Textarea label="Description" rows={2} value={tplDesc} onChange={(e) => setTplDesc(e.target.value)} />
          <div className="max-h-64 overflow-y-auto border border-ed-border bg-ed-surface-raised rounded-xl p-3 space-y-3">
            {PERMISSION_GROUPS.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ed-accent-light">{grp.group}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {grp.items.map((opt) => (
                    <label key={opt.key} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tplPerms.includes(opt.key)}
                        onChange={() => toggleItem(setTplPerms, opt.key)}
                        className="accent-[#C99A58]"
                      />
                      <span className="text-ed-primary">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTemplateModal(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Template</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Task Modal */}
      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Assign Task to Staff Member">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <Select label="Assign To" required value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)}>
            {staffOnly.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name || s.email}</option>
            ))}
          </Select>
          <Input label="Task Title" required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g. Audit Silk Kurti Rack Stock" />
          <Textarea label="Instructions" rows={3} value={taskInstructions} onChange={(e) => setTaskInstructions(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Priority" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
            <Input label="Due Date" type="datetime-local" value={taskDueAt} onChange={(e) => setTaskDueAt(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTaskModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Assign Task</Button>
          </div>
        </form>
      </Modal>

      {/* Private Notification Modal */}
      <Modal open={Boolean(notifTarget)} onClose={() => setNotifTarget(null)} title={`Notify ${notifTarget?.full_name || notifTarget?.email || ''}`}>
        <form onSubmit={handleSendNotification} className="space-y-4">
          <Input label="Title" required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} />
          <Textarea label="Message" required rows={3} value={notifMsg} onChange={(e) => setNotifMsg(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNotifTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Send Private Notification</Button>
          </div>
        </form>
      </Modal>

      {/* Provision Staff via Trusted Backend Modal */}
      <Modal open={createStaffModal} onClose={() => setCreateStaffModal(false)} title="Provision Staff Account">
        <form onSubmit={handleCreateStaffBackend} className="space-y-4">
          <p className="text-xs text-ed-secondary">
            Provisions an active Staff user through the trusted backend API (<code>VITE_BACKEND_API_URL/api/admin/staff</code>). If the backend service is not running, create the user in Supabase Dashboard → Authentication → Users and promote them on this page.
          </p>
          <Input label="Full Name" required value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Input label="Email" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <Input label="Phone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
          <Input label="Temporary Password (leave blank to send invite email)" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateStaffModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Create / Invite Staff</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
