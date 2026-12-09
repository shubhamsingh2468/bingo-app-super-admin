import axios from 'axios';
import type {
  AdminAccount,
  AdminAlert,
  AdminDashboard,
  AdminPermission,
  AdminSettings,
  Advertisement,
  AuditLog,
  FairnessPlayer,
  NotificationCampaign,
  PaymentRequest,
  Player,
  Room,
  Transaction,
} from '@/types/admin';

const api = axios.create({
  baseURL: '/api/backend',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export function apiError(error: unknown) {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error || error.message || 'The backend request failed.';
  }
  return error instanceof Error ? error.message : 'The backend request failed.';
}

export function getDashboard() {
  return api.get<AdminDashboard>('/admin/dashboard').then((response) => response.data);
}

export function getPlayers(params: { search?: string; page?: number; limit?: number }) {
  return api.get<{ users: Player[]; page: number; limit: number; total: number }>('/admin/users', { params })
    .then((response) => response.data);
}

export function getPlayer(id: string) {
  return api.get<{
    user: Player;
    transactions: Transaction[];
  }>(`/admin/users/${encodeURIComponent(id)}`).then((response) => response.data);
}

export function setPlayerStatus(id: string, status: Player['status']) {
  return api.patch(`/admin/users/${encodeURIComponent(id)}/status`, { status }).then((response) => response.data);
}

export function getAdmins(params: { search?: string; page?: number; limit?: number } = {}) {
  return api.get<{ admins: AdminAccount[]; page: number; limit: number; total: number }>('/admin/admins', { params })
    .then((response) => response.data);
}

export function createAdmin(input: {
  username: string;
  login: string;
  password: string;
  permissions: AdminPermission[];
}) {
  return api.post<{ admin: AdminAccount }>('/admin/admins', input).then((response) => response.data);
}

export function updateAdmin(id: string, input: Partial<{
  username: string;
  login: string;
  password: string;
  permissions: AdminPermission[];
  status: AdminAccount['status'];
}>) {
  return api.patch<{ admin: AdminAccount }>(`/admin/admins/${encodeURIComponent(id)}`, input)
    .then((response) => response.data);
}

export function getRooms() {
  return api.get<{ rooms: Room[] }>('/admin/rooms').then((response) => response.data);
}

export function updateRoomStake(id: string, stake: number) {
  return api.patch<{ room: Room }>(`/admin/rooms/${encodeURIComponent(id)}/stake`, { stake })
    .then((response) => response.data);
}

export function getTransactions(params: {
  search?: string;
  type?: Transaction['type'] | '';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  return api.get<{ transactions: Transaction[]; page: number; limit: number; total: number }>('/admin/transactions', { params })
    .then((response) => response.data);
}

export function getPayments(params: {
  type?: PaymentRequest['type'] | '';
  status?: PaymentRequest['status'] | '';
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  return api.get<{ requests: PaymentRequest[]; page: number; limit: number; total: number }>('/admin/payments', { params })
    .then((response) => response.data);
}

export function reviewPayment(id: string, input: {
  status: 'APPROVED' | 'REJECTED';
  reviewNote: string;
  settlementReference?: string;
}) {
  return api.post(`/admin/payments/${encodeURIComponent(id)}/review`, input).then((response) => response.data);
}

export function getAlerts(params: { status?: AdminAlert['status'] | '' } = {}) {
  return api.get<{ alerts: AdminAlert[] }>('/admin/alerts', { params }).then((response) => response.data);
}

export function updateAlert(id: string, status: 'REVIEWED' | 'RESOLVED') {
  return api.patch(`/admin/alerts/${encodeURIComponent(id)}`, { status }).then((response) => response.data);
}

export function getAuditLogs() {
  return api.get<{ logs: AuditLog[] }>('/admin/audit').then((response) => response.data);
}

export function getSettings() {
  return api.get<AdminSettings>('/admin/settings').then((response) => response.data);
}

export function getFairnessReview() {
  return api.get<{ threshold: number; minimumGames: number; players: FairnessPlayer[] }>('/admin/fairness/review')
    .then((response) => response.data);
}

export function updateSettings(input: { winRateAlertThreshold: number; minimumGamesForWinRateAlert: number }) {
  return api.patch<AdminSettings>('/admin/settings', input).then((response) => response.data);
}

export function getNotificationCampaigns() {
  return api.get<{ campaigns: NotificationCampaign[] }>('/admin/notifications').then((response) => response.data);
}

export function publishNotification(input: {
  title: string;
  content: string;
  audience: NotificationCampaign['audience'];
}) {
  return api.post<{ campaign: NotificationCampaign }>('/admin/notifications', input).then((response) => response.data);
}

export function getAdvertisements() {
  return api.get<{ ads: Advertisement[] }>('/admin/ads').then((response) => response.data);
}

export function createAdvertisement(input: Partial<Advertisement> & Pick<Advertisement, 'title' | 'content'>) {
  return api.post<{ ad: Pick<Advertisement, 'id' | 'title' | 'status'> }>('/admin/ads', input).then((response) => response.data);
}

export function updateAdvertisement(id: string, input: Partial<Advertisement>) {
  return api.patch<{ ad: Pick<Advertisement, 'id' | 'title' | 'status'> }>(`/admin/ads/${encodeURIComponent(id)}`, input)
    .then((response) => response.data);
}

export function deleteAdvertisement(id: string) {
  return api.delete<{ id: string; deleted: boolean }>(`/admin/ads/${encodeURIComponent(id)}`).then((response) => response.data);
}
