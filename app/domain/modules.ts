/**
 * Optional modules a school can turn off (Settings → Modules). Keep the keys in
 * step with backend/src/domain/modules.ts, which refuses the module's API.
 *
 * Here: the pages of each module in every portal (hidden from menus and closed
 * by the route middleware) and its permissions (left out of the role table).
 */
export const MODULE_KEYS = ['wallet', 'shops', 'payroll', 'transport', 'library', 'behavior', 'assignments', 'summer', 'atRisk'] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];
export type ModuleSettings = Record<ModuleKey, boolean>;

interface ModuleDef {
  /** Pages (and everything below them) in the admin, teacher and parent portals. */
  pages: string[];
  /** Admin permissions that only make sense with the module on. */
  permissions: string[];
  /** Another module this one cannot work without. */
  requires?: ModuleKey;
}

export const MODULES: Record<ModuleKey, ModuleDef> = {
  wallet: {
    pages: [
      '/admin/finance/top-ups', '/admin/finance/spending-limits', '/admin/reports/wallet',
      '/parent/wallet', '/parent/receipt/topup',
    ],
    permissions: ['finance.topups_approve', 'finance.wallets_manage', 'finance.limits_manage'],
  },
  shops: {
    pages: [
      '/admin/finance/pos', '/admin/finance/products', '/admin/finance/categories', '/admin/finance/my-sales',
      '/admin/finance/shop-payouts', '/admin/finance/shops', '/admin/reports/shop-sales',
    ],
    permissions: ['finance.pos', 'finance.shops_manage', 'finance.shop_payouts'],
    requires: 'wallet',
  },
  payroll: {
    pages: ['/admin/finance/payroll', '/teacher/payslips'],
    permissions: ['finance.payroll_manage'],
  },
  transport: {
    pages: ['/admin/transport', '/parent/transport'],
    permissions: ['transport.view', 'transport.manage'],
  },
  library: {
    pages: ['/admin/library', '/parent/library'],
    permissions: ['library.view', 'library.manage'],
  },
  behavior: {
    pages: ['/admin/behavior', '/teacher/behavior', '/parent/behavior'],
    permissions: ['behavior.view', 'behavior.manage'],
  },
  assignments: {
    pages: ['/admin/academics/assignments', '/teacher/assignments', '/parent/assignments'],
    permissions: ['assignments.view', 'assignments.manage'],
  },
  summer: {
    pages: ['/admin/academics/summer'],
    permissions: [],
  },
  atRisk: {
    pages: ['/admin/analytics/at-risk'],
    permissions: ['analytics.at_risk_view', 'analytics.at_risk_manage'],
  },
};

/** "/admin/finance" (the wallets page) is a parent of other finance pages, so it is matched exactly. */
const EXACT_PAGES: Partial<Record<ModuleKey, string[]>> = { wallet: ['/admin/finance'] };

export const ALL_MODULES_ON: ModuleSettings = Object.fromEntries(MODULE_KEYS.map((k) => [k, true])) as ModuleSettings;

/** A missing key counts as on; a module whose required module is off is off too. */
export function effectiveModules(saved: Partial<Record<string, unknown>> | null | undefined): ModuleSettings {
  const on = Object.fromEntries(MODULE_KEYS.map((k) => [k, saved?.[k] !== false])) as ModuleSettings;
  for (const k of MODULE_KEYS) {
    const req = MODULES[k].requires;
    if (req && !on[req]) on[k] = false;
  }
  return on;
}

/** The module a page belongs to, or null for the always-on core. */
export function moduleForPath(path: string): ModuleKey | null {
  for (const key of MODULE_KEYS) {
    if (EXACT_PAGES[key]?.includes(path)) return key;
    if (MODULES[key].pages.some((p) => path === p || path.startsWith(p + '/'))) return key;
  }
  return null;
}

export function isPathEnabled(path: string, modules: ModuleSettings): boolean {
  const key = moduleForPath(path);
  return !key || modules[key];
}

/** False for a permission whose module is off. */
export function isPermissionEnabled(permission: string, modules: ModuleSettings): boolean {
  return MODULE_KEYS.every((k) => modules[k] || !MODULES[k].permissions.includes(permission));
}
