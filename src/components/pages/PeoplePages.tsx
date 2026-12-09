'use client';

import { Pencil, Plus, Search, ShieldCheck, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  apiError,
  createAdmin,
  getAdmins,
  getPlayer,
  getPlayers,
  setPlayerStatus,
  updateAdmin,
} from '@/services/api';
import { useAuth } from '@/context/auth';
import type { AdminAccount, AdminPermission, Player, Transaction } from '@/types/admin';
import { Card, ConfirmDialog, Currency, EmptyState, Feedback, PageHeader, Pager, StatusBadge, useRefreshListener } from '@/components/ui';

type PlayerDetails = {
  user: Player;
  transactions: Pick<Transaction, 'id' | 'type' | 'amount' | 'description' | 'createdAt'>[];
};

export function PlayersPage() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  return <PlayersDirectory key={initialSearch} initialSearch={initialSearch} />;
}

function PlayersDirectory({ initialSearch }: { initialSearch: string }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selected, setSelected] = useState<PlayerDetails | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState(initialSearch);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<Player | null>(null);
  const limit = 20;

  const refresh = useCallback(async () => {
    try {
      const result = await getPlayers({ search: appliedSearch, page, limit });
      setPlayers(result.users);
      setTotal(result.total);
      setError('');
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, page]);

  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  const searchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };
  const showDetails = async (player: Player) => {
    setBusy(player.id);
    try {
      setSelected(await getPlayer(player.id));
      setError('');
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setBusy('');
    }
  };
  const changeStatus = async () => {
    if (!confirm) return;
    setBusy(confirm.id);
    try {
      await setPlayerStatus(confirm.id, confirm.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
      setConfirm(null);
      await refresh();
      if (selected?.user.id === confirm.id) setSelected(await getPlayer(confirm.id));
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <PageHeader title="Players" subtitle="Search player records, review account activity, and manage account access." />
      <Feedback error={error} />
      <Card title="Player directory" action={<span className="subtle">{total.toLocaleString()} players</span>}>
        <form className="toolbar p-4 pb-0" onSubmit={searchSubmit}>
          <label className="relative min-w-[220px] flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Username or Telegram ID" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <button type="submit" className="primary-button">Search</button>
        </form>
        <div className="table-wrap">
          {loading && !players.length ? <div className="p-4"><div className="skeleton" /></div> : players.length ? <table className="data-table">
            <thead><tr><th>Player</th><th>Telegram ID</th><th>Status</th><th>Wallet</th><th>Games / Wins</th><th>Registered</th><th>Actions</th></tr></thead>
            <tbody>{players.map((player) => <tr key={player.id}>
              <td className="font-semibold text-slate-700">{player.username}</td><td>{player.telegramId || '—'}</td><td><StatusBadge value={player.status} /></td>
              <td><Currency value={player.walletBalance} /></td><td>{player.stats.gamesPlayed} / {player.stats.wins}</td>
              <td>{new Date(player.createdAt).toLocaleDateString()}</td>
              <td><div className="flex gap-2">
                <button className="secondary-button" type="button" disabled={Boolean(busy)} onClick={() => void showDetails(player)}>{busy === player.id ? 'Loading…' : 'Details'}</button>
                <button className={player.status === 'ACTIVE' ? 'danger-button' : 'success-button'} type="button" disabled={Boolean(busy)} onClick={() => setConfirm(player)}>{player.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</button>
              </div></td>
            </tr>)}</tbody>
          </table> : <EmptyState>No player records match your search.</EmptyState>}
        </div>
        <Pager page={page} limit={limit} total={total} onPage={setPage} />
      </Card>
      {selected ? <div className="mt-4"><Card title={`Player profile · ${selected.user.username}`} action={<button className="secondary-button" type="button" onClick={() => setSelected(null)}>Close details</button>}>
        <div className="card-body grid gap-5 md:grid-cols-3">
          <div className="md:col-span-1"><div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700"><UserRound size={17} />Account details</div>
            <div className="grid gap-3 text-[11px] text-slate-500">
              <div>Player ID <strong className="block mt-1 break-all text-slate-700">{selected.user.id}</strong></div>
              <div>Telegram ID <strong className="block mt-1 text-slate-700">{selected.user.telegramId || '—'}</strong></div>
              <div>Status <div className="mt-1"><StatusBadge value={selected.user.status} /></div></div>
              <div>Wallet <strong className="block mt-1 text-slate-700"><Currency value={selected.user.walletBalance} /></strong></div>
              <div>Games / Wins <strong className="block mt-1 text-slate-700">{selected.user.stats.gamesPlayed} / {selected.user.stats.wins}</strong></div>
              <div>Registered <strong className="block mt-1 text-slate-700">{new Date(selected.user.createdAt).toLocaleString()}</strong></div>
            </div>
          </div>
          <div className="md:col-span-2"><div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700"><ShieldCheck size={17} />Recent wallet transactions</div>
            {selected.transactions.length ? selected.transactions.map((transaction) => <div key={transaction.id} className="list-row">
              <div><div className="list-title">{transaction.type} · {transaction.description}</div><div className="list-subtitle">{new Date(transaction.createdAt).toLocaleString()}</div></div>
              <strong className={transaction.amount < 0 ? 'text-rose-600' : 'text-emerald-700'}><Currency value={transaction.amount} /></strong>
            </div>) : <EmptyState>No transaction history is available.</EmptyState>}
          </div>
        </div>
      </Card></div> : null}
      {confirm ? <ConfirmDialog
        title={`${confirm.status === 'ACTIVE' ? 'Suspend' : 'Activate'} ${confirm.username}?`}
        description={confirm.status === 'ACTIVE' ? 'This blocks the player from joining new rounds and submitting payments. Existing records remain unchanged.' : 'This restores access to the player account.'}
        confirmLabel={confirm.status === 'ACTIVE' ? 'Suspend player' : 'Activate player'}
        tone={confirm.status === 'ACTIVE' ? 'danger' : 'primary'}
        busy={busy === confirm.id}
        onClose={() => setConfirm(null)}
        onConfirm={() => void changeStatus()}
      /> : null}
    </>
  );
}

const permissions: { id: AdminPermission; label: string; group: string }[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview' },
  { id: 'players:read', label: 'View players', group: 'Players' },
  { id: 'players:manage', label: 'Change player status', group: 'Players' },
  { id: 'games:read', label: 'View rooms', group: 'Games' },
  { id: 'games:manage', label: 'Change room stakes', group: 'Games' },
  { id: 'transactions:read', label: 'View transactions', group: 'Finance' },
  { id: 'payments:read', label: 'View requests', group: 'Finance' },
  { id: 'payments:review', label: 'Review payments', group: 'Finance' },
  { id: 'security:read', label: 'View alerts and audit', group: 'Security' },
  { id: 'security:manage', label: 'Resolve alerts', group: 'Security' },
  { id: 'settings:read', label: 'View settings', group: 'Settings' },
  { id: 'settings:manage', label: 'Edit fairness monitor', group: 'Settings' },
  { id: 'notifications:read', label: 'View campaign history', group: 'Messaging' },
  { id: 'notifications:send', label: 'Publish notifications', group: 'Messaging' },
  { id: 'ads:read', label: 'View ads inventory', group: 'Ads' },
  { id: 'ads:manage', label: 'Manage ads inventory', group: 'Ads' },
];

export function AdminsPage() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [search, setSearch] = useState('');
  const [appliedAdminSearch, setAppliedAdminSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<AdminAccount | null>(null);
  const [username, setUsername] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<AdminPermission[]>(['dashboard']);
  const [status, setStatus] = useState<AdminAccount['status']>('ACTIVE');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingStatus, setPendingStatus] = useState<AdminAccount | null>(null);

  const refresh = useCallback(async () => {
    if (user?.role !== 'SUPER_ADMIN') {
      return;
    }
    try {
      const result = await getAdmins({ search: appliedAdminSearch, page, limit: 20 });
      setAdmins(result.admins);
      setTotal(result.total);
      setError('');
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [appliedAdminSearch, page, user?.role]);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  const startCreate = () => {
    setSelected(null);
    setUsername('');
    setLogin('');
    setPassword('');
    setSelectedPermissions(['dashboard']);
    setStatus('ACTIVE');
    setSuccess('');
  };
  const startEdit = (admin: AdminAccount) => {
    setSelected(admin);
    setUsername(admin.username);
    setLogin(admin.login);
    setPassword('');
    setSelectedPermissions(admin.permissions);
    setStatus(admin.status);
    setSuccess('');
  };
  const togglePermission = (item: AdminPermission) => setSelectedPermissions((current) =>
    current.includes(item) ? current.filter((value) => value !== item) : [...current, item]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      if (selected) {
        await updateAdmin(selected.id, {
          username,
          login,
          ...(password ? { password } : {}),
          permissions: selectedPermissions,
          status,
        });
        setSuccess('Administrator account updated.');
      } else {
        await createAdmin({ username, login, password, permissions: selectedPermissions });
        setSuccess('Administrator created. Share the initial password through a secure channel.');
      }
      setPassword('');
      await refresh();
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setBusy(false);
    }
  };
  const saveStatus = async () => {
    if (!pendingStatus) return;
    setBusy(true);
    try {
      await updateAdmin(pendingStatus.id, { status: pendingStatus.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' });
      setPendingStatus(null);
      await refresh();
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setBusy(false);
    }
  };

  if (user?.role !== 'SUPER_ADMIN') {
    return <><PageHeader title="Admin management" subtitle="Administrator accounts and role permissions." /><Card title="Super Admin access required"><EmptyState>Only the Super Admin can create, edit, or deactivate administrator accounts.</EmptyState></Card></>;
  }

  return (
    <>
      <PageHeader title="Admin management" subtitle="Create named admin accounts and grant only the module permissions they need." action={<button className="primary-button" type="button" onClick={startCreate}><Plus size={14} />New administrator</button>} />
      <Feedback error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />
      <div className="two-column">
        <Card title={selected ? `Edit · ${selected.username}` : 'Administrator form'}>
          <form className="card-body grid gap-4" onSubmit={submit}>
            <label className="field">Display name<input className="input" minLength={2} maxLength={40} required value={username} onChange={(event) => setUsername(event.target.value)} /></label>
            <label className="field">Login username<input className="input" minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]+" required value={login} onChange={(event) => setLogin(event.target.value)} /></label>
            <label className="field">{selected ? 'New password (leave blank to keep current)' : 'Initial password'}
              <input className="input" autoComplete="new-password" type="password" minLength={selected && !password ? undefined : 12} maxLength={128} required={!selected} value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <div>
              <div className="mb-2 text-[10px] font-bold text-slate-600">Permissions</div>
              <div className="permission-list">{permissions.map((item) => <label className="permission-check" key={item.id}>
                <input type="checkbox" checked={selectedPermissions.includes(item.id)} onChange={() => togglePermission(item.id)} />
                <span>{item.label}</span>
              </label>)}</div>
            </div>
            {selected ? <label className="field">Account status<select className="select" value={status} onChange={(event) => setStatus(event.target.value as AdminAccount['status'])}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select></label> : null}
            <div className="flex gap-2">
              <button type="submit" className="primary-button" disabled={busy}>{busy ? 'Saving…' : selected ? 'Save changes' : 'Create administrator'}</button>
              {selected ? <button className="secondary-button" type="button" onClick={startCreate}>Cancel edit</button> : null}
            </div>
            <p className="m-0 text-[10px] leading-4 text-slate-400">Passwords are scrypt-hashed by the backend and cannot be viewed later. All changes are recorded in the audit log.</p>
          </form>
        </Card>
        <Card title="Administrators" action={<form onSubmit={(event) => { event.preventDefault(); setPage(1); setAppliedAdminSearch(search.trim()); }} className="flex gap-2"><input className="input h-8 w-40" placeholder="Search admins" value={search} onChange={(event) => setSearch(event.target.value)} /><button className="secondary-button" type="submit"><Search size={13} /></button></form>}>
          <div className="card-body">
            {loading ? <div className="skeleton" /> : admins.length ? admins.map((admin) => <div className="list-row" key={admin.id}>
              <div className="min-w-0"><div className="list-title">{admin.username} <StatusBadge value={admin.status} /></div><div className="list-subtitle">Login: {admin.login} · {admin.permissions.length} permissions</div></div>
              <div className="flex gap-2">
                <button className="secondary-button" type="button" onClick={() => startEdit(admin)}><Pencil size={13} />Edit</button>
                <button className={admin.status === 'ACTIVE' ? 'danger-button' : 'success-button'} type="button" onClick={() => setPendingStatus(admin)}>{admin.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</button>
              </div>
            </div>) : <EmptyState>No named administrator accounts found.</EmptyState>}
          </div>
          <Pager page={page} limit={20} total={total} onPage={setPage} />
        </Card>
      </div>
      {pendingStatus ? <ConfirmDialog
        title={`${pendingStatus.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${pendingStatus.username}?`}
        description="Deactivated accounts cannot sign in or use admin APIs. Their audit history is retained."
        confirmLabel={pendingStatus.status === 'ACTIVE' ? 'Deactivate account' : 'Activate account'}
        tone={pendingStatus.status === 'ACTIVE' ? 'danger' : 'primary'}
        busy={busy}
        onClose={() => setPendingStatus(null)}
        onConfirm={() => void saveStatus()}
      /> : null}
    </>
  );
}
