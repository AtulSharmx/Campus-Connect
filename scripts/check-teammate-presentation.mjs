import assert from 'node:assert/strict';
import { postAvailability, isOpen, postStatus } from '../src/lib/teammatePresentation.ts';

const now = Date.parse('2026-11-07T06:30:00Z');
const post = { is_hidden: false, expires_at: '2026-11-07T18:30:00Z', state: 'open', accepted: 0, slots: 1 };
assert.equal(postAvailability(post, now), '1 spot available');
assert.equal(postAvailability({ ...post, slots: 3, accepted: 1 }, now), '2 spots available');
for (const closed of [{ ...post, state: 'complete' }, { ...post, accepted: 1 }]) {
  assert.equal(postStatus(closed, now), 'Team complete');
  assert.equal(isOpen(closed, now), false);
  assert.equal(postAvailability(closed, now), 'No longer taking requests');
}
assert.equal(isOpen(post, Date.parse(post.expires_at)), false);
assert.equal(postAvailability(post, Date.parse(post.expires_at)), 'Requests closed');
assert.equal(postAvailability({ ...post, is_hidden: true }, now), 'This post is unavailable');
assert.equal(isOpen({ ...post, state: 'open' }, now), true);
console.log('Passed teammate availability: open, partial, manually complete, full, expiry boundary, hidden and reopened.');
