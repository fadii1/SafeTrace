import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DEMO_DISTRICTS,
  HISTORICAL_MONTHLY_BASELINE,
} from '../data/demoData.ts';
import {
  type AuthTokenPayload,
  hashPassword,
  safeCompareSecret,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './crypto.ts';
import { EvidenceValidationError, parseEvidencePayload } from './evidence.ts';
import {
  createUserAccount,
  findUserByEmail,
  getAuthSystemStatus,
  getEvidenceFile,
  getNextReportSequenceNumber,
  insertAnonymousReport,
  insertReportEvidence,
  insertEncryptedSupportInquiry,
  listReportsForAdmin,
  listReviewHistory,
  listSanitizedReportsForPublicAnalytics,
  updateReportDecision,
  StorageError,
} from './store.ts';
import {
  type CommunityReport,
  type DistrictId,
  ReportCategory,
  ReportStatus,
  type ReviewHistoryEntry,
} from '../types/safetrace.ts';
import {
  detectPotentialDuplicate,
  screenAndRedactText,
  suggestReportCategory,
} from '../utils/privacyScreening.ts';
import {
  ROUTE_REDIRECTS,
  ROUTES,
  findRouteMeta,
  normalizePath,
} from '../seo/routes.ts';
import { resolveSiteUrl } from '../seo/siteUrl.ts';

interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

// ---------------------------------------------------------------------------
// Session cookie helpers (httpOnly so the token is never readable by page JS)
// ---------------------------------------------------------------------------
const SESSION_COOKIE = 'st_session';
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000; // matches token expiry in crypto.ts

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

function isSecureRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isSecureRequest(req),
    maxAge: SESSION_MAX_AGE_MS,
    path: '/',
  });
}

function clearSessionCookie(req: Request, res: Response) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isSecureRequest(req),
    path: '/',
  });
}

// ---------------------------------------------------------------------------
// Minimal in-memory rate limiter for credential endpoints
// ---------------------------------------------------------------------------
function createRateLimiter(maxAttempts: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    // Vercel passes the real client IP in this header; elsewhere use Express's req.ip.
    const vercelIp = req.headers['x-real-ip'];
    const key =
      (process.env.VERCEL && typeof vercelIp === 'string' && vercelIp) || req.ip || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 10_000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > maxAttempts) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
      return;
    }
    next();
  };
}

const authRateLimit = createRateLimiter(10, 15 * 60 * 1000);

function publicUser(user: { id: string; email: string; role: 'citizen' | 'admin' }) {
  return { id: user.id, email: user.email, role: user.role };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : readCookie(req, SESSION_COOKIE);

  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const decoded = verifyAuthToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }

  req.user = decoded;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin role authorization required.' });
    return;
  }
  next();
}

const VALID_CATEGORIES = new Set(Object.values(ReportCategory));
const VALID_STATUSES = new Set(Object.values(ReportStatus));
const VALID_DISTRICTS = new Set(DEMO_DISTRICTS.map((d) => d.id));

export async function createApp() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  const isProduction =
    process.env.NODE_ENV === 'production' || process.argv.includes('--production');
  const siteUrl = resolveSiteUrl(process.env);
  const canonicalHost = siteUrl ? new URL(siteUrl).host : '';
  const adminInviteCode = process.env.ADMIN_SIGNUP_CODE?.trim() || '';

  if (isProduction && !siteUrl) {
    console.warn(
      '[SafeTrace] SITE_URL is not set. Every response is sent with "X-Robots-Tag: noindex" until you set SITE_URL to your public domain.'
    );
  }

  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1);

  // Report submissions may carry up to 3 photos; every other endpoint keeps a small body limit.
  const smallJson = express.json({ limit: '256kb' });
  const reportJson = express.json({ limit: '8mb' });
  app.use((req, res, next) =>
    req.method === 'POST' && req.path === '/api/reports'
      ? reportJson(req, res, next)
      : smallJson(req, res, next)
  );

  // Basic security headers (allow framing inside AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // SEO host rules: one canonical host, www/non-www redirect, and no indexing of
  // preview/staging hosts or legacy URLs.
  app.use((req, res, next) => {
    const host = req.headers.host ?? '';
    const isGet = req.method === 'GET' || req.method === 'HEAD';

    if (canonicalHost && host && host !== canonicalHost) {
      const bare = (h: string) => h.replace(/^www\./i, '').toLowerCase();
      if (isGet && bare(host) === bare(canonicalHost)) {
        res.redirect(301, `${siteUrl}${req.originalUrl}`);
        return;
      }
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    } else if (!canonicalHost) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    if (isGet && !req.path.startsWith('/api')) {
      const query = req.originalUrl.slice(req.path.length);
      const alias = ROUTE_REDIRECTS[req.path] ?? ROUTE_REDIRECTS[normalizePath(req.path)];
      if (alias) {
        res.redirect(301, `${alias}${query}`);
        return;
      }
      // Trailing slash duplicates (/about/ -> /about)
      if (req.path.length > 1 && req.path.endsWith('/') && findRouteMeta(req.path)) {
        res.redirect(301, `${normalizePath(req.path)}${query}`);
        return;
      }
    }
    next();
  });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    const host = req.headers.host ?? '';
    if (!canonicalHost || host !== canonicalHost) {
      res.send('User-agent: *\nDisallow: /\n');
      return;
    }
    // Search engines and AI assistants (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, ...)
    // are all allowed on public pages. Private areas are excluded for everyone.
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /admin',
        'Disallow: /login',
        'Disallow: /signup',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const base = siteUrl || `http://localhost:${PORT}`;
    const lastmod = new Date().toISOString().slice(0, 10);
    const urls = ROUTES.filter((r) => r.indexable)
      .map(
        (r) =>
          `  <url>\n    <loc>${base}${r.path}</loc>\n    <lastmod>${lastmod}</lastmod>\n` +
          (r.changefreq ? `    <changefreq>${r.changefreq}</changefreq>\n` : '') +
          (r.priority !== undefined ? `    <priority>${r.priority.toFixed(1)}</priority>\n` : '') +
          '  </url>'
      )
      .join('\n');
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );
  });

  // Plain-text site summary for AI assistants (https://llmstxt.org)
  app.get('/llms.txt', (_req, res) => {
    const base = siteUrl || `http://localhost:${PORT}`;
    const pages = ROUTES.filter((r) => r.indexable)
      .map((r) => `- [${r.title}](${base}${r.path}): ${r.description}`)
      .join('\n');
    res
      .type('text/plain')
      .send(
        `# SafeTrace\n\n> Privacy-first community platform for anonymous drug-activity reporting, aggregated neighborhood trends, and addiction recovery support. Reports are unverified observations, never proof of wrongdoing.\n\n## Pages\n\n${pages}\n`
      );
  });

  // Auth status endpoint (never leaks secrets)
  app.get('/api/auth/status', async (_req, res) => {
    try {
      const status = await getAuthSystemStatus();
      // Which settings this server can see (true/false only, never the values).
      const has = (name: string) => Boolean(process.env[name]?.trim());
      res.json({
        ...status,
        adminInviteEnabled: Boolean(adminInviteCode),
        config: {
          supabaseUrl: has('SUPABASE_URL'),
          supabaseKey: has('SUPABASE_SERVICE_ROLE_KEY'),
          demoAdmin: has('DEMO_ADMIN_EMAIL') && has('DEMO_ADMIN_PASSWORD'),
          authSecret: has('AUTH_TOKEN_SECRET'),
          encryptionKey: has('ENCRYPTION_KEY'),
        },
      });
    } catch (err) {
      console.error('[SafeTrace] /api/auth/status error:', err);
      res.status(500).json({
        error: 'Unable to check authentication status.',
        // Shows e.g. "relation safetrace_users does not exist" or "Invalid API key" so setup
        // problems can be diagnosed from the browser. Contains no secrets.
        storageError: err instanceof StorageError ? err.message : undefined,
      });
    }
  });

  // Signup for citizen and moderator (admin) accounts.
  app.post('/api/auth/signup', authRateLimit, async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const role: 'citizen' | 'admin' = req.body?.role === 'admin' ? 'admin' : 'citizen';
      const adminCode = typeof req.body?.adminCode === 'string' ? req.body.adminCode.trim() : '';

      if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      // Moderator signup is open. Setting ADMIN_SIGNUP_CODE makes an invite code mandatory.
      if (role === 'admin' && adminInviteCode) {
        if (!adminCode || !safeCompareSecret(adminCode, adminInviteCode)) {
          res.status(403).json({ error: 'The moderator invite code is incorrect.' });
          return;
        }
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = hashPassword(password);
      const user = await createUserAccount({ email, passwordHash, role });
      const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
      setSessionCookie(req, res, token);

      res.status(201).json({ user: publicUser(user) });
    } catch {
      res.status(500).json({ error: 'Could not create account.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Login (Citizen or Admin)
  app.post('/api/auth/login', authRateLimit, async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const expectedRole =
        req.body?.expectedRole === 'admin' || req.body?.expectedRole === 'citizen'
          ? req.body.expectedRole
          : undefined;

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = await findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      if (expectedRole && user.role !== expectedRole) {
        res.status(403).json({
          error:
            expectedRole === 'admin'
              ? 'This account does not have admin privileges.'
              : 'Please sign in via the Admin tab for moderator accounts.',
        });
        return;
      }

      const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
      setSessionCookie(req, res, token);
      res.json({ user: publicUser(user) });
    } catch {
      res.status(500).json({ error: 'Login failed.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: {
        id: req.user!.userId,
        email: req.user!.email,
        role: req.user!.role,
      },
    });
  });

  // Public aggregated analytics endpoint (never exposes identities or full encrypted descriptions)
  app.get('/api/analytics', async (_req, res) => {
    try {
      const publicReports = await listSanitizedReportsForPublicAnalytics();

      const baselineTotal = HISTORICAL_MONTHLY_BASELINE.reduce(
        (acc, m) => acc + m.baselineCount,
        0
      );
      const baselineAnalyzed = HISTORICAL_MONTHLY_BASELINE.reduce(
        (acc, m) => acc + m.analyzedBaseline,
        0
      );

      const totalReports = baselineTotal + publicReports.length;
      const pendingCount = publicReports.filter((r) => r.status === ReportStatus.PENDING).length;
      const duplicateCount = publicReports.filter(
        (r) => r.status === ReportStatus.DUPLICATE || r.duplicateFlag.isDuplicate
      ).length;
      const aiCategorizedCount =
        baselineAnalyzed + publicReports.filter((r) => r.status !== ReportStatus.REJECTED).length;
      const processedCount =
        baselineTotal + publicReports.filter((r) => r.status !== ReportStatus.PENDING).length;
      const processedRate = Math.round((processedCount / Math.max(totalReports, 1)) * 100);

      const monthNames = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
      const liveMonthCounts: Record<string, number> = {
        Jun: 0,
        Jul: 0,
        Aug: 0,
        Sep: 0,
        Oct: 0,
        Nov: 0,
      };
      publicReports.forEach((r) => {
        const monthIdx = new Date(r.observedDate).getMonth();
        const map: Record<number, string> = {
          5: 'Jun',
          6: 'Jul',
          7: 'Aug',
          8: 'Sep',
          9: 'Oct',
          10: 'Nov',
        };
        const label = map[monthIdx] ?? 'Nov';
        liveMonthCounts[label] = (liveMonthCounts[label] ?? 0) + 1;
      });

      const monthlyTrendData = monthNames.map((m) => {
        const base = HISTORICAL_MONTHLY_BASELINE.find((item) => item.month === m)!;
        const liveExtra = liveMonthCounts[m] ?? 0;
        return {
          month: m,
          reports: base.baselineCount + liveExtra,
          analyzed: base.analyzedBaseline + liveExtra,
        };
      });

      const baselineWeights: Record<DistrictId, number> = {
        'eastgate-transit': 286,
        'central-market': 248,
        'riverbend-parklands': 215,
        'north-harbor': 176,
        'oakridge-commons': 158,
        'westview-industrial': 152,
      };

      const districtAggregates = DEMO_DISTRICTS.map((district) => {
        const districtReports = publicReports.filter(
          (r) => r.districtId === district.id && r.status !== ReportStatus.REJECTED
        );
        const count = baselineWeights[district.id] + districtReports.length;
        const intensity: 'High' | 'Medium' | 'Low' =
          count >= 215 ? 'High' : count >= 170 ? 'Medium' : 'Low';
        const catCounts: Record<string, number> = {};
        districtReports.forEach((r) => {
          catCounts[r.category] = (catCounts[r.category] || 0) + 1;
        });
        const topCategory =
          Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Need for Outreach';

        return {
          ...district,
          count,
          intensity,
          topCategory,
        };
      });

      res.json({
        overviewStats: {
          totalReports,
          analyzedCount: aiCategorizedCount,
          processedRate,
          pendingCount,
          duplicateCount,
          aiCategorizedCount,
        },
        monthlyTrendData,
        districtAggregates,
        reports: publicReports,
      });
    } catch (err) {
      console.error('[SafeTrace] /api/analytics error:', err);
      res.status(500).json({ error: 'Unable to load analytics.' });
    }
  });

  // Anonymous Citizen Report submission (no login required, no identity stored)
  app.post('/api/reports', async (req, res) => {
    try {
      const category = req.body?.category as ReportCategory;
      const districtId = req.body?.districtId as DistrictId;
      const observedDate =
        typeof req.body?.observedDate === 'string' ? req.body.observedDate.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';

      if (!VALID_CATEGORIES.has(category)) {
        res.status(400).json({ error: 'Invalid report category.' });
        return;
      }
      if (!VALID_DISTRICTS.has(districtId)) {
        res.status(400).json({ error: 'Invalid neighborhood district.' });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(observedDate)) {
        res.status(400).json({ error: 'Invalid observed date format.' });
        return;
      }
      if (description.length < 20 || description.length > 2000) {
        res.status(400).json({ error: 'Description must be between 20 and 2000 characters.' });
        return;
      }

      let evidencePhotos: Buffer[];
      try {
        evidencePhotos = parseEvidencePayload(req.body?.evidence);
      } catch (err) {
        if (err instanceof EvidenceValidationError) {
          res.status(400).json({ error: err.message });
          return;
        }
        throw err;
      }

      const district = DEMO_DISTRICTS.find((d) => d.id === districtId)!;
      const screening = screenAndRedactText(description);
      const aiSuggestion = suggestReportCategory(screening.redactedText, category);

      const existingReports = await listReportsForAdmin();
      const duplicateFlag = detectPotentialDuplicate(
        districtId,
        category,
        observedDate,
        screening.redactedText,
        existingReports
      );

      const seq = await getNextReportSequenceNumber();
      const id = `ST-2026-0${seq}`;
      const summaryText =
        screening.redactedText.length > 88
          ? `${screening.redactedText.slice(0, 85).trim()}...`
          : screening.redactedText;

      // Notice: zero userId or email is stored — citizen report remains strictly anonymous.
      const newReport: CommunityReport = {
        id,
        category,
        aiSuggestedCategory: aiSuggestion.suggestedCategory,
        aiConfidenceLabel: aiSuggestion.confidenceLabel,
        aiRationale: aiSuggestion.rationale,
        districtId: district.id,
        districtName: district.name,
        observedDate,
        submittedAt: new Date().toISOString(),
        summary: summaryText,
        redactedDescription: screening.redactedText,
        status: ReportStatus.PENDING,
        verified: false,
        privacyFlagged: screening.hasFlags,
        privacyFlagTypes: screening.detectedTypes,
        duplicateFlag,
      };

      await insertAnonymousReport(newReport);
      const evidence = await insertReportEvidence(id, evidencePhotos);

      res.status(201).json({
        report: { ...newReport, evidence },
        anonymousSubmission: true,
        encryptedAtRest: true,
      });
    } catch {
      res.status(500).json({ error: 'Failed to submit anonymous report.' });
    }
  });

  // Encrypted Support Inquiry (no login required)
  app.post('/api/support-inquiries', async (req, res) => {
    try {
      const supportTopic =
        typeof req.body?.supportTopic === 'string' ? req.body.supportTopic.trim() : '';
      const districtName =
        typeof req.body?.districtName === 'string' ? req.body.districtName.trim() : '';
      const preferredChannel =
        typeof req.body?.preferredChannel === 'string' ? req.body.preferredChannel.trim() : '';
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

      if (!supportTopic || !districtName || !preferredChannel || notes.length < 15) {
        res.status(400).json({ error: 'Please complete all support request fields.' });
        return;
      }

      const screened = screenAndRedactText(notes).redactedText;
      const id = `SUP-2026-${crypto.randomInt(100, 999)}`;
      const submittedAt = new Date().toISOString();

      await insertEncryptedSupportInquiry({
        id,
        supportTopic,
        districtName,
        preferredChannel,
        notes: screened,
        submittedAt,
      });

      res.status(201).json({
        inquiry: {
          id,
          supportTopic,
          districtName,
          preferredChannel,
          submittedAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Failed to log support inquiry.' });
    }
  });

  // Admin-only routes (decrypted moderation queue + decisions)
  app.get('/api/admin/reports', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const [reports, reviewHistory] = await Promise.all([
        listReportsForAdmin(),
        listReviewHistory(),
      ]);
      res.json({ reports, reviewHistory });
    } catch {
      res.status(500).json({ error: 'Failed to load moderation queue.' });
    }
  });

  // Decrypted evidence photo, moderators only. Never cached by shared caches.
  app.get('/api/admin/evidence/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const evidenceId = req.params.id;
      if (!/^EV-[0-9a-f-]{36}$/i.test(evidenceId)) {
        res.status(404).json({ error: 'Evidence not found.' });
        return;
      }
      const file = await getEvidenceFile(evidenceId);
      if (!file) {
        res.status(404).json({ error: 'Evidence not found.' });
        return;
      }
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'");
      res.send(file.data);
    } catch {
      res.status(500).json({ error: 'Failed to load evidence.' });
    }
  });

  app.patch(
    '/api/admin/reports/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const reportId = req.params.id;
        const status = req.body?.status as ReportStatus | undefined;
        const category = req.body?.category as ReportCategory | undefined;
        const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

        if (status && !VALID_STATUSES.has(status)) {
          res.status(400).json({ error: 'Invalid status value.' });
          return;
        }
        if (category && !VALID_CATEGORIES.has(category)) {
          res.status(400).json({ error: 'Invalid category value.' });
          return;
        }
        if (!status && !category) {
          res.status(400).json({ error: 'Provide status or category to update.' });
          return;
        }

        const actionMap: Record<ReportStatus, ReviewHistoryEntry['action']> = {
          [ReportStatus.APPROVED]: 'Approved',
          [ReportStatus.REJECTED]: 'Rejected',
          [ReportStatus.DUPLICATE]: 'Marked Duplicate',
          [ReportStatus.PENDING]: 'Category Updated',
        };

        const action: ReviewHistoryEntry['action'] = status
          ? actionMap[status]
          : 'Category Updated';

        const historyEntry: ReviewHistoryEntry = {
          id: `REV-${crypto.randomInt(200, 9999)}`,
          reportId,
          action,
          reviewer: req.user!.email,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          note:
            note ||
            (category && !status
              ? `Applied category: ${category}.`
              : `Report updated to ${status}.`),
        };

        const updated = await updateReportDecision({
          reportId,
          status,
          category,
          reviewerNote: note || undefined,
          historyEntry,
        });

        if (!updated) {
          res.status(404).json({ error: 'Report not found.' });
          return;
        }

        const [reports, reviewHistory] = await Promise.all([
          listReportsForAdmin(),
          listReviewHistory(),
        ]);
        res.json({ reports, reviewHistory });
      } catch {
        res.status(500).json({ error: 'Failed to update report.' });
      }
    }
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Optional demo moderator so hackathon judges can sign in immediately.
  // Set DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD in the environment to enable it.
  const demoEmail = process.env.DEMO_ADMIN_EMAIL?.trim().toLowerCase();
  const demoPassword = process.env.DEMO_ADMIN_PASSWORD ?? '';
  if (demoEmail && demoPassword.length >= 8) {
    try {
      if (!(await findUserByEmail(demoEmail))) {
        await createUserAccount({
          email: demoEmail,
          passwordHash: hashPassword(demoPassword),
          role: 'admin',
        });
        console.log(`[SafeTrace] Demo moderator account ready: ${demoEmail}`);
      }
    } catch (err) {
      console.error('[SafeTrace] Could not create demo moderator account:', err);
    }
  }

  return app;
}
