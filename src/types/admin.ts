export type AdminRole = 'ADMIN' | 'SUPER_ADMIN';

export type AdminPermission =
  | 'dashboard'
  | 'players:read'
  | 'players:manage'
  | 'games:read'
  | 'games:manage'
  | 'transactions:read'
  | 'payments:read'
  | 'payments:review'
  | 'security:read'
  | 'security:manage'
  | 'settings:read'
  | 'settings:manage'
  | 'ads:read'
  | 'ads:manage'
  | 'notifications:read'
  | 'notifications:send';

export type AdminSession = {
  id: string;
  username: string;
  role: AdminRole;
  status: 'ACTIVE' | 'SUSPENDED';
  permissions: AdminPermission[];
};

export type Room = {
  id: string;
  stake: number;
  status: 'WAITING' | 'COUNTDOWN' | 'PLAYING' | 'ENDED';
  countdownSeconds: number;
  players: number;
  prizePool: number;
  roundNumber: number;
  takenCards: number[];
  calledNumbers: number[];
  currentNumber: number | null;
  winners: { userId: string; username: string; cardNumber: number; payout: number }[];
};

export type AdminDashboard = {
  finance: {
    totalDeposits: number;
    totalWithdrawals: number;
    netHouseProfit: number;
    pendingPayouts: number;
    totalStakes: number;
  };
  activePlayers: number;
  rooms: Room[];
  activity: { hour: string; players: number; revenue: number }[];
  systemHealth: {
    cpuPercent: number;
    memoryPercent: number;
    databaseLatencyMs: number;
    databaseStatus: 'CONNECTED';
    paymentGatewayStatus: 'NOT_INTEGRATED';
  };
  alerts: { pendingDepositVerifications: number; openFraudAlerts: number };
  recentTransactions: Transaction[];
  controls: {
    botsAvailable: false;
    botParticipation: 'DISABLED';
    winRateAlertThreshold: number;
    minimumGamesForWinRateAlert: number;
  };
};

export type Player = {
  id: string;
  username: string;
  telegramId: string;
  walletBalance: number;
  status: 'ACTIVE' | 'SUSPENDED';
  stats: { gamesPlayed: number; wins: number; totalPrize: number };
  createdAt: string;
};

export type AdminAccount = {
  id: string;
  username: string;
  login: string;
  permissions: AdminPermission[];
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
};

export type Transaction = {
  id: string;
  username: string;
  type: 'STAKE' | 'PAYOUT' | 'DEPOSIT' | 'WITHDRAWAL' | 'REFUND';
  amount: number;
  description: string;
  createdAt: string;
};

export type PaymentRequest = {
  id: string;
  username: string;
  telegramId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  providerReference: string;
  payoutDestination: string;
  settlementReference: string;
  reviewNote: string;
  createdAt: string;
  reviewedAt?: string;
};

export type AdminAlert = {
  id: string;
  category: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  username: string;
  telegramId: string;
  status: 'OPEN' | 'REVIEWED' | 'RESOLVED';
  createdAt: string;
};

export type AuditLog = {
  id: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  createdAt: string;
};

export type FairnessPlayer = {
  id: string;
  username: string;
  telegramId: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
};

export type AdminSettings = {
  currency: string;
  game: {
    roomCountdownSeconds: number;
    callIntervalMs: number;
    winClaimWindowMs: number;
    returnToLobbySeconds: number;
    supportedStakes: number[];
  };
  payments: { gatewayStatus: 'NOT_INTEGRATED' };
  winRateAlertThreshold: number;
  minimumGamesForWinRateAlert: number;
  botsAvailable: false;
  botParticipation: 'DISABLED';
};

export type NotificationCampaign = {
  id: string;
  title: string;
  content: string;
  audience: 'ALL_PLAYERS' | 'ACTIVE_PLAYERS';
  targetCount: number;
  status: 'PUBLISHED' | 'FAILED';
  createdBy: string;
  createdAt: string;
  publishedAt: string;
};

export type Advertisement = {
  id: string;
  title: string;
  content: string;
  imageUrl: string;
  destinationUrl: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  startsAt?: string;
  endsAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};
