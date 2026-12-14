import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

interface ManagedUser {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  role: 'admin' | 'user';
}

export default function AdminUsers() {
  const { language } = useI18n();
  const { session, user, signOut } = useAuth();
  const isNl = language === 'nl';
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ManagedUser | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const adminRequest = useCallback(async (body: Record<string, unknown>) => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) throw new Error(isNl ? 'Je sessie is verlopen. Log opnieuw in.' : 'Your session has expired. Please sign in again.');

    const { data, error } = await supabase.functions.invoke('admin-users', {
      body,
      headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
    });
    if (error) {
      console.error('Admin action failed', error);
      let message = 'The admin action failed.';
      let status = 0;
      if ('context' in error && error.context instanceof Response) {
        status = error.context.status;
        const errorBody = await error.context.json().catch(() => null) as { error?: unknown } | null;
        if (typeof errorBody?.error === 'string') message = errorBody.error;
      }
      if (status === 401) {
        await signOut();
        throw new Error(isNl ? 'Je sessie is verlopen. Log opnieuw in.' : 'Your session has expired. Please sign in again.');
      }
      throw new Error(message);
    }
    if (!data || typeof data !== 'object') throw new Error('The admin action returned an invalid response.');
    return data as { users?: ManagedUser[]; user?: ManagedUser };
  }, [isNl, signOut]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminRequest({ action: 'list' });
      setUsers(data.users ?? []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The users could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [adminRequest]);

  useEffect(() => {
    if (session?.access_token) void loadUsers();
  }, [loadUsers, session?.access_token]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError('');
    setSuccess('');
    try {
      const data = await adminRequest({ action: 'create', email, password });
      if (data.user) setUsers((current) => [...current, data.user!].sort((a, b) => a.email.localeCompare(b.email)));
      setEmail('');
      setPassword('');
      setSuccess(isNl ? 'Gebruiker aangemaakt.' : 'User created.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The user could not be created.');
    } finally {
      setCreating(false);
    }
  }

  async function handleRoleChange(managedUser: ManagedUser) {
    const nextRole: 'admin' | 'user' = managedUser.role === 'admin' ? 'user' : 'admin';
    setBusyUserId(managedUser.id);
    setError('');
    setSuccess('');
    try {
      const data = await adminRequest({ action: 'set_role', userId: managedUser.id, role: nextRole });
      if (data.user) setUsers((current) => current.map((item) => item.id === managedUser.id ? data.user! : item));
      setSuccess(isNl ? 'Rol bijgewerkt.' : 'Role updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The role could not be changed.');
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setBusyUserId(pendingDelete.id);
    setError('');
    setSuccess('');
    try {
      await adminRequest({ action: 'delete_user', userId: pendingDelete.id });
      setUsers((current) => current.filter((item) => item.id !== pendingDelete.id));
      setSuccess(isNl ? 'Gebruiker en alle bijbehorende content verwijderd.' : 'User and all their content deleted.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The user could not be deleted.');
    } finally {
      setBusyUserId(null);
      setPendingDelete(null);
    }
  }

  const formatDate = (value: string | null) =>
    value
      ? new Date(value).toLocaleString(isNl ? 'nl-NL' : 'en-US', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : isNl ? 'Nooit ingelogd' : 'Never signed in';

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center">
            <Users size={20} className="text-teal-700" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{isNl ? 'Gebruikersbeheer' : 'User Management'}</h1>
            <p className="text-slate-500 mt-1">{isNl ? 'Beheer accounts en adminrechten.' : 'Manage accounts and administrator access.'}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-5">
            <UserPlus size={16} className="text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-800">{isNl ? 'Nieuwe gebruiker' : 'New user'}</h2>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">{isNl ? 'E-mailadres' : 'Email address'}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="w-full px-3 py-2.5 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">{isNl ? 'Wachtwoord' : 'Password'}</label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                className="w-full px-3 py-2.5 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400"
              />
              <p className="text-xs text-slate-400 mt-1.5">{isNl ? 'Minimaal 8 tekens.' : 'At least 8 characters.'}</p>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-60 transition-colors"
            >
              {creating ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
              {creating ? (isNl ? 'Aanmaken...' : 'Creating...') : (isNl ? 'Gebruiker aanmaken' : 'Create user')}
            </button>
          </form>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">{isNl ? 'Gebruikers' : 'Users'}</h2>
              <p className="text-xs text-slate-400 mt-1">{users.length} {isNl ? 'accounts' : 'accounts'}</p>
            </div>
            <Shield size={17} className="text-slate-400" />
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-16"><Loader2 size={22} className="animate-spin text-slate-400" /></div>
          ) : users.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">{isNl ? 'Geen gebruikers gevonden.' : 'No users found.'}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {users.map((managedUser) => {
                const isCurrentUser = managedUser.id === user?.id;
                const isBusy = busyUserId === managedUser.id;
                return (
                  <div key={managedUser.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{managedUser.email}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {isNl ? 'Aangemaakt' : 'Created'} {formatDate(managedUser.created_at)} · {isNl ? 'Laatste login' : 'Last sign-in'} {formatDate(managedUser.last_sign_in_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRoleChange(managedUser)}
                        disabled={isCurrentUser || isBusy}
                        title={isCurrentUser ? (isNl ? 'Je eigen adminrol kan niet worden ingetrokken' : 'You cannot remove your own admin role') : undefined}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          managedUser.role === 'admin'
                            ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {isBusy ? <Loader2 size={12} className="animate-spin" /> : managedUser.role === 'admin' ? <Check size={12} /> : <Shield size={12} />}
                        {managedUser.role === 'admin' ? 'Admin' : (isNl ? 'Admin maken' : 'Make admin')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(managedUser)}
                        disabled={isCurrentUser || isBusy}
                        title={isCurrentUser ? (isNl ? 'Je eigen account kan niet worden verwijderd' : 'You cannot delete your own account') : undefined}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium text-slate-600 border-slate-200 bg-slate-50 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={12} />
                        {isNl ? 'Verwijderen' : 'Delete'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {(error || success) && (
        <div className={`mt-6 px-4 py-3 rounded-lg border text-sm ${error ? 'bg-red-50 text-red-700 border-red-200' : 'bg-teal-50 text-teal-700 border-teal-200'}`}>
          {error || success}
        </div>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-6">
            <h3 className="text-lg font-semibold text-slate-900">{isNl ? 'Gebruiker verwijderen?' : 'Delete user?'}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {isNl
                ? `Dit verwijdert ${pendingDelete.email} definitief, samen met alle onderzoeksvragen, posts en instellingen van deze gebruiker. Dit kan niet ongedaan worden gemaakt.`
                : `This permanently deletes ${pendingDelete.email}, together with all their research topics, posts, and settings. This cannot be undone.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                {isNl ? 'Annuleren' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busyUserId !== null}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
              >
                {busyUserId !== null ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                {isNl ? 'Definitief verwijderen' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
