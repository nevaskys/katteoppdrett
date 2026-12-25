/** An existing breeder remains a breeder: never invite or mark that account foster-only. */
export function fosterRecipientPlan(existingId: string | null, callerId: string) {
  return {
    userId: existingId,
    invite: !existingId,
    error: existingId === callerId ? 'Du kan ikke dele med deg selv' : null,
  };
}

/** A failed count is not proof that nothing is shared. Existing breeder accounts are never removed. */
export function shouldRemoveFosterAccount(remainingShares: number | null, fosterOnly: boolean) {
  return remainingShares === 0 && fosterOnly;
}
