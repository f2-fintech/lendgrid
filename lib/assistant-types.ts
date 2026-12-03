/**
 * LendGrid Assistant Frontend Type Definitions & Allowlist Rules
 */

export type AssistantMode = 'visitor' | 'authenticated';

export interface SuggestionChip {
  id: string;
  label: string;
  action: 'navigate' | 'message';
  target: string;
  contextual?: boolean;
}

export interface SseEvent {
  type: 'status' | 'text-delta' | 'ui-action' | 'suggestions' | 'done' | 'error' | 'session';
  sessionId?: string;
  visitorToken?: string;
  text?: string;
  action?: 'navigate' | 'applyFilter' | 'resetFilters' | 'renderTicketCard' | 'renderInfoCards';
  payload?: any;
  items?: string[];
  suggestedReplies?: SuggestionChip[];
  messageId?: string;
  message?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  statusText?: string;
  uiAction?: {
    action: string;
    payload: any;
  };
  suggestions?: string[];
  timestamp: string;
  feedback?: 'positive' | 'negative';
}

// Client-side mirror of allowlisted routes (Single source of truth)
export const CLIENT_ALLOWLISTED_ROUTES = [
  // Public
  '/',
  '/about-us',
  '/contact',
  '/login',
  '/signup',
  '/privacy-policy',
  '/terms-of-service',
  '/compliance',
  '/security',
  // Aggregator Admin
  '/aggregator',
  '/aggregator/applications',
  '/aggregator/applications/new',
  '/aggregator/commission',
  '/aggregator/team',
  '/aggregator/settings',
  '/aggregator/training',
  '/aggregator/deletion-requests',
  '/aggregator/products',
  '/aggregator/reports',
  // Aggregator Member
  '/aggregator-member',
  '/aggregator-member/applications',
  '/aggregator-member/products',
  // LendGrid Sales
  '/lendgrid-sales',
  '/lendgrid-sales/partners',
  '/lendgrid-sales/applications/new',
  // Lender Admin
  '/lender',
  '/lender/products',
  '/lender/insights',
  '/lender/applications',
  '/lender/payouts',
  '/lender/settings',
] as const;

export const CLIENT_ROLE_ROUTE_ALLOWLIST: Record<string, string[]> = {
  visitor: [
    '/',
    '/about-us',
    '/contact',
    '/login',
    '/signup',
    '/privacy-policy',
    '/terms-of-service',
    '/compliance',
    '/security',
  ],
  aggregator_admin: [
    '/',
    '/about-us',
    '/contact',
    '/aggregator',
    '/aggregator/applications',
    '/aggregator/applications/new',
    '/aggregator/commission',
    '/aggregator/team',
    '/aggregator/settings',
    '/aggregator/training',
    '/aggregator/deletion-requests',
    '/aggregator/products',
    '/aggregator/reports',
    '/lendgrid-sales/partners',
  ],
  aggregator_member: [
    '/',
    '/about-us',
    '/contact',
    '/aggregator-member',
    '/aggregator-member/applications',
    '/aggregator-member/products',
  ],
  lendgrid_sales: [
    '/',
    '/about-us',
    '/contact',
    '/lendgrid-sales',
    '/lendgrid-sales/partners',
    '/lendgrid-sales/applications/new',
  ],
  lender_admin: [
    '/',
    '/about-us',
    '/contact',
    '/lender',
    '/lender/products',
    '/lender/insights',
    '/lender/applications',
    '/lender/payouts',
    '/lender/settings',
  ],
  super_admin: [...CLIENT_ALLOWLISTED_ROUTES],
};

// Strict allowlisted search parameters for agentic filter synchronization (Zero PII allowed)
export const ALLOWED_FILTER_KEYS: Record<string, string[]> = {
  applications: ['status', 'search', 'from', 'to'],
  commission: ['status', 'page'],
};

/**
 * Returns route- and role-aware suggested topic pills for the assistant rail.
 * Avoids redundant "Show my dashboard metrics" on landing dashboard pages and tailors suggestions to the active page.
 */
export function getRouteAwareStaticSuggestions(
  role?: string,
  currentRoute?: string,
  isAuthenticated?: boolean,
): string[] {
  if (!isAuthenticated) {
    return [
      'How do I become a DSA partner?',
      'What commission rates are offered?',
      'Which lenders are available?',
      'Talk to our partnership team',
    ];
  }

  const normalizedRole = String(role || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_');
  const route =
    (currentRoute || '/').split('?')[0].trim().replace(/\/+$/, '') || '/';

  if (normalizedRole === 'aggregator_admin' || normalizedRole === 'super_admin') {
    if (route === '/aggregator' || route === '/super-admin' || route === '/') {
      return [
        'Refer a partner',
        'My ticket summary',
        'What is my pending commission?',
        'Filter approved applications',
        'Check my profile completion',
      ];
    }
    if (route.startsWith('/aggregator/commission')) {
      return [
        'Break down commission month-wise',
        'Filter pending commissions',
        'How is commission calculated?',
        'Refer a partner',
        'My ticket summary',
      ];
    }
    if (route.startsWith('/aggregator/applications')) {
      return [
        'My ticket summary',
        'Show my recent tickets',
        'Filter approved applications',
        'Refer a partner',
        'What is my pending commission?',
      ];
    }
    if (route.startsWith('/lendgrid-sales/partners')) {
      return [
        'How do referral codes work?',
        'My ticket summary',
        'What is my pending commission?',
        'Check my profile completion',
        'Which lenders are available?',
      ];
    }
    if (route.startsWith('/aggregator/team')) {
      return [
        'How does team management work?',
        'Refer a partner',
        'My ticket summary',
        'What is my pending commission?',
        'Check my profile completion',
      ];
    }
    if (route.startsWith('/aggregator/settings')) {
      return [
        'Check my profile completion',
        'Refer a partner',
        'What is my pending commission?',
        'My ticket summary',
        'Which lenders are available?',
      ];
    }
    if (route.startsWith('/aggregator/products')) {
      return [
        'Which lenders are available?',
        'Home loan interest rates',
        'Refer a partner',
        'My ticket summary',
        'What is my pending commission?',
      ];
    }
    return [
      'Refer a partner',
      'My ticket summary',
      'What is my pending commission?',
      'Check my profile completion',
      'Which lenders are available?',
    ];
  }

  if (normalizedRole === 'aggregator_member') {
    if (route.startsWith('/aggregator-member/products')) {
      return [
        'Which lenders are available?',
        'My submitted applications',
        'My ticket summary',
        'How do I complete loan files?',
      ];
    }
    return [
      'My submitted applications',
      'My ticket summary',
      'Filter approved applications',
      'Which lenders are available?',
    ];
  }

  if (normalizedRole === 'lendgrid_sales') {
    if (route.startsWith('/lendgrid-sales/partners')) {
      return [
        'Partner applications',
        'Sales pipeline overview',
        'How do referral codes work?',
        'Which lenders are available?',
      ];
    }
    return [
      'Refer a partner',
      'Sales pipeline overview',
      'Partner applications',
      'Which lenders are available?',
    ];
  }

  // Other authenticated roles (e.g. lender_admin, ops, etc.)
  if (route.startsWith('/lender/payouts')) {
    return [
      'Refer a partner',
      'How is commission calculated?',
      'Which lenders are available?',
      'Platform FAQs',
    ];
  }
  if (route.startsWith('/lender/products')) {
    return [
      'Which loan products are available?',
      'Refer a partner',
      'Platform FAQs',
      'Contact support',
    ];
  }
  if (route.startsWith('/lender/applications')) {
    return [
      'My ticket summary',
      'Refer a partner',
      'Which lenders are available?',
      'Platform FAQs',
    ];
  }

  return [
    'Refer a partner',
    'My ticket summary',
    'Which lenders are available?',
    'Platform FAQs',
  ];
}

const DOMAIN_NOUN_GUARD =
  /\b(loan|ticket|application|commission|filter|account|partner|profile|request|deletion|case|file|payout|interest)\b/i;

/**
 * Matches direct client-side widget minimize/close commands (e.g. "minimize", "minimimze", "shutdown", "close", "close yourself")
 * while guarding against domain queries like "close a loan".
 */
export function isMinimizeWidgetCommand(text: string): boolean {
  const normalized = (text || '')
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ');
  if (!normalized || normalized.split(' ').length > 8 || DOMAIN_NOUN_GUARD.test(normalized)) {
    return false;
  }
  return /^(?:(?:please|pls|kindly|ok|okay|can you|could you|you can)\s+)*(?:minim+i*(?:m+)?[zs]e+|close|hide|shut\s*down)(?:\s+(?:yourself|your\s+self|the\s+chat(?:bot)?|this\s+chat(?:bot)?|chat(?:bot)?|the\s+bot|this\s+bot|bot|the\s+assistant|this\s+assistant|assistant|the\s+widget|this\s+widget|widget|the\s+window|this\s+window|window|the\s+screen|screen|the\s+popup|this|it))?(?:\s+(?:now|please|pls))?$/i.test(
    normalized,
  );
}

/**
 * Matches direct client-side full session-clear commands (e.g. "clear this session", "cleaar this session", "delete session")
 * which immediately clear the remote session and conversation without prompting.
 */
export function isClearSessionCommand(text: string): boolean {
  const normalized = (text || '')
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ');
  if (!normalized || normalized.split(' ').length > 8 || DOMAIN_NOUN_GUARD.test(normalized)) {
    return false;
  }
  return /^(?:(?:please|pls|kindly|ok|okay|can you|could you|you can)\s+)*(?:(?:clea+r|delete|reset|wipe|erase)(?:\s+(?:this|the|my|entire|all|current))?\s+(?:session|chat\s+history|history|conversation)|new\s+session)(?:\s+(?:now|please|pls))?$/i.test(
    normalized,
  );
}

/**
 * Matches chat-area-only clear commands (e.g. "clear", "clear screen", "clear chat")
 * that wipe visible messages in the UI while keeping the active backend session intact.
 */
export function isClearChatAreaCommand(text: string): boolean {
  const normalized = (text || '')
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ');
  if (!normalized || normalized.split(' ').length > 8 || DOMAIN_NOUN_GUARD.test(normalized)) {
    return false;
  }
  if (isClearSessionCommand(normalized)) {
    return false;
  }
  return /^(?:(?:please|pls|kindly|ok|okay|can you|could you|you can)\s+)*(?:(?:clea+r|wipe)(?:\s+(?:this|the|my|only))?(?:\s+(?:chat\s+area|chat|screen|view|messages|window))?|cls)(?:\s+(?:now|please|pls))?$/i.test(
    normalized,
  );
}

