/* eslint-disable @typescript-eslint/no-explicit-any */
if (!(window as any).__codeSyncInjected) {
  (window as any).__codeSyncInjected = true;

  const interceptorLog = (...args: any[]) => {
    console.log('[CodeSync:Interceptor]', ...args);
    window.postMessage({
      type: 'CODESYNC_LOG',
      payload: { prefix: 'CodeSync:Interceptor', level: 'log', args }
    }, '*');
  };

  const startupHost = window.location.hostname;
  interceptorLog('Network interceptor loaded in page context', {
    href: window.location.href,
    hostname: startupHost,
    detected: {
      leetcode: startupHost.includes('leetcode.com') || startupHost.includes('leetcode.cn'),
      codeforces: startupHost.includes('codeforces.'),
      codechef: startupHost.includes('codechef.com'),
      hackerrank: startupHost.includes('hackerrank.com'),
      geeksforgeeks: startupHost.includes('geeksforgeeks.org'),
    },
  });

  if (startupHost.includes('codechef.com')) {
    interceptorLog('[CodeChef] Page detected — monitoring /api/ide/submit (XHR & fetch) and language maps');
  }
  if (startupHost.includes('hackerrank.com')) {
    interceptorLog('[HackerRank] Page detected — monitoring /rest/contests/.../challenges/.../submissions');
  }
  if (startupHost.includes('geeksforgeeks.org')) {
    interceptorLog('[GFG] Page detected — monitoring /api/latest/problems/.../submit/compile & submit/result');
  }

  const parseGfgBody = (body: unknown): { code: string; lang: string; submissionId: string } => {
    const empty = { code: '', lang: '', submissionId: '' };
    if (!body) return empty;
    const pick = (obj: Record<string, any>) => ({
      code: String(obj.user_code ?? obj.code ?? obj.source_code ?? ''),
      lang: String(obj.language ?? obj.lang ?? obj.language_code ?? ''),
      submissionId: String(obj.submission_id ?? obj.submissionId ?? ''),
    });
    if (typeof body === 'string') {
      const trimmed = body.trim();
      if (!trimmed) return empty;
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed === 'object') return pick(parsed);
        } catch {
          return empty;
        }
      }
      try {
        const params = new URLSearchParams(trimmed);
        return {
          code: params.get('user_code') || params.get('code') || params.get('source_code') || '',
          lang: params.get('language') || params.get('lang') || params.get('language_code') || '',
          submissionId: params.get('submission_id') || params.get('submissionId') || '',
        };
      } catch {
        return empty;
      }
    }
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
      return {
        code: body.get('user_code') || body.get('code') || body.get('source_code') || '',
        lang: body.get('language') || body.get('lang') || body.get('language_code') || '',
        submissionId: body.get('submission_id') || body.get('submissionId') || '',
      };
    }
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      return {
        code: String(body.get('user_code') ?? body.get('code') ?? body.get('source_code') ?? ''),
        lang: String(body.get('language') ?? body.get('lang') ?? body.get('language_code') ?? ''),
        submissionId: String(body.get('submission_id') ?? body.get('submissionId') ?? ''),
      };
    }
    if (typeof body === 'object') return pick(body as Record<string, any>);
    return empty;
  };

  if (!(window as any).__codeSyncGfgSubmissions) {
    (window as any).__codeSyncGfgSubmissions = {};
  }
  if (!(window as any).__codeSyncCcSubmissions) {
    (window as any).__codeSyncCcSubmissions = {};
  }
  if (!(window as any).__codeSyncCcLanguages) {
    (window as any).__codeSyncCcLanguages = {};
  }

  const parseCodeChefBody = (body: unknown): { code: string; lang: string; problemCode: string; contestCode: string } => {
    const empty = { code: '', lang: '', problemCode: '', contestCode: '' };
    if (!body) return empty;
    const pick = (obj: Record<string, any>) => ({
      code: String(obj.sourceCode ?? obj.source_code ?? obj.code ?? obj.program ?? ''),
      lang: String(obj.language ?? obj.lang ?? obj.language_id ?? ''),
      problemCode: String(obj.problemCode ?? obj.problem_code ?? ''),
      contestCode: String(obj.contestCode ?? obj.contest_code ?? ''),
    });
    if (typeof body === 'string') {
      const trimmed = body.trim();
      if (!trimmed) return empty;
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed === 'object') return pick(parsed);
        } catch {
          return empty;
        }
      }
      try {
        const params = new URLSearchParams(trimmed);
        return {
          code: params.get('sourceCode') || params.get('source_code') || params.get('code') || params.get('program') || '',
          lang: params.get('language') || params.get('lang') || params.get('language_id') || '',
          problemCode: params.get('problemCode') || params.get('problem_code') || '',
          contestCode: params.get('contestCode') || params.get('contest_code') || '',
        };
      } catch {
        return empty;
      }
    }
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
      return {
        code: body.get('sourceCode') || body.get('source_code') || body.get('code') || body.get('program') || '',
        lang: body.get('language') || body.get('lang') || body.get('language_id') || '',
        problemCode: body.get('problemCode') || body.get('problem_code') || '',
        contestCode: body.get('contestCode') || body.get('contest_code') || '',
      };
    }
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      return {
        code: String(body.get('sourceCode') ?? body.get('source_code') ?? body.get('code') ?? body.get('program') ?? ''),
        lang: String(body.get('language') ?? body.get('lang') ?? body.get('language_id') ?? ''),
        problemCode: String(body.get('problemCode') ?? body.get('problem_code') ?? ''),
        contestCode: String(body.get('contestCode') ?? body.get('contest_code') ?? ''),
      };
    }
    if (typeof body === 'object') return pick(body as Record<string, any>);
    return empty;
  };

  const registerCodeChefLanguages = (json: any) => {
    const list = Array.isArray(json?.languages) ? json.languages : (Array.isArray(json) ? json : []);
    for (const item of list) {
      const id = item?.id ?? item?.language_id;
      const name = item?.short_name || item?.name || item?.full_name || '';
      if (id !== undefined && name) {
        (window as any).__codeSyncCcLanguages[String(id)] = String(name);
      }
    }
  };

  const resolveCodeChefLang = (raw: string): string => {
    const key = String(raw || '').trim();
    if (!key) return '';
    return (window as any).__codeSyncCcLanguages[key] || key;
  };

  const handleCodeChefSubmitResult = (url: string, json: any, reqBody: unknown, method: string, source: 'fetch' | 'xhr') => {
    if (!json || typeof json !== 'object') return;
    if (url.includes('/languages/')) {
      registerCodeChefLanguages(json);
      interceptorLog(`[CodeChef:${source}] Cached languages map:`, Object.keys((window as any).__codeSyncCcLanguages).length);
      return;
    }

    if (method === 'POST' && url.includes('/api/ide/submit')) {
      const reqData = parseCodeChefBody(reqBody);
      const subId = String(json.upid || json.submission_id || json.id || '');
      const resolvedLang = resolveCodeChefLang(reqData.lang || json.language || '');
      const pageCourseMatch = window.location.pathname.match(/\/practice\/course\/[^/?#]+\/([^/?#]+)\/problems\/([^/?#]+)/i);
      const pageSimpleMatch = window.location.pathname.match(/\/(?:problems|submit)\/([A-Z0-9_]+)/i);
      const problemCode = reqData.problemCode || (pageCourseMatch ? pageCourseMatch[2] : (pageSimpleMatch ? pageSimpleMatch[1] : ''));
      const contestCode = reqData.contestCode || (pageCourseMatch ? pageCourseMatch[1] : 'PRACTICE');

      if (subId) {
        (window as any).__codeSyncRecentCcSubId = subId;
        (window as any).__codeSyncCcSubmissions[subId] = {
          problemCode,
          contestCode,
          code: reqData.code,
          lang: resolvedLang,
          timestamp: Math.floor(Date.now() / 1000),
        };
        interceptorLog(`[CodeChef:${source}] Submission initiated:`, {
          subId,
          problemCode,
          contestCode,
          lang: resolvedLang,
          codeLength: reqData.code.length,
        });
      }
      return;
    }

    if (url.includes('/api/ide/submit') || url.includes('/api/ide/status/')) {
      const solMatch = url.match(/solution_id=(\d+)/i) || url.match(/\/status\/(\d+)/i);
      const subId = String((solMatch ? solMatch[1] : '') || json.submission_id || json.id || (window as any).__codeSyncRecentCcSubId || '');
      const rc = String(json.result_code ?? '').toLowerCase();
      const resStr = String(json.result ?? '').toLowerCase();
      const errStatus = String(json.error_status ?? '').toLowerCase();
      const isAccepted =
        rc === 'accepted' ||
        rc === 'ac' ||
        rc === '15' ||
        resStr === 'accepted' ||
        resStr === 'ac' ||
        resStr === '15' ||
        errStatus === 'correct' ||
        json.score === 100;

      interceptorLog(`[CodeChef:${source}] Status poll:`, {
        subId,
        status: json.status,
        result_code: json.result_code,
        result: json.result,
        score: json.score,
        error_status: json.error_status,
        isAccepted,
        keys: Object.keys(json),
      });

      if (isAccepted && subId) {
        const saved = (window as any).__codeSyncCcSubmissions[subId] || {};
        const pageCourseMatch = window.location.pathname.match(/\/practice\/course\/[^/?#]+\/([^/?#]+)\/problems\/([^/?#]+)/i);
        const pageSimpleMatch = window.location.pathname.match(/\/(?:problems|submit)\/([A-Z0-9_]+)/i);
        const problemCode =
          json.problem_code ||
          json.problemCode ||
          saved.problemCode ||
          (pageCourseMatch ? pageCourseMatch[2] : (pageSimpleMatch ? pageSimpleMatch[1] : ''));
        const contestCode =
          json.contest_code ||
          json.contestCode ||
          saved.contestCode ||
          (pageCourseMatch ? pageCourseMatch[1] : 'PRACTICE');
        const lang = resolveCodeChefLang(saved.lang || json.language || json.lang || '');

        interceptorLog(`📢 [CodeChef:${source}] Posting CODESYNC_CODECHEF_ACCEPTED:`, {
          subId,
          problemCode,
          contestCode,
          lang,
          codeLength: (saved.code || '').length,
        });
        window.postMessage({
          type: 'CODESYNC_CODECHEF_ACCEPTED',
          isHistorical: false,
          payload: {
            submissionId: subId,
            problemCode,
            contestCode,
            code: saved.code || '',
            lang,
            timestamp: saved.timestamp || Math.floor(Date.now() / 1000),
          },
        }, '*');
      }
    }
  };

  const originalFetch = window.fetch;

  window.fetch = async function(...args) {
    const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] instanceof Request ? args[0].url : '');
    const reqMethod = typeof args[0] === 'string'
      ? ((args[1] && args[1].method) || 'GET')
      : (args[0] instanceof Request ? args[0].method : ((args[1] && args[1].method) || 'GET'));
    const rawInitBody = args[1] ? args[1].body : undefined;
    let gfgReqBodyPromise: Promise<string | undefined> | null = null;
    if (
      window.location.hostname.includes('geeksforgeeks.org') &&
      rawInitBody === undefined &&
      args[0] instanceof Request &&
      (reqUrl.includes('/submit/compile') || reqUrl.includes('/submission/submit/result'))
    ) {
      try {
        gfgReqBodyPromise = args[0].clone().text().catch(() => undefined);
      } catch {
        gfgReqBodyPromise = null;
      }
    }
    const response = await originalFetch(...args);

    try {
      const url = reqUrl;
      const hostname = window.location.hostname;
      const isLeetCode = hostname.includes('leetcode.com') || hostname.includes('leetcode.cn');
      const isCodeforces = hostname.includes('codeforces.');
      const isCodeChef = hostname.includes('codechef.com');
      const isHackerRank = hostname.includes('hackerrank.com');
      const isGeeksforGeeks = hostname.includes('geeksforgeeks.org');

      // ── 1. LeetCode Interception ───────────────────────────────────────────
      if (isLeetCode) {
        const isGraphQL = url.includes('/graphql') || url.includes('leetcode.com/graphql');
        const isCheck = url.includes('/check/');
        const isSubmit = url.includes('/submit') || url.includes('/submit/');

        if (isGraphQL || isCheck || isSubmit) {
          interceptorLog(`⚡ Intercepted LeetCode request: ${url}`);
          const cloned = response.clone();
          cloned.json().then(function(json) {
            if (isSubmit && json) {
              interceptorLog('Submission initiated response:', json);
              if (json.submission_id) {
                (window as any).__codeSyncRecentJudgeId = String(json.submission_id);
                (window as any).__codeSyncRecentJudgeTime = Date.now();
              }
            }

            if (isCheck && json) {
              const match = url.match(/submissions\/detail\/(\d+)/) || url.match(/check\/(\d+)/);
              const subId = match ? match[1] : ((window as any).__codeSyncRecentJudgeId || null);
              const isAccepted = json.status_code === 10 || json.statusCode === 10 || json.status_msg === 'Accepted' || (json.state === 'SUCCESS' && json.status_code === 10);
              interceptorLog('🔍 Checked judging status. SubId:', subId, 'isAccepted:', isAccepted, json);
              if (subId && isAccepted) {
                (window as any).__codeSyncRecentJudgeId = subId;
                (window as any).__codeSyncRecentJudgeTime = Date.now();
                interceptorLog('📢 Posting CODESYNC_JUDGING_ACCEPTED for subId:', subId);
                window.postMessage({
                  type: 'CODESYNC_JUDGING_ACCEPTED',
                  payload: { submissionId: subId }
                }, '*');
              }
            }

            if (isGraphQL && json) {
              if (json.data && json.data.submissionProgress) {
                const progress = json.data.submissionProgress;
                if (progress && progress.state === 'SUCCESS' && progress.statusCode === 10) {
                  const subId = String(progress.submissionId || '');
                  if (subId) {
                    (window as any).__codeSyncRecentJudgeId = subId;
                    (window as any).__codeSyncRecentJudgeTime = Date.now();
                    window.postMessage({
                      type: 'CODESYNC_JUDGING_ACCEPTED',
                      payload: { submissionId: subId }
                    }, '*');
                  }
                }
              }

              if (json.data && json.data.submissionDetails) {
                const details = json.data.submissionDetails;
                if (details && details.statusCode === 10) {
                  const subId = String(details.id || '');
                  const recentJudgeId = (window as any).__codeSyncRecentJudgeId;
                  const recentJudgeTime = (window as any).__codeSyncRecentJudgeTime || 0;
                  const isActiveJudge = recentJudgeId === subId && (Date.now() - recentJudgeTime < 10000);

                  window.postMessage({
                    type: 'CODESYNC_SUBMISSION_ACCEPTED',
                    isHistorical: !isActiveJudge,
                    payload: {
                      submissionId: subId,
                      code: details.code || '',
                      lang: details.lang ? details.lang.name : '',
                      runtime: details.runtime || '',
                      memory: details.memory || '',
                      timestamp: details.timestamp || Math.floor(Date.now() / 1000),
                      question: details.question || null,
                    }
                  }, '*');
                }
              }

              if (json.data && json.data.question) {
                const q = json.data.question;
                if (q.questionId || q.titleSlug || q.title) {
                  window.postMessage({
                    type: 'CODESYNC_QUESTION_METADATA',
                    payload: { question: q }
                  }, '*');
                }
              }

              if (json.data && json.data.submissionList) {
                const submissions = json.data.submissionList.submissions || [];
                for (const sub of submissions) {
                  if (sub.statusDisplay === 'Accepted') {
                    window.postMessage({
                      type: 'CODESYNC_SUBMISSION_LIST_ACCEPTED',
                      isHistorical: true,
                      payload: {
                        submissionId: String(sub.id),
                        lang: sub.lang || '',
                        timestamp: sub.timestamp || Math.floor(Date.now() / 1000),
                      }
                    }, '*');
                    break;
                  }
                }
              }
            }
          }).catch(function() {});
        }
      }

      // ── 2. Codeforces Interception ─────────────────────────────────────────
      if (isCodeforces && (url.includes('/data/submit') || url.includes('/data/judge') || url.includes('/data/problemSubmission') || url.includes('mySubmissions') || url.includes('/api/'))) {
        interceptorLog(`⚡ Intercepted Codeforces request: ${url}`);
        const cloned = response.clone();
        cloned.json().then(function(json) {
          if (json) {
            const verdict = json.verdict || json.status || (json.result && json.result[0] ? json.result[0].verdict : null);
            if (verdict === 'OK' || verdict === 'Accepted') {
              const subId = String(json.submissionId || json.id || (json.result && json.result[0] ? json.result[0].id : Date.now()));
              const contestMatch = window.location.pathname.match(/(?:contest|problemset\/problem)\/(\d+)\/([A-Z0-9]+)/i);
              const contestId = json.contestId || (contestMatch ? contestMatch[1] : 'CF');
              const index = json.index || json.problem?.index || (contestMatch ? contestMatch[2] : 'Problem');
              const problemName = json.problemName || json.problem?.name || `${contestId}${index}`;
              const lang = json.language || json.programType || '';
              const rating = json.rating || json.problem?.rating || 1200;

              interceptorLog('📢 Codeforces Accepted Submission Detected:', subId, `${contestId}${index}`);
              window.postMessage({
                type: 'CODESYNC_CODEFORCES_ACCEPTED',
                payload: {
                  submissionId: subId,
                  contestId,
                  index,
                  problemName,
                  lang,
                  rating,
                  timestamp: Math.floor(Date.now() / 1000),
                }
              }, '*');
            }
          }
        }).catch(function() {});
      }

      // ── 3. CodeChef Fetch Interception ─────────────────────────────────────
      if (isCodeChef && (url.includes('/api/ide/submit') || url.includes('/api/ide/status/') || url.includes('/languages/'))) {
        const cloned = response.clone();
        cloned.json().then(function(json) {
          handleCodeChefSubmitResult(url, json, rawInitBody, reqMethod.toUpperCase(), 'fetch');
        }).catch(function() {});
      }

      // ── 4. HackerRank Fetch Interception (fallback alongside XHR) ─────────
      if (isHackerRank && url.includes('/rest/contests/') && url.includes('/challenges/')) {
        const subMatch = url.match(/\/rest\/contests\/([^/?#]+)\/challenges\/([^/?#]+)\/submissions(?:\/(\d+))?(?:[?#]|$)/i);
        if (subMatch) {
          const cloned = response.clone();
          cloned.json().then(function(json) {
            const model = json && (json.model || json);
            if (!model || typeof model !== 'object') return;
            const contest = decodeURIComponent(subMatch[1]);
            const slug = decodeURIComponent(subMatch[2]);
            const subId = String(model.id || subMatch[3] || '');
            if (reqMethod.toUpperCase() === 'POST' && subId) {
              (window as any).__codeSyncRecentHrSubId = subId;
              (window as any).__codeSyncRecentHrSubTime = Date.now();
              interceptorLog('[HackerRank:fetch] Submission initiated:', { subId, contest, slug });
            } else if (subId) {
              const statusStr = String(model.status || '');
              interceptorLog('[HackerRank:fetch] Submission status:', {
                subId, contest, slug, status: statusStr, language: model.language, hasCode: Boolean(model.code), modelKeys: Object.keys(model),
              });
              if (statusStr.toLowerCase() === 'accepted') {
                const isActive = (window as any).__codeSyncRecentHrSubId === subId && (Date.now() - ((window as any).__codeSyncRecentHrSubTime || 0) < 60000);
                window.postMessage({
                  type: 'CODESYNC_HACKERRANK_ACCEPTED',
                  isHistorical: !isActive,
                  payload: {
                    submissionId: subId,
                    contest,
                    slug,
                    code: model.code || '',
                    lang: model.language || '',
                    status: statusStr,
                    timestamp: model.created_at || model.timestamp || Math.floor(Date.now() / 1000),
                    challengeId: model.challenge_id || null,
                  },
                }, '*');
              }
            }
          }).catch(function(err) {
            interceptorLog('[HackerRank:fetch] JSON parse error:', url, String(err));
          });
        }
      }

      // ── 5. GeeksforGeeks Fetch Interception ────────────────────────────────
      if (isGeeksforGeeks && url.includes('geeksforgeeks.org/api/latest/problems/')) {
        const submitMatch = url.match(/\/api\/latest\/problems\/([^/?#]+)\/submit\/compile(?:\/)?(?:[?#]|$)/i);
        const resultMatch = /\/api\/latest\/problems\/submission\/submit\/result(?:\/)?(?:[?#]|$)/i.test(url);
        const metaMatch = url.match(/\/api\/latest\/problems\/([^/?#]+)\/metainfo(?:\/)?(?:[?#]|$)/i);

        if (submitMatch) {
          const cloned = response.clone();
          const bodySourcePromise = gfgReqBodyPromise || Promise.resolve(rawInitBody);
          Promise.all([cloned.json(), bodySourcePromise]).then(function([json, bodyVal]) {
            const subId = String(json?.results?.submission_id || '');
            const slug = decodeURIComponent(submitMatch[1]);
            const reqData = parseGfgBody(bodyVal);
            if (subId) {
              (window as any).__codeSyncRecentGfgSubId = subId;
              (window as any).__codeSyncGfgSubmissions[subId] = {
                slug,
                code: reqData.code,
                lang: reqData.lang,
                timestamp: Math.floor(Date.now() / 1000),
              };
              interceptorLog('[GFG:fetch] Submission initiated:', {
                subId,
                slug,
                lang: reqData.lang,
                codeLength: reqData.code.length,
              });
            }
          }).catch(function(err) {
            interceptorLog('[GFG:fetch] submit parse error:', String(err));
          });
        } else if (resultMatch) {
          const cloned = response.clone();
          const bodySourcePromise = gfgReqBodyPromise || Promise.resolve(rawInitBody);
          Promise.all([cloned.json(), bodySourcePromise]).then(function([json, bodyVal]) {
            const reqData = parseGfgBody(bodyVal);
            const subId = reqData.submissionId || String((window as any).__codeSyncRecentGfgSubId || '');
            const statusStr = String(json?.status || '');
            const viewMode = String(json?.view_mode || '');
            const subStatus = json?.sub_status;
            const isAccepted =
              statusStr.toUpperCase() === 'SUCCESS' &&
              (subStatus === 1 || viewMode.toLowerCase() === 'correct');

            interceptorLog('[GFG:fetch] Result poll:', {
              subId,
              status: statusStr,
              subStatus,
              viewMode,
              passed: json?.test_cases_processed,
              total: json?.total_test_cases,
              isAccepted,
            });

            if (isAccepted && subId) {
              const saved = (window as any).__codeSyncGfgSubmissions[subId] || {};
              const pageSlugMatch = window.location.pathname.match(/\/problems\/([^/?#]+)/i);
              const slug = saved.slug || (pageSlugMatch ? decodeURIComponent(pageSlugMatch[1]) : '');
              interceptorLog('📢 [GFG:fetch] Posting CODESYNC_GFG_ACCEPTED:', { subId, slug, codeLength: (saved.code || '').length, lang: saved.lang || '' });
              window.postMessage({
                type: 'CODESYNC_GFG_ACCEPTED',
                isHistorical: false,
                payload: {
                  submissionId: subId,
                  slug,
                  code: saved.code || '',
                  lang: saved.lang || '',
                  timestamp: saved.timestamp || Math.floor(Date.now() / 1000),
                },
              }, '*');
            }
          }).catch(function(err) {
            interceptorLog('[GFG:fetch] result parse error:', String(err));
          });
        } else if (metaMatch) {
          const cloned = response.clone();
          cloned.json().then(function(json) {
            const results = json?.results;
            if (results && results.id) {
              window.postMessage({
                type: 'CODESYNC_GFG_METADATA',
                payload: {
                  slug: decodeURIComponent(metaMatch[1]),
                  problemId: String(results.id),
                },
              }, '*');
            }
          }).catch(function() {});
        }
      }

    } catch (e) {
      interceptorLog('Interceptor fetch error:', String(e));
    }

    return response;
  };

  // Also intercept XMLHttpRequest for legacy/AJAX support
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  (XMLHttpRequest.prototype as any).open = function(method: string, url: string | URL, ...rest: any[]) {
    (this as any)._codeSyncMethod = method;
    (this as any)._codeSyncUrl = typeof url === 'string' ? url : url?.toString?.() || '';
    return (originalXHROpen as any).apply(this, [method, url, ...rest]);
  };

  (XMLHttpRequest.prototype as any).send = function(this: any, body?: any) {
    const urlStr = String(this._codeSyncUrl || '');
    const methodStr = String(this._codeSyncMethod || 'GET').toUpperCase();
    const isGraphQL = urlStr.includes('/graphql') || urlStr.includes('leetcode.com/graphql');
    const isCheck = urlStr.includes('/check/');
    const isCodeforces = window.location.hostname.includes('codeforces.');
    const isCodeChef = window.location.hostname.includes('codechef.com');
    const isHackerRank = window.location.hostname.includes('hackerrank.com');
    const isGeeksforGeeks = window.location.hostname.includes('geeksforgeeks.org');

    if (isGeeksforGeeks && urlStr.includes('geeksforgeeks.org/api/latest/problems/')) {
      const submitMatch = urlStr.match(/\/api\/latest\/problems\/([^/?#]+)\/submit\/compile(?:\/)?(?:[?#]|$)/i);
      const resultMatch = /\/api\/latest\/problems\/submission\/submit\/result(?:\/)?(?:[?#]|$)/i.test(urlStr);
      if (submitMatch) {
        this.addEventListener('load', function(this: any) {
          try {
            const json = JSON.parse(this.responseText);
            const subId = String(json?.results?.submission_id || '');
            const reqData = parseGfgBody(body);
            if (subId) {
              (window as any).__codeSyncRecentGfgSubId = subId;
              (window as any).__codeSyncGfgSubmissions[subId] = {
                slug: decodeURIComponent(submitMatch[1]),
                code: reqData.code,
                lang: reqData.lang,
                timestamp: Math.floor(Date.now() / 1000),
              };
            }
          } catch {
            // Ignore XHR parse errors
          }
        });
      } else if (resultMatch) {
        this.addEventListener('load', function(this: any) {
          try {
            const json = JSON.parse(this.responseText);
            const reqData = parseGfgBody(body);
            const subId = reqData.submissionId || String((window as any).__codeSyncRecentGfgSubId || '');
            const isAccepted =
              String(json?.status || '').toUpperCase() === 'SUCCESS' &&
              (json?.sub_status === 1 || String(json?.view_mode || '').toLowerCase() === 'correct');
            if (isAccepted && subId) {
              const saved = (window as any).__codeSyncGfgSubmissions[subId] || {};
              const pageSlugMatch = window.location.pathname.match(/\/problems\/([^/?#]+)/i);
              const slug = saved.slug || (pageSlugMatch ? decodeURIComponent(pageSlugMatch[1]) : '');
              window.postMessage({
                type: 'CODESYNC_GFG_ACCEPTED',
                isHistorical: false,
                payload: {
                  submissionId: subId,
                  slug,
                  code: saved.code || '',
                  lang: saved.lang || '',
                  timestamp: saved.timestamp || Math.floor(Date.now() / 1000),
                },
              }, '*');
            }
          } catch {
            // Ignore XHR parse errors
          }
        });
      }
    }

    if (isHackerRank && urlStr.includes('/rest/contests/') && urlStr.includes('/challenges/')) {
      const subMatch = urlStr.match(/\/rest\/contests\/([^/?#]+)\/challenges\/([^/?#]+)\/submissions(?:\/(\d+))?(?:[?#]|$)/i);
      const challengeMatch = !subMatch ? urlStr.match(/\/rest\/contests\/([^/?#]+)\/challenges\/([^/?#]+)(?:[?#]|$)/i) : null;

      if (subMatch) {
        this.addEventListener('load', function(this: any) {
          try {
            const json = JSON.parse(this.responseText);
            const model = json && (json.model || json);
            if (!model || typeof model !== 'object') return;
            const contest = decodeURIComponent(subMatch[1]);
            const slug = decodeURIComponent(subMatch[2]);
            const subId = String(model.id || subMatch[3] || '');

            if (methodStr === 'POST' && subId) {
              (window as any).__codeSyncRecentHrSubId = subId;
              (window as any).__codeSyncRecentHrSubTime = Date.now();
              interceptorLog('[HackerRank:xhr] Submission initiated:', { subId, contest, slug });
              return;
            }

            const statusStr = String(model.status || '');
            interceptorLog('[HackerRank:xhr] Submission poll:', {
              subId,
              contest,
              slug,
              httpStatus: this.status,
              status: statusStr,
              language: model.language,
              hasCode: Boolean(model.code),
              codeLength: typeof model.code === 'string' ? model.code.length : 0,
              createdAt: model.created_at,
              modelKeys: Object.keys(model),
            });

            if (subId && statusStr.toLowerCase() === 'accepted') {
              const recentId = (window as any).__codeSyncRecentHrSubId;
              const recentTime = (window as any).__codeSyncRecentHrSubTime || 0;
              const isActive = recentId === subId && (Date.now() - recentTime < 60000);
              interceptorLog('📢 [HackerRank:xhr] Posting CODESYNC_HACKERRANK_ACCEPTED:', { subId, slug, isActive });
              window.postMessage({
                type: 'CODESYNC_HACKERRANK_ACCEPTED',
                isHistorical: !isActive,
                payload: {
                  submissionId: subId,
                  contest,
                  slug,
                  code: model.code || '',
                  lang: model.language || '',
                  status: statusStr,
                  timestamp: model.created_at || model.timestamp || Math.floor(Date.now() / 1000),
                  challengeId: model.challenge_id || null,
                },
              }, '*');
            }
          } catch (err) {
            interceptorLog('[HackerRank:xhr] JSON parse error:', urlStr, String(err));
          }
        });
      } else if (challengeMatch && methodStr === 'GET') {
        this.addEventListener('load', function(this: any) {
          try {
            const json = JSON.parse(this.responseText);
            const model = json && json.model;
            if (model && model.slug) {
              interceptorLog('[HackerRank:xhr] Pre-cached challenge metadata:', {
                slug: model.slug,
                name: model.name,
                difficulty: model.difficulty_name,
              });
              window.postMessage({
                type: 'CODESYNC_HACKERRANK_CHALLENGE_METADATA',
                payload: {
                  contest: decodeURIComponent(challengeMatch[1]),
                  challenge: model,
                },
              }, '*');
            }
          } catch {
            // Ignore non-JSON challenge responses
          }
        });
      }
    }

    if (isCodeChef && (urlStr.includes('/api/ide/submit') || urlStr.includes('/api/ide/status/') || urlStr.includes('/languages/'))) {
      this.addEventListener('load', function(this: any) {
        try {
          const json = JSON.parse(this.responseText);
          handleCodeChefSubmitResult(urlStr, json, body, methodStr, 'xhr');
        } catch {
          // Ignore non-JSON CodeChef responses
        }
      });
    }

    if (isGraphQL || isCheck || isCodeforces) {
      this.addEventListener('load', function(this: any) {
        try {
          const json = JSON.parse(this.responseText);

          if (isCheck && json) {
            const match = urlStr.match(/submissions\/detail\/(\d+)/);
            const subId = match ? match[1] : null;
            const isAccepted = json.status_code === 10 || json.statusCode === 10 || json.status_msg === 'Accepted';
            if (subId && isAccepted) {
              window.postMessage({
                type: 'CODESYNC_JUDGING_ACCEPTED',
                payload: { submissionId: subId }
              }, '*');
            }
          }

          if (isGraphQL && json && json.data && json.data.submissionDetails) {
            const details = json.data.submissionDetails;
            if (details && details.statusCode === 10) {
              window.postMessage({
                type: 'CODESYNC_SUBMISSION_ACCEPTED',
                payload: {
                  submissionId: details.id || '',
                  code: details.code || '',
                  lang: details.lang ? details.lang.name : '',
                  runtime: details.runtime || '',
                  memory: details.memory || '',
                  timestamp: details.timestamp || Math.floor(Date.now() / 1000),
                  question: details.question || null,
                }
              }, '*');
            }
          }

          if (isCodeforces && json) {
            const verdict = json.verdict || json.status;
            if (verdict === 'OK') {
              const subId = String(json.submissionId || Date.now());
              const contestMatch = window.location.pathname.match(/(?:contest|problemset\/problem)\/(\d+)\/([A-Z0-9]+)/i);
              window.postMessage({
                type: 'CODESYNC_CODEFORCES_ACCEPTED',
                payload: {
                  submissionId: subId,
                  contestId: contestMatch ? contestMatch[1] : 'CF',
                  index: contestMatch ? contestMatch[2] : 'A',
                  timestamp: Math.floor(Date.now() / 1000),
                }
              }, '*');
            }
          }
        } catch {
          // Ignore JSON parse errors
        }
      });
    }
    return originalXHRSend.call(this, body);
  };
}
export {};
