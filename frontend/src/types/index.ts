export type Role = 'CUSTOMER' | 'AGENT' | 'ADMIN';
export type TicketCategory = 'BILLING' | 'TECHNICAL' | 'ACCOUNT' | 'FEATURE_REQUEST' | 'GENERAL';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_ON_CUSTOMER' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';

export interface UserSummary {
  id: number;
  name: string;
  email: string;
  role: Role;
  department?: string | null;
  active: boolean;
}

export interface CommentItem {
  id: number;
  authorId: number;
  authorName: string;
  authorRole: Role;
  content: string;
  isInternal: boolean;
  createdAt: string;
}

export interface AttachmentItem {
  id: number;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  downloadUrl: string;
  createdAt: string;
}

export interface AiSuggestion {
  id: number;
  suggestedCategory: TicketCategory;
  suggestedPriority: TicketPriority;
  summary: string;
  suggestedReply: string;
  confidenceScore: number;
  provider: string;
  appliedByAgent: boolean;
  createdAt: string;
}

export interface Ticket {
  id: number;
  ticketNumber: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  customerId: number;
  customerName: string;
  customerEmail: string;
  assignedAgentId?: number | null;
  assignedAgentName?: string | null;
  slaDueAt?: string | null;
  slaBreached: boolean;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  comments: CommentItem[];
  attachments: AttachmentItem[];
  latestAiSuggestion?: AiSuggestion | null;
}

export interface DashboardAnalytics {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  escalatedTickets: number;
  resolvedTickets: number;
  slaBreachedTickets: number;
  slaComplianceRate: number;
  avgResolutionHours: number;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  byStatus: Record<string, number>;
}

export interface SlaPolicy {
  id: number;
  priority: TicketPriority;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
}
