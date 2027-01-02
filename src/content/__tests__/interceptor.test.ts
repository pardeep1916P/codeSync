// @vitest-environment happy-dom
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const replies: Record<string, unknown> = {};

beforeAll(async () => {
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL('https://www.codechef.com/problems/FLOW001');
  window.fetch = vi.fn(async (input: unknown) => {
    const url = input instanceof Request ? input.url : String(input);
    return new Response(JSON.stringify(replies[new URL(url).pathname]));
  }) as unknown as typeof window.fetch;
  await import('../interceptor');
});

afterAll(() => vi.restoreAllMocks());

it.each([
  ['a plain call', (url: string, init: RequestInit) => window.fetch(url, init)],
  ['a Request object', (url: string, init: RequestInit) => window.fetch(new Request(url, init))],
])('captures the CodeChef source from %s', async (_, send) => {
  const post = vi.spyOn(window, 'postMessage').mockClear();
  replies['/api/ide/submit'] = { upid: 77 };
  replies['/api/ide/status/77'] = { result_code: 'accepted' };
  const body = JSON.stringify({ sourceCode: 'print(1)', language: 'PYTH 3', problemCode: 'FLOW001', contestCode: 'PRACTICE' });

  await send('https://www.codechef.com/api/ide/submit', { method: 'POST', body });
  await new Promise((resolve) => setTimeout(resolve, 20));
  await window.fetch('https://www.codechef.com/api/ide/status/77');

  await vi.waitFor(() => expect(post).toHaveBeenCalledWith(expect.objectContaining({
    type: 'CODESYNC_CODECHEF_ACCEPTED',
    payload: expect.objectContaining({ submissionId: '77', problemCode: 'FLOW001', code: 'print(1)', lang: 'PYTH 3' }),
  }), '*'));
});
