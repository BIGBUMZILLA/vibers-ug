import { test, expect } from 'bun:test';
import { callCanStart, callCanReceive, callExpired, callFinished } from './call-rules';
test('voice and video calls are for one other direct-chat participant', () => {
 expect(callCanStart(false, 1, true, false)).toBe(true);
 expect(callCanStart(true, 1, true, false)).toBe(false);
 expect(callCanStart(false, 2, true, false)).toBe(false);
});
test('calls require internet and cannot overlap on a device', () => {
 expect(callCanStart(false, 1, false, false)).toBe(false);
 expect(callCanStart(false, 1, true, true)).toBe(false);
});
test('incoming calls do not replace another call or interrupt microphone preparation', () => {
 expect(callCanReceive(false, null, 'incoming')).toBe(true);
 expect(callCanReceive(false, 'active', 'incoming')).toBe(false);
 expect(callCanReceive(true, null, 'incoming')).toBe(false);
 expect(callCanReceive(false, 'active', 'active')).toBe(true);
});
test('unanswered calls expire after sixty seconds', () => {
 const start = '2026-12-17T20:00:00Z'; const now = Date.parse(start);
 expect(callExpired(start, now + 59_999)).toBe(false);
 expect(callExpired(start, now + 60_000)).toBe(true);
});
test('only ringing and accepted calls retain microphone and camera', () => {
 expect(callFinished('ringing')).toBe(false); expect(callFinished('accepted')).toBe(false);
 for (const s of ['ended','declined','missed','failed']) expect(callFinished(s)).toBe(true);
});
