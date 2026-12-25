import { describe, expect, it } from 'vitest';
import { fosterRecipientPlan, shouldRemoveFosterAccount } from '../../supabase/functions/foster-share/recipient';
import { sharedRecordAccess } from './fosterAccess';

describe('existing account as foster recipient', () => {
  it('reuses an existing account without a new invitation', () => {
    expect(fosterRecipientPlan('breeder', 'owner')).toEqual({ userId: 'breeder', invite: false, error: null });
  });
  it('invites only a new recipient', () => {
    expect(fosterRecipientPlan(null, 'owner')).toEqual({ userId: null, invite: true, error: null });
  });
  it('refuses sharing with oneself', () => {
    expect(fosterRecipientPlan('owner', 'owner').error).toBe('Du kan ikke dele med deg selv');
  });
  it('never removes an existing breeder when the last share is revoked', () => {
    expect(shouldRemoveFosterAccount(0, false)).toBe(false);
  });
  it('removes a foster-only account only after a successful zero count', () => {
    expect(shouldRemoveFosterAccount(0, true)).toBe(true);
    expect(shouldRemoveFosterAccount(1, true)).toBe(false);
    expect(shouldRemoveFosterAccount(null, true)).toBe(false);
  });
  it('restricts shared records but not the breeders own records or general navigation', () => {
    expect(sharedRecordAccess(false, 'breeder', 'owner', true)).toBe(true);
    expect(sharedRecordAccess(false, 'breeder', 'breeder', true)).toBe(false);
    expect(sharedRecordAccess(false, 'breeder', undefined, false)).toBe(false);
    expect(sharedRecordAccess(false, 'breeder', undefined, true)).toBe(true);
    expect(sharedRecordAccess(true, 'foster', 'owner', true)).toBe(true);
  });
});
