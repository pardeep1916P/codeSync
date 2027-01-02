import { expect, it } from 'vitest';
import { isOnDomain } from '../host';

it.each([
  ['codechef.com', true],
  ['www.codechef.com', true],
  ['WWW.CodeChef.com', true],
  ['codechef.com.evil.com', false],
  ['notcodechef.com', false],
  ['', false],
])('isOnDomain(%j) is %j', (hostname, expected) => {
  expect(isOnDomain(hostname, 'leetcode.com', 'codechef.com')).toBe(expected);
});
