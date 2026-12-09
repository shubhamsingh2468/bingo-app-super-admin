'use client';

import {
  Activity,
  Banknote,
  CircleDollarSign,
  Gamepad2,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDashboard, apiError } from '@/services/api';
import { useAdminLive } from '@/context/live';
import type { AdminDashboard } from '@/types/admin';
import { Card, Currency, EmptyState, Feedback, PageHeader, StatusBadge, useRefreshListener } from '@/components/ui';

const statIcons = [Banknote, Wallet, CircleDollarSign, Users];

export function DashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { rooms: liveRooms, alerts: liveAlerts, connected } = useAdminLive();

  const refresh = useCallback(async () => {
    try {
      setData(await getDashboard());
      setError('');
    } catch (requestError) {
      setError(apiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  if (loading && !data) {
    return <><PageHeader title="Dashboard" subtitle="Live financial and room operations." /><div className="stats-grid">{Array.from({ length: 8 }, (_, index) => <div key={index} className="skeleton" />)}</div></>;
  }
  if (!data) return <><PageHeader title="Dashboard" subtitle="Live financial and room operations." /><Feedback error={error} /><Card title="Dashboard unavailable"><EmptyState>Refresh the page after the backend connection is restored.</EmptyState></Card></>;

  const mainStats = [
    { label: 'Total deposits', value: <Currency value={data.finance.totalDeposits} />, note: 'Verified ledger credits' },
    { label: 'Total withdrawals', value: <Currency value={data.finance.totalWithdrawals} />, note: 'Approved withdrawals' },
    { label: 'Net house profit', value: <Currency value={data.finance.netHouseProfit} />, note: 'Stakes minus game payouts' },
    { label: 'Active players', value: data.activePlayers.toLocaleString(), note: 'Players in live rounds' },
  ];
  const extraStats = [
    { label: 'Total stakes', value: <Currency value={data.finance.totalStakes} />, note: 'Recorded in the ledger', icon: CircleDollarSign },
    { label: 'Active game rooms', value: (liveRooms.length ? liveRooms : data.rooms).filter((room) => ['COUNTDOWN', 'PLAYING'].includes(room.status)).length, note: 'Waiting and ended rooms excluded', icon: Gamepad2 },
    { label: 'Bot precision', value: 'N/A', note: 'Bot gameplay is disabled', icon: Activity },
    { label: 'Active streams', value: 'N/A', note: 'Stream tracking is not configured', icon: Activity },
  ];
  const rooms = liveRooms.length ? liveRooms : data.rooms;
  const statsIcon = statIcons;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Statistics overview and current GOOD BINGO operations." action={<button className="secondary-button" type="button" onClick={() => void refresh()}>Refresh</button>} />
      <Feedback error={error} />
      <div className="stats-grid">
        {mainStats.map((stat, index) => {
          const Icon = statsIcon[index];
          return (
            <article key={stat.label} className="stat-card">
              <div className="stat-top"><span>{stat.label}</span><span className="stat-icon"><Icon size={16} /></span></div>
              <div className="stat-value">{stat.value}</div><div className="stat-note">{stat.note}</div>
            </article>
          );
        })}
      </div>
      <div className="stats-grid">
        {extraStats.map((stat) => <article key={stat.label} className="stat-card">
          <div className="stat-top"><span>{stat.label}</span><span className="stat-icon"><stat.icon size={16} /></span></div>
          <div className="stat-value">{stat.value}</div><div className="stat-note">{stat.note}</div>
        </article>)}
      </div>
      <div className="dashboard-grid">
        <Card title="Player activity & financial overview">
          <div className="card-body">
            {data.activity.length ? <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.activity} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="#edf1f6" strokeDasharray="3 3" />
                  <XAxis dataKey="hour" tick={{ fontSize: 9, fill: '#8995a5' }} interval={5} />
                  <YAxis tick={{ fontSize: 9, fill: '#8995a5' }} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e6ebf2', fontSize: 11 }} />
                  <Line type="monotone" dataKey="players" stroke="#2563eb" strokeWidth={2} dot={false} name="Active players" />
                  <Line type="monotone" dataKey="revenue" stroke="#16a673" strokeWidth={2} dot={false} name="Net revenue (ETB)" />
                </LineChart>
              </ResponsiveContainer>
            </div> : <EmptyState>No activity data has been recorded.</EmptyState>}
            <p className="mt-2 text-[10px] text-slate-400">Hourly ledger-derived activity for the last 24 hours. Revenue is stakes minus payouts.</p>
          </div>
        </Card>
        <Card title="System health" action={<StatusBadge value={data.systemHealth.databaseStatus} />}>
          <div className="card-body grid gap-4">
            <Health label="Server CPU" value={data.systemHealth.cpuPercent} suffix="%" />
            <Health label="Memory usage" value={data.systemHealth.memoryPercent} suffix="%" />
            <div className="list-row"><div><div className="list-title">Database latency</div><div className="list-subtitle">MongoDB ping</div></div><strong>{data.systemHealth.databaseLatencyMs} ms</strong></div>
            <div className="list-row"><div><div className="list-title">Payment gateway</div><div className="list-subtitle">Provider integration</div></div><StatusBadge value={data.systemHealth.paymentGatewayStatus} /></div>
          </div>
        </Card>
      </div>
      <div className="dashboard-grid">
        <Card title="Live operational feed" action={<span className="subtle">{connected ? 'Socket.IO live' : 'HTTP snapshot'}</span>}>
          <div className="card-body">
            {rooms.length ? rooms.map((room) => <div className="list-row" key={room.id}>
              <div className="min-w-0"><div className="list-title">Room · {room.stake} ETB · Round {room.roundNumber}</div><div className="list-subtitle">{room.players} players · {room.calledNumbers.length} numbers called · {room.currentNumber ? `Latest ${room.currentNumber}` : 'No numbers called'}</div></div>
              <div className="flex items-center gap-2"><Currency value={room.prizePool} /><StatusBadge value={room.status} /></div>
            </div>) : <EmptyState>No game rooms are available.</EmptyState>}
          </div>
        </Card>
        <Card title="Recent activity" action={<span className="badge blue">{data.alerts.openFraudAlerts} open alerts</span>}>
          <div className="card-body">
            {liveAlerts.length ? liveAlerts.slice(0, 5).map((alert, index) => <div className="list-row" key={`${alert.id}-${index}`}>
              <div><div className="list-title">{alert.category} · {alert.username || 'Player'}</div><div className="list-subtitle">{alert.message}</div></div><StatusBadge value={alert.status} />
            </div>) : (
              <>
                <div className="list-row"><div><div className="list-title">Pending deposit verifications</div><div className="list-subtitle">Requests requiring manual review</div></div><strong>{data.alerts.pendingDepositVerifications}</strong></div>
                <div className="list-row"><div><div className="list-title">Game integrity alerts</div><div className="list-subtitle">Persisted false-BINGO reports</div></div><strong>{data.alerts.openFraudAlerts}</strong></div>
                {!data.alerts.pendingDepositVerifications && !data.alerts.openFraudAlerts ? <EmptyState>No open operational alerts.</EmptyState> : null}
              </>
            )}
          </div>
        </Card>
      </div>
      <Card title="Recent transactions">
        <div className="table-wrap">
          {data.recentTransactions.length ? <table className="data-table">
            <thead><tr><th>Player</th><th>Type</th><th>Description</th><th>Amount</th><th>Date</th></tr></thead>
            <tbody>{data.recentTransactions.map((transaction) => <tr key={transaction.id}>
              <td className="font-semibold text-slate-700">{transaction.username}</td><td><StatusBadge value={transaction.type} /></td>
              <td>{transaction.description}</td><td className={transaction.amount < 0 ? 'text-rose-600' : 'text-emerald-700'}><Currency value={transaction.amount} /></td><td>{new Date(transaction.createdAt).toLocaleString()}</td>
            </tr>)}</tbody>
          </table> : <EmptyState>No transactions have been recorded.</EmptyState>}
        </div>
      </Card>
    </>
  );
}

function Health({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  const percent = Math.max(0, Math.min(100, value));
  return <div>
    <div className="mb-1.5 flex justify-between text-[10px]"><span className="text-slate-500">{label}</span><strong>{value}{suffix}</strong></div>
    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${percent}%` }} /></div>
  </div>;
}
