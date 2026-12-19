export type CallStatus = 'ringing' | 'accepted' | 'ended' | 'declined' | 'missed' | 'failed';
export function callExpired(createdAt: string, now = Date.now()) { return now - Date.parse(createdAt) >= 60_000; }
export function callCanStart(group: boolean, otherCount: number, online: boolean, busy: boolean) { return !group && otherCount === 1 && online && !busy; }
export function callFinished(status: CallStatus) { return status !== 'ringing' && status !== 'accepted'; }
export function callCanReceive(busy: boolean, activeId: string | null, incomingId: string) { return !busy && (activeId === null || activeId === incomingId); }
