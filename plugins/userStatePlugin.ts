import type { Plugin, Connect } from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Dev/preview-server middleware that persists per-domain user state to disk:
 *
 *   GET  /api/user-state/:domainId  -> domains/<domainId>/user-state.json (or {} if missing)
 *   POST /api/user-state/:domainId  -> writes the JSON body to that file (atomic, pretty-printed)
 *
 * Writing to disk keeps progress, notes and chat links versionable in Git.
 * The client falls back to localStorage when this endpoint is unavailable (static builds).
 */
const DOMAIN_ID = /^[a-z0-9][a-z0-9-_]{0,79}$/i;
const MAX_BODY = 5 * 1024 * 1024;

export function userStatePlugin(rootDir: string): Plugin {
  const domainsDir = path.join(rootDir, 'domains');
  const prepDir = path.join(rootDir, 'prep');
  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = req.url ?? '';
    const match = url.match(/^\/api\/user-state\/([^/?#]+)/);
    if (!match) {
      if (url === '/api/health') return send(res, 200, { ok: true, persistence: 'disk' });
      return next();
    }

    const domainId = decodeURIComponent(match[1]);
    if (!DOMAIN_ID.test(domainId)) return send(res, 400, { error: 'invalid domain id' });

    // "prep-<track>" scopes map to prep/<track>/, everything else to domains/<id>/.
    const isPrep = domainId.startsWith('prep-');
    const parent = isPrep ? prepDir : domainsDir;
    const domainPath = path.join(parent, isPrep ? domainId.slice(5) : domainId);
    const statePath = path.join(domainPath, 'user-state.json');
    // Defence in depth against traversal even though the regex already blocks it.
    if (!statePath.startsWith(parent + path.sep)) return send(res, 400, { error: 'invalid path' });

    try {
      await fs.access(domainPath);
    } catch {
      return send(res, 404, { error: `domain "${domainId}" not found` });
    }

    try {
      if (req.method === 'GET') {
        try {
          const raw = await fs.readFile(statePath, 'utf8');
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.statusCode = 200;
          return res.end(raw.trim() ? raw : '{}');
        } catch {
          return send(res, 200, {});
        }
      }

      if (req.method === 'POST' || req.method === 'PUT') {
        const body = await readBody(req);
        let parsed: unknown;
        try {
          parsed = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'body must be JSON' });
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return send(res, 400, { error: 'body must be a JSON object' });
        }
        const tmp = `${statePath}.${process.pid}.${Date.now()}.tmp`;
        await fs.writeFile(tmp, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
        await fs.rename(tmp, statePath);
        return send(res, 200, { ok: true, savedAt: new Date().toISOString() });
      }

      return send(res, 405, { error: 'method not allowed' });
    } catch (err) {
      return send(res, 500, { error: (err as Error).message });
    }
  };

  return {
    name: 'system-explorer:user-state',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

function send(res: Parameters<Connect.NextHandleFunction>[1], status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function readBody(req: Parameters<Connect.NextHandleFunction>[0]): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
