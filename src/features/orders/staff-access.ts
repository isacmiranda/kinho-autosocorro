export function canAccessStaffOrder(isAdmin: boolean | null, mechanicId: string | null, assignedMechanicId: string | null) {
  return isAdmin === true || (mechanicId !== null && mechanicId === assignedMechanicId);
}