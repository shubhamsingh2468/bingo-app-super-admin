'use client';

import { AlertTriangle, Check, Clock3, Pencil, Plus, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  apiError,
  createAdvertisement,
  deleteAdvertisement,
  getAdvertisements,
  getAlerts,
  getAuditLogs,
  getPayments,
  getNotificationCampaigns,
  getRooms,
  getTransactions,
  publishNotification,
  reviewPayment,
  updateAdvertisement,
  updateAlert,
  updateRoomStake,
} from '@/services/api';
import { useAuth } from '@/context/auth';
import type { AdminAlert, Advertisement, AuditLog, NotificationCampaign, PaymentRequest, Room, Transaction } from '@/types/admin';
import { Card, ConfirmDialog, Currency, EmptyState, Feedback, PageHeader, Pager, StatusBadge, useRefreshListener } from '@/components/ui';

const stakes = [10, 20, 50, 100, 500, 1000];
const endOfDay = (date: string) => date ? `${date}T23:59:59.999Z` : undefined;

export function GamesPage() {
  const { can } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [stakeEdits, setStakeEdits] = useState<Record<string, number>>({});

  const refresh = useCallback(async () => {
    try {
      const result = await getRooms();
      setRooms(result.rooms);
      setStakeEdits(Object.fromEntries(result.rooms.map((room) => [room.id, room.stake])));
      setError('');
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  const saveStake = async (room: Room) => {
    setBusy(room.id);
    try {
      await updateRoomStake(room.id, stakeEdits[room.id]);
      await refresh();
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(''); }
  };
  const liveRooms = rooms.filter((room) => ['COUNTDOWN', 'PLAYING'].includes(room.status));

  return <>
    <PageHeader title="Games & rooms" subtitle="Inspect active rounds and change a room stake only between rounds before players join." />
    <Feedback error={error} />
    <div className="notice-banner mb-4"><AlertTriangle size={15} /><span>Round reset, forced-start, and game initialization controls are not available in the backend. Live calls and game state remain server-managed.</span></div>
    <div className="stats-grid">
      <Stat label="Rooms" value={rooms.length} /><Stat label="Active rounds" value={liveRooms.length} /><Stat label="Players in active rounds" value={liveRooms.reduce((sum, room) => sum + room.players, 0)} /><Stat label="Called numbers" value={liveRooms.reduce((sum, room) => sum + room.calledNumbers.length, 0)} />
    </div>
    <Card title="Game rooms" action={<span className="subtle">Bots are disabled</span>}>
      <div className="table-wrap">{loading ? <div className="card-body"><div className="skeleton" /></div> : rooms.length ? <table className="data-table">
        <thead><tr><th>Stake / round</th><th>Status</th><th>Players</th><th>Prize pool</th><th>Calls</th><th>Latest call</th><th>Winners</th><th>Room controls</th></tr></thead>
        <tbody>{rooms.map((room) => <tr key={room.id}>
          <td><strong>{room.stake} ETB</strong><div className="list-subtitle">Round {room.roundNumber}</div></td><td><StatusBadge value={room.status} /></td>
          <td>{room.players}</td><td><Currency value={room.prizePool} /></td><td>{room.calledNumbers.length}</td><td>{room.currentNumber ?? '—'}</td>
          <td>{room.winners.length ? room.winners.map((winner) => `${winner.username} (${winner.cardNumber})`).join(', ') : '—'}</td>
          <td>{can('games:manage') ? <div className="flex items-center gap-2">
            <select className="select h-[34px] min-h-[34px] w-24 px-2 py-1" aria-label={`Stake for room ${room.stake}`} value={stakeEdits[room.id] ?? room.stake} disabled={room.status !== 'WAITING' || room.players > 0 || busy === room.id} onChange={(event) => setStakeEdits((current) => ({ ...current, [room.id]: Number(event.target.value) }))}>
              {stakes.map((stake) => <option value={stake} key={stake}>{stake} ETB</option>)}
            </select>
            <button type="button" className="secondary-button" disabled={room.status !== 'WAITING' || room.players > 0 || stakeEdits[room.id] === room.stake || busy === room.id} onClick={() => void saveStake(room)}>{busy === room.id ? 'Saving…' : 'Save'}</button>
          </div> : <span className="subtle">Read only</span>}</td>
        </tr>)}</tbody>
      </table> : <EmptyState>No game rooms are available.</EmptyState>}</div>
    </Card>
  </>;
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return <article className="stat-card"><div className="stat-top">{label}</div><div className="stat-value">{value}</div></article>;
}

export function TransactionsPage() {
  const [rows, setRows] = useState<Transaction[]>([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState<Transaction['type'] | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const limit = 25;

  const refresh = useCallback(async () => {
    try {
      const result = await getTransactions({ search, type, from, to: endOfDay(to), page, limit });
      setRows(result.transactions);
      setTotal(result.total);
      setError('');
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, [search, type, from, to, page]);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  return <>
    <PageHeader title="Transactions" subtitle="Filter the append-only wallet ledger by player, transaction type, and date." />
    <Feedback error={error} />
    <Card title="Wallet ledger" action={<span className="subtle">{total.toLocaleString()} records</span>}>
      <form className="toolbar p-4 pb-0" onSubmit={(event: FormEvent) => { event.preventDefault(); setPage(1); void refresh(); }}>
        <label className="relative min-w-[180px] flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Player or description" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <select className="select w-36" value={type} onChange={(event) => { setType(event.target.value as Transaction['type'] | ''); setPage(1); }}><option value="">All types</option>{['STAKE', 'PAYOUT', 'DEPOSIT', 'WITHDRAWAL', 'REFUND'].map((item) => <option key={item}>{item}</option>)}</select>
        <input aria-label="From date" className="input w-36" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} />
        <input aria-label="To date" className="input w-36" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} />
        <button className="secondary-button" type="submit">Search</button>
      </form>
      <div className="table-wrap">{loading && !rows.length ? <div className="card-body"><div className="skeleton" /></div> : rows.length ? <table className="data-table">
        <thead><tr><th>Player</th><th>Type</th><th>Description</th><th>Amount</th><th>Date</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}><td className="font-semibold">{row.username}</td><td><StatusBadge value={row.type} /></td><td>{row.description}</td><td className={row.amount < 0 ? 'text-rose-600' : 'text-emerald-700'}><Currency value={row.amount} /></td><td>{new Date(row.createdAt).toLocaleString()}</td></tr>)}</tbody>
      </table> : <EmptyState>No transactions match the filters.</EmptyState>}</div>
      <Pager page={page} limit={limit} total={total} onPage={setPage} />
    </Card>
  </>;
}

export function PaymentsPage({ type }: { type: PaymentRequest['type'] }) {
  const { can } = useAuth();
  const [rows, setRows] = useState<PaymentRequest[]>([]);
  const [status, setStatus] = useState<PaymentRequest['status'] | ''>('PENDING');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewing, setReviewing] = useState<PaymentRequest | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [reviewNote, setReviewNote] = useState('');
  const [settlementReference, setSettlementReference] = useState('');
  const [busy, setBusy] = useState(false);
  const limit = 25;
  const refresh = useCallback(async () => {
    try {
      const result = await getPayments({ type, status, search, from, to: endOfDay(to), page, limit });
      setRows(result.requests);
      setTotal(result.total);
      setError('');
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, [type, status, search, from, to, page]);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  const openReview = (request: PaymentRequest) => {
    setReviewing(request);
    setDecision('APPROVED');
    setReviewNote('');
    setSettlementReference('');
  };
  const needsReference = type === 'WITHDRAWAL' && decision === 'APPROVED';
  const submitReview = async () => {
    if (!reviewing) return;
    if (needsReference && settlementReference.trim().length < 6) {
      setError('Enter the payout settlement reference (at least 6 characters) before approval.');
      return;
    }
    setBusy(true);
    try {
      await reviewPayment(reviewing.id, { status: decision, reviewNote, settlementReference });
      setReviewing(null);
      await refresh();
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(false); }
  };

  return <>
    <PageHeader title={type === 'WITHDRAWAL' ? 'Withdrawals' : 'Deposits'} subtitle={type === 'WITHDRAWAL' ? 'Review payout requests; record the provider settlement reference when approving.' : 'Verify deposit requests before crediting the player wallet.'} />
    <Feedback error={error} />
    <div className="notice-banner mb-4"><Clock3 size={15} /><span>Payment gateway status: not integrated. Reviews apply the existing ledger and wallet rules; withdrawals require an external settlement reference.</span></div>
    <Card title={`${type === 'WITHDRAWAL' ? 'Withdrawal' : 'Deposit'} requests`} action={<span className="subtle">{total.toLocaleString()} requests</span>}>
      <div className="toolbar p-4 pb-0">
        <label className="relative min-w-[170px] flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Player, reference, or request ID" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { setPage(1); void refresh(); } }} /></label>
        <select className="select w-36" value={status} onChange={(event) => { setStatus(event.target.value as PaymentRequest['status'] | ''); setPage(1); }}><option value="">All statuses</option>{['PENDING', 'APPROVED', 'REJECTED'].map((item) => <option key={item}>{item}</option>)}</select>
        <input aria-label="From date" className="input w-36" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} />
        <input aria-label="To date" className="input w-36" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} />
        <button className="secondary-button" type="button" onClick={() => { setPage(1); void refresh(); }}>Filter</button>
      </div>
      <div className="table-wrap">{loading && !rows.length ? <div className="card-body"><div className="skeleton" /></div> : rows.length ? <table className="data-table">
        <thead><tr><th>Player</th><th>Amount</th><th>Status</th><th>{type === 'DEPOSIT' ? 'Provider reference' : 'Destination'}</th><th>Settlement</th><th>Requested</th><th>Review</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}>
          <td><strong>{row.username}</strong><div className="list-subtitle">{row.telegramId}</div></td><td><Currency value={row.amount} /></td><td><StatusBadge value={row.status} /></td>
          <td className="max-w-52 break-all">{type === 'DEPOSIT' ? row.providerReference || '—' : row.payoutDestination || '—'}</td><td>{row.settlementReference || '—'}</td>
          <td>{new Date(row.createdAt).toLocaleString()} {row.reviewedAt ? <div className="list-subtitle">Reviewed {new Date(row.reviewedAt).toLocaleString()}</div> : null}</td>
          <td>{row.status === 'PENDING' && can('payments:review') ? <button className="primary-button" type="button" onClick={() => openReview(row)}>Review</button> : row.reviewNote || '—'}</td>
        </tr>)}</tbody>
      </table> : <EmptyState>No payment requests match the filters.</EmptyState>}</div>
      <Pager page={page} limit={limit} total={total} onPage={setPage} />
    </Card>
    {reviewing ? <ConfirmDialog
      title={`${decision === 'APPROVED' ? 'Approve' : 'Reject'} ${type.toLowerCase()}?`}
      description={`Request from ${reviewing.username} for ${new Intl.NumberFormat(undefined, { style: 'currency', currency: 'ETB' }).format(reviewing.amount)}.`}
      confirmLabel={decision === 'APPROVED' ? 'Approve request' : 'Reject request'}
      busy={busy}
      onClose={() => setReviewing(null)}
      onConfirm={() => void submitReview()}
    >
      <label className="field">Decision<select className="select" value={decision} onChange={(event) => setDecision(event.target.value as 'APPROVED' | 'REJECTED')}><option value="APPROVED">Approve</option><option value="REJECTED">Reject</option></select></label>
      {needsReference ? <label className="field">Settlement reference (required for payout)<input className="input" minLength={6} maxLength={120} required value={settlementReference} onChange={(event) => setSettlementReference(event.target.value)} /></label> : null}
      <label className="field">Review note (optional)<textarea className="textarea" maxLength={500} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
      {type === 'DEPOSIT' && decision === 'APPROVED' ? <p className="m-0 text-[10px] text-amber-700">Approving this deposit credits the player’s wallet and creates a ledger entry.</p> : null}
    </ConfirmDialog> : null}
  </>;
}

export function SecurityPage() {
  const { can } = useAuth();
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [status, setStatus] = useState<AdminAlert['status'] | ''>('OPEN');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const refresh = useCallback(async () => {
    try {
      const [alertResult, auditResult] = await Promise.all([getAlerts({ status }), getAuditLogs()]);
      setAlerts(alertResult.alerts);
      setLogs(auditResult.logs);
      setError('');
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, [status]);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });
  const updateStatus = async (alert: AdminAlert, nextStatus: 'REVIEWED' | 'RESOLVED') => {
    setBusy(alert.id);
    try { await updateAlert(alert.id, nextStatus); await refresh(); }
    catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(''); }
  };

  return <>
    <PageHeader title="Security & audit" subtitle="Review persisted game-integrity alerts and the admin audit trail." />
    <Feedback error={error} />
    <div className="two-column">
      <Card title="Integrity alerts" action={<select aria-label="Alert status" className="select h-8 min-h-8 py-1" value={status} onChange={(event) => setStatus(event.target.value as AdminAlert['status'] | '')}><option value="">All</option><option value="OPEN">Open</option><option value="REVIEWED">Reviewed</option><option value="RESOLVED">Resolved</option></select>}>
        <div className="card-body">{loading ? <div className="skeleton" /> : alerts.length ? alerts.map((alert) => <div className="list-row items-start" key={alert.id}>
          <div className="min-w-0"><div className="mb-1 flex flex-wrap items-center gap-2"><span className="list-title">{alert.category}</span><StatusBadge value={alert.severity} /><StatusBadge value={alert.status} /></div><div className="list-subtitle">{alert.message}</div><div className="list-subtitle">{alert.username || 'Unknown player'} · {alert.telegramId || 'No Telegram ID'} · {new Date(alert.createdAt).toLocaleString()}</div></div>
          {alert.status !== 'RESOLVED' && can('security:manage') ? <div className="flex shrink-0 gap-1">
            {alert.status === 'OPEN' ? <button className="secondary-button" type="button" disabled={busy === alert.id} onClick={() => void updateStatus(alert, 'REVIEWED')} aria-label="Mark reviewed"><Check size={14} /></button> : null}
            <button className="success-button" type="button" disabled={busy === alert.id} onClick={() => void updateStatus(alert, 'RESOLVED')}>Resolve</button>
          </div> : null}
        </div>) : <EmptyState>No alerts match this status.</EmptyState>}</div>
      </Card>
      <Card title="Admin audit log" action={<span className="subtle">Latest 100 records</span>}>
        <div className="card-body">{loading ? <div className="skeleton" /> : logs.length ? logs.map((log) => <details className="audit-entry" key={log.id}>
          <summary><span><strong>{log.action.replaceAll('_', ' ')}</strong><small>{log.actor} · {new Date(log.createdAt).toLocaleString()}</small></span><span>{log.targetType} · {log.targetId}</span></summary>
          <pre>{JSON.stringify(log.details, null, 2)}</pre>
        </details>) : <EmptyState>No audit records are available.</EmptyState>}</div>
      </Card>
    </div>
  </>;
}

export function NotificationsPage() {
  const { can } = useAuth();
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<'ALL_PLAYERS' | 'ACTIVE_PLAYERS'>('ALL_PLAYERS');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const refresh = useCallback(async () => {
    try { setCampaigns((await getNotificationCampaigns()).campaigns); setError(''); }
    catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });
  const send = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const result = await publishNotification({ title, content, audience });
      setSuccess(`Published to ${result.campaign.targetCount} player inbox${result.campaign.targetCount === 1 ? '' : 'es'}.`);
      setTitle('');
      setContent('');
      await refresh();
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(false); }
  };
  return <>
    <PageHeader title="Notifications" subtitle="Publish an in-app inbox message to active players. This does not send push notifications." />
    <Feedback error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />
    <div className="two-column">
      <Card title="Publish an in-app announcement">
        <form className="card-body grid gap-4" onSubmit={send}>
          <label className="field">Title<input className="input" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="field">Message<textarea className="textarea" required maxLength={2000} value={content} onChange={(event) => setContent(event.target.value)} /></label>
          <label className="field">Audience<select className="select" value={audience} onChange={(event) => setAudience(event.target.value as typeof audience)}><option value="ALL_PLAYERS">All active player accounts</option><option value="ACTIVE_PLAYERS">Players in live game rounds</option></select></label>
          <div className="notice-banner"><span>Messages are stored in player inboxes. Browser push delivery is not configured.</span></div>
          {can('notifications:send') ? <button className="primary-button justify-self-start" type="submit" disabled={busy}>{busy ? 'Publishing…' : 'Publish announcement'}</button> : <p className="subtle">You have read-only campaign access.</p>}
        </form>
      </Card>
      <Card title="Campaign history" action={<span className="subtle">Latest 100</span>}>
        <div className="card-body">{loading ? <div className="skeleton" /> : campaigns.length ? campaigns.map((campaign) => <div className="list-row items-start" key={campaign.id}>
          <div className="min-w-0"><div className="list-title">{campaign.title} <StatusBadge value={campaign.status} /></div><div className="list-subtitle">{campaign.content}</div><div className="list-subtitle">{campaign.audience.replaceAll('_', ' ')} · {campaign.targetCount} recipients · {campaign.createdBy} · {new Date(campaign.createdAt).toLocaleString()}</div></div>
        </div>) : <EmptyState>No notifications have been published.</EmptyState>}</div>
      </Card>
    </div>
  </>;
}

export function AdsPage() {
  const { can } = useAuth();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [selected, setSelected] = useState<Advertisement | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [status, setStatus] = useState<Advertisement['status']>('DRAFT');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Advertisement | null>(null);
  const refresh = useCallback(async () => {
    try { setAds((await getAdvertisements()).ads); setError(''); }
    catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });
  const reset = () => {
    setSelected(null); setTitle(''); setContent(''); setImageUrl(''); setDestinationUrl('');
    setStatus('DRAFT'); setStartsAt(''); setEndsAt(''); setSuccess('');
  };
  const edit = (ad: Advertisement) => {
    setSelected(ad); setTitle(ad.title); setContent(ad.content); setImageUrl(ad.imageUrl);
    setDestinationUrl(ad.destinationUrl); setStatus(ad.status);
    setStartsAt(ad.startsAt?.slice(0, 10) || ''); setEndsAt(ad.endsAt?.slice(0, 10) || '');
    setSuccess('');
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(''); setSuccess('');
    const input = {
      title, content, imageUrl, destinationUrl, status,
      startsAt: startsAt ? new Date(`${startsAt}T00:00:00`).toISOString() : undefined,
      endsAt: endsAt ? new Date(`${endsAt}T23:59:59`).toISOString() : undefined,
    };
    try {
      if (selected) await updateAdvertisement(selected.id, input);
      else await createAdvertisement(input);
      setSuccess(selected ? 'Advertisement updated.' : 'Advertisement created.');
      reset();
      await refresh();
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteAdvertisement(deleteTarget.id);
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) reset();
      await refresh();
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(false); }
  };

  return <>
    <PageHeader title="Ads inventory" subtitle="Manage ad records for future use. No player-facing ad placement is currently connected." action={can('ads:manage') ? <button type="button" className="secondary-button" onClick={reset}><Plus size={14} />New ad</button> : undefined} />
    <Feedback error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />
    <div className="notice-banner mb-4"><AlertTriangle size={15} /><span>Ads are inventory only: publishing an active record does not display ads inside the player app.</span></div>
    <div className="two-column">
      <Card title={selected ? `Edit · ${selected.title}` : 'Advertisement details'}>
        {can('ads:manage') ? <form className="card-body grid gap-4" onSubmit={submit}>
          <label className="field">Title<input className="input" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="field">Content<textarea className="textarea" required maxLength={2000} value={content} onChange={(event) => setContent(event.target.value)} /></label>
          <label className="field">Image URL<input className="input" type="url" maxLength={1000} value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} /></label>
          <label className="field">Destination URL<input className="input" type="url" maxLength={1000} value={destinationUrl} onChange={(event) => setDestinationUrl(event.target.value)} /></label>
          <label className="field">Status<select className="select" value={status} onChange={(event) => setStatus(event.target.value as Advertisement['status'])}><option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option></select></label>
          <div className="form-grid"><label className="field">Starts<input className="input" type="date" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></label><label className="field">Ends<input className="input" type="date" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></label></div>
          <div className="flex gap-2"><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : selected ? 'Save changes' : 'Create ad record'}</button>{selected ? <button className="secondary-button" type="button" onClick={reset}>Cancel</button> : null}</div>
        </form> : <EmptyState>You have read-only access to advertisement inventory.</EmptyState>}
      </Card>
      <Card title="Ad records">
        <div className="card-body">{loading ? <div className="skeleton" /> : ads.length ? ads.map((ad) => <div className="list-row" key={ad.id}>
          <div className="min-w-0"><div className="list-title">{ad.title} <StatusBadge value={ad.status} /></div><div className="list-subtitle">{ad.content}</div><div className="list-subtitle">Updated {new Date(ad.updatedAt).toLocaleString()} · {ad.createdBy}</div></div>
          {can('ads:manage') ? <div className="flex shrink-0 gap-1"><button className="secondary-button" type="button" onClick={() => edit(ad)}><Pencil size={13} />Edit</button><button className="danger-button" type="button" aria-label={`Delete ${ad.title}`} onClick={() => setDeleteTarget(ad)}><X size={14} /></button></div> : null}
        </div>) : <EmptyState>No ad records have been created.</EmptyState>}</div>
      </Card>
    </div>
    {deleteTarget ? <ConfirmDialog title={`Delete ${deleteTarget.title}?`} description="This removes the ad inventory record permanently." confirmLabel="Delete ad" tone="danger" busy={busy} onClose={() => setDeleteTarget(null)} onConfirm={() => void remove()} /> : null}
  </>;
}
