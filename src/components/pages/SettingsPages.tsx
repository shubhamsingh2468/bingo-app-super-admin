'use client';

import { Bot, CircleAlert, Save, Settings2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiError, getFairnessReview, getSettings, updateSettings } from '@/services/api';
import { useAuth } from '@/context/auth';
import type { AdminSettings, FairnessPlayer } from '@/types/admin';
import { Card, EmptyState, Feedback, PageHeader, StatusBadge, useRefreshListener } from '@/components/ui';

export function SettingsPage() {
  const { can } = useAuth();
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [players, setPlayers] = useState<FairnessPlayer[]>([]);
  const [threshold, setThreshold] = useState('80');
  const [minimumGames, setMinimumGames] = useState('20');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [nextSettings, fairness] = await Promise.all([getSettings(), getFairnessReview()]);
      setSettings(nextSettings);
      setPlayers(fairness.players);
      setThreshold(String(Math.round(nextSettings.winRateAlertThreshold * 100)));
      setMinimumGames(String(nextSettings.minimumGamesForWinRateAlert));
      setError('');
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await updateSettings({
        winRateAlertThreshold: Number(threshold) / 100,
        minimumGamesForWinRateAlert: Number(minimumGames),
      });
      setSuccess('Fairness monitor settings updated.');
      await refresh();
    } catch (requestError) { setError(apiError(requestError)); }
    finally { setBusy(false); }
  };

  return <>
    <PageHeader title="Settings" subtitle="Review server-managed game configuration and edit the supported fairness-monitor thresholds." />
    <Feedback error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />
    {loading && !settings ? <div className="stats-grid">{Array.from({ length: 4 }, (_, index) => <div key={index} className="skeleton" />)}</div> : settings ? <>
      <div className="two-column">
        <Card title="Fairness monitor">
          <form className="card-body grid gap-4" onSubmit={save}>
            <p className="m-0 text-[11px] leading-5 text-slate-500">The monitor flags unusually high win rates after a minimum number of games. These thresholds do not automatically restrict players.</p>
            <label className="field">Win-rate alert threshold (%)<input className="input" type="number" min="10" max="100" step="1" required disabled={!can('settings:manage')} value={threshold} onChange={(event) => setThreshold(event.target.value)} /></label>
            <label className="field">Minimum games<input className="input" type="number" min="1" max="10000" step="1" required disabled={!can('settings:manage')} value={minimumGames} onChange={(event) => setMinimumGames(event.target.value)} /></label>
            {can('settings:manage') ? <button className="primary-button justify-self-start" type="submit" disabled={busy}><Save size={14} />{busy ? 'Saving…' : 'Save thresholds'}</button> : <div className="notice-banner">You have read-only settings access.</div>}
          </form>
        </Card>
        <Card title="Current game configuration" action={<Settings2 size={16} className="text-slate-400" />}>
          <div className="card-body">
            <div className="list-row"><span className="list-title">Currency</span><strong>{settings.currency}</strong></div>
            <div className="list-row"><span className="list-title">Room countdown</span><strong>{settings.game.roomCountdownSeconds}s</strong></div>
            <div className="list-row"><span className="list-title">Number-call interval</span><strong>{(settings.game.callIntervalMs / 1000).toFixed(1)}s</strong></div>
            <div className="list-row"><span className="list-title">Bingo claim window</span><strong>{settings.game.winClaimWindowMs}ms</strong></div>
            <div className="list-row"><span className="list-title">Return to lobby</span><strong>{settings.game.returnToLobbySeconds}s</strong></div>
            <div className="list-row"><span className="list-title">Supported stakes</span><strong>{settings.game.supportedStakes.map((stake) => `${stake} ETB`).join(' · ')}</strong></div>
            <div className="list-row"><span className="list-title">Payment gateway</span><StatusBadge value={settings.payments.gatewayStatus} /></div>
            <p className="mb-0 mt-3 text-[10px] leading-4 text-slate-400">These values are configured by the backend environment. Editing them in the dashboard is not supported.</p>
          </div>
        </Card>
      </div>
      <Card title="Fairness review queue" className="mt-4" action={<span className="subtle">Win rate ≥ {Math.round(settings.winRateAlertThreshold * 100)}% after {settings.minimumGamesForWinRateAlert} games</span>}>
        <div className="table-wrap">{players.length ? <table className="data-table">
          <thead><tr><th>Player</th><th>Telegram ID</th><th>Games</th><th>Wins</th><th>Win rate</th></tr></thead>
          <tbody>{players.map((player) => <tr key={player.id}><td className="font-semibold">{player.username}</td><td>{player.telegramId || '—'}</td><td>{player.gamesPlayed}</td><td>{player.wins}</td><td className="font-bold text-amber-700">{(player.winRate * 100).toFixed(1)}%</td></tr>)}</tbody>
        </table> : <EmptyState>No players currently meet the configured alert threshold.</EmptyState>}</div>
      </Card>
    </> : <Card title="Settings unavailable"><EmptyState>Refresh after the backend connection is restored.</EmptyState></Card>}
  </>;
}

export function BotManagementPage() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try { setSettings(await getSettings()); setError(''); }
    catch (requestError) { setError(apiError(requestError)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useRefreshListener(() => { void refresh(); });
  return <>
    <PageHeader title="Bot management" subtitle="Bot participation is explicitly disabled in the current game engine." />
    <Feedback error={error} />
    {loading ? <div className="skeleton" /> : <div className="mx-auto max-w-3xl">
      <Card title="Bot participation" action={<StatusBadge value={settings?.botParticipation || 'UNKNOWN'} />}>
        <div className="card-body grid justify-items-center gap-4 py-9 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Bot size={26} /></div>
          <h2 className="m-0 text-base font-extrabold text-slate-700">Bots are not available</h2>
          <p className="m-0 max-w-lg text-xs leading-5 text-slate-500">The backend does not implement bot accounts or automated card participation. There are no bot controls, statistics, or actions to expose here.</p>
          <div className="notice-banner max-w-xl text-left"><CircleAlert size={15} /><span>This status is read-only. Adding bots requires a separate game-engine feature and must not be simulated from the dashboard.</span></div>
          <div className="text-[10px] text-slate-400">Availability: {settings?.botsAvailable ? 'Available' : 'Unavailable'} · Participation: {settings?.botParticipation || 'Unknown'}</div>
        </div>
      </Card>
    </div>}
  </>;
}
