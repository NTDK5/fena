export type UserRole = "user" | "superadmin";
export type SpotStatus = "pending" | "approved" | "rejected";
export type PriceRange = "free" | "low" | "medium" | "high";
export type ModerationStatus = "pending" | "approved" | "hidden" | "removed";

export type SpotCategory = string;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  roleSlug?: string;
  roleId?: string | null;
  roleLabel?: string;
  permissions?: string[];
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface MeProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleSlug?: string;
  roleId?: string | null;
  roleLabel?: string;
  permissions?: string[];
  username?: string | null;
  profileImage?: string | null;
  homeCity?: string | null;
  bio?: string | null;
  interests?: string[];
  preferences?: Record<string, unknown> | null;
  createdAt?: string;
}

export interface Spot {
  id: string;
  title: string;
  description: string;
  category: SpotCategory;
  themeKey?: string | null;
  address: string;
  lat?: number | null;
  lng?: number | null;
  images: string[];
  thumbnail?: string | null;
  priceRange: PriceRange;
  tags: string[];
  bestTime?: string | null;
  ratingAvg: number;
  ratingCount: number;
  visitCount: number;
  isEditorsPick: boolean;
  weeklyRank?: number | null;
  weeklyChampionAt?: string | null;
  status?: SpotStatus | null;
  features: string[];
  website?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  phone?: string | null;
  email?: string | null;
  hours?: Record<string, [number, number] | null> | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  discoveredBy?: string | null;
  discoverer?: {
    id: string;
    name: string;
    username?: string | null;
    profileImage?: string | null;
    homeCity?: string | null;
  } | null;
  credit?: {
    kind: "editor" | "explorer";
    label: string;
    explorerId?: string;
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleSlug?: string;
  roleId?: string | null;
  roleLabel?: string;
  username?: string | null;
  profileImage?: string | null;
  homeCity?: string | null;
  createdAt: string;
}

export interface Vibe {
  id: string;
  name: string;
  icon: string;
  color: string;
  themeKey?: string | null;
  family?: string | null;
  createdAt?: string;
}

export interface Mood {
  id: string;
  name: string;
  icon: string;
  spotCount?: number;
}

export interface Category {
  id: string;
  slug: string;
  label: string;
  icon: string;
  themeKey: string;
  sortOrder: number;
  active: boolean;
  spotCount?: number;
}

/* ---- Admin API shapes ---- */
export interface Overview {
  kpis: {
    userCount: number;
    spotTotal: number;
    spotsByStatus: { pending: number; approved: number; rejected: number };
    newSpots7d: number;
    visits7d: number;
    visitsDelta: number | null;
    reviews7d: number;
    openModeration: number;
    pendingSpots?: number;
    pendingOwnerApplications?: number;
    avgRating: number;
    weeklyActiveUsers: number;
  };
  champion: {
    id: string;
    title: string;
    address: string;
    category: SpotCategory;
    ratingAvg: number;
    ratingCount: number;
    visitCount: number;
    thumbnail?: string | null;
    weeklyChampionAt: string;
  } | null;
  topSpots: { id: string; title: string; visitCount: number; category: SpotCategory }[];
  activity: {
    id: string;
    kind: string;
    title: string;
    target?: string | null;
    actor?: string | null;
    at: string;
  }[];
}

export interface Series {
  date: string;
  value: number;
}

export interface EngagementAnalytics {
  range: { from: string; to: string };
  dau: number;
  wau: number;
  signups: Series[];
  visits: Series[];
}

export interface CatalogAnalytics {
  range: { from: string; to: string };
  totalSpots: number;
  pendingCount: number;
  byCategory: { category: SpotCategory; value: number }[];
  byPrice: { priceRange: PriceRange; value: number }[];
  ratingDistribution: { label: string; value: number }[];
}

export interface SocialAnalytics {
  range: { from: string; to: string };
  vibeReactions: { vibeId: string; name: string; color: string | null; value: number }[];
  reviewVolume: Series[];
}

export interface ChampionAnalytics {
  history: {
    id: string;
    title: string;
    category: SpotCategory;
    visitCount: number;
    weeklyChampionAt: string;
  }[];
  candidates: {
    weekNumber: number;
    rank: number;
    score: number;
    spotId: string;
    title: string | null;
    category: SpotCategory | null;
    topVibes: string[];
  }[];
}

export interface AdminReview {
  id: string;
  text: string;
  rating: number;
  photos: string[];
  tags: string[];
  moderationStatus: ModerationStatus;
  createdAt: string;
  isAnonymous: boolean;
  user: { id: string | null; name: string; profileImage: string | null };
  spot: { id: string; title: string; category: SpotCategory } | null;
}

export interface ReviewQueueResponse {
  data: AdminReview[];
  meta: PaginationMeta & {
    counts: { pending: number; approved: number; hidden: number; removed: number };
  };
}

export interface PlatformConfig {
  discovery: {
    defaultRadiusKm: number;
    rankingWeighting: "freshness" | "balanced" | "popularity";
    pinChampionOnHome: boolean;
    minRatingToSurface: number;
  };
  champion: {
    rotationDay: string;
    rotationTime: string;
    autoSelect: "editor" | "auto";
    cooldownWeeks: number;
  };
  media: {
    maxPhotosPerSpot: number;
    maxFileSizeMb: number;
    autoDuotone: boolean;
    stripExif: boolean;
  };
  auth: {
    sessionLengthHours: number;
    require2faForAdmins: boolean;
    allowedDomains: string[];
  };
  flags: {
    collectionsV2: boolean;
    visitStreaks: boolean;
    aiVibeSuggestions: boolean;
    pushNotifications: boolean;
  };
  maintenance: { maintenanceMode: boolean };
}

export interface SettingsResponse {
  config: PlatformConfig;
  updatedAt?: string;
  updatedBy?: string | null;
}

export interface AuditEntry {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  target: string | null;
  metadata: unknown;
  createdAt: string;
}

export interface ApiErrorEnvelope {
  success?: false;
  code?: string;
  message?: string;
  details?: string[] | string;
  request_id?: string;
}

/* ---- RBAC ---- */
export interface RoleListItem {
  id: string;
  slug: string;
  label: string;
  description?: string | null;
  isSystem: boolean;
  userCount: number;
  permissionCount: number;
  permissionKeys: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RoleDetail extends RoleListItem {
  permissions: { key: string; label: string; group: string }[];
  recentUsers: { id: string; name: string; email: string; profileImage?: string | null }[];
}

export interface PermissionCatalog {
  groups: Record<string, { key: string; label: string }[]>;
  keys: string[];
}
