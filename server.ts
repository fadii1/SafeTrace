import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DEMO_DISTRICTS,
  HISTORICAL_MONTHLY_BASELINE,
} from './src/data/demoData.ts';
import {
  type AuthTokenPayload,
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './src/server/crypto.ts';
import {
  createUserAccount,
  findUserByEmail,
  getAuthSystemStatus,
  getNextReportSequenceNumber,
  insertAnonymousReport,
  insertEncryptedSupportInquiry,
  listReportsForAdmin,
  listReviewHistory,
  listSanitizedReportsForPublicAnalytics,
  updateReportDecision,
} from './src/server/store.ts';
import {
  type CommunityReport,
  type DistrictId,
  ReportCategory,
  ReportStatus,
  type ReviewHistoryEntry,
} from './src/types/safetrace.ts';
import {
  detectPotentialDuplicate,
  screenAndRedactText,
  suggestReportCategory,
} from './src/utils/privacyScreening.ts';

interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers (allow framing inside AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Auth status endpoint (never leaks secrets)
  app.get('/api/auth/status', async (_req, res) => {
    try {
      const status = await getAuthSystemStatus();
      res.json(status);
    } catch (err) {
      console.error('[SafeTrace] /api/auth/status error:', err);
      res.status(500).json({ error: 'Unable to check authentication status.' });
    }
  });

  // Admin Signup
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const role = 'admin' as const;

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters.' });
        return;
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = hashPassword(password);
      const user = await createUserAccount({ email, passwordHash, role });
      const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });

      res.status(201).json({
        token,
        user: { id: user.id, email: user.email, role: user.role },
      });
    } catch {
      res.status(500).json({ error: 'Could not create account.' });
    }
  });

  // Login (Citizen or Admin)
  app.post('/api/auth/login', async (req, res) => {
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
      res.json({
        token,
        user: { id: user.id, email: user.email, role: user.role },
      });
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

      res.status(201).json({
        report: newReport,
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

  // Vite dev middleware or production static serving
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SafeTrace server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
