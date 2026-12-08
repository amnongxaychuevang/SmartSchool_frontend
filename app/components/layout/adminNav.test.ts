import { describe, it, expect } from 'vitest';
import { permissionForPath, firstAllowedAdminPath, hasPermission, isDriverOnly, staffHome } from './adminNav';

describe('admin navigation permissions', () => {
  it('uses the most specific page for a path', () => {
    expect(permissionForPath('/admin/finance/top-ups')).toBe('finance.view');
    expect(permissionForPath('/admin/settings/permissions')).toBe('roles.manage');
    expect(permissionForPath('/admin/settings')).toBe('settings.manage');
    expect(permissionForPath('/admin/students/create')).toBe('students.manage');
    expect(permissionForPath('/admin/students')).toBe('students.view');
    expect(permissionForPath('/admin')).toBe('dashboard.view');
  });

  it('accepts any one of several permissions', () => {
    expect(hasPermission(['fees.view'], ['fees.view', 'reports.view'])).toBe(true);
    expect(hasPermission(['students.view'], ['fees.view', 'reports.view'])).toBe(false);
  });

  it('sends a limited role to its first allowed page', () => {
    expect(firstAllowedAdminPath(['dashboard.view'])).toBe('/admin');
    expect(firstAllowedAdminPath(['fees.view'])).toBe('/admin/fees');
    expect(firstAllowedAdminPath([])).toBeNull();
  });
});

describe('drivers', () => {
  it('is a driver only when every permission is about transport', () => {
    expect(isDriverOnly(['transport.view', 'transport.manage'])).toBe(true);
    expect(isDriverOnly(['transport.manage', 'fees.view'])).toBe(false);
    expect(isDriverOnly([])).toBe(false);
  });

  it('sends a driver to the driver console, other staff to their first page', () => {
    expect(staffHome(['transport.view', 'transport.manage'])).toBe('/driver/bus');
    // Can watch the buses but not drive one: the transport pages.
    expect(staffHome(['transport.view'])).toBe('/admin/transport');
    expect(staffHome(['fees.view', 'transport.manage'])).toBe('/admin/fees');
    // Transport module turned off: not the console.
    expect(staffHome(['transport.manage'], (path) => !path.startsWith('/admin/transport'))).toBeNull();
  });
});
