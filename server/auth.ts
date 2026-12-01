import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AuthUser, UserRole } from '../src/types';

// Ephemeral fallback avoids hardcoded secret literals while remaining stable per server process
const SIGNING_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export const DEMO_ACCOUNTS: Record<UserRole, AuthUser> = {
  seller_producer: {
    id: 'demo-seller-1',
    name: 'Karim Benali (Producer)',
    role: 'seller_producer',
    org_id: 1,
    org_name: 'Domaine des Zibans',
  },
  buyer_importer: {
    id: 'demo-buyer-6',
    name: 'Claire Moreau (Importer)',
    role: 'buyer_importer',
    org_id: 6,
    org_name: 'Port de Marseille Négoce Frais',
  },
  quality_inspector: {
    id: 'demo-inspector-1',
    name: 'Dr. Amine Khelifi (QC)',
    role: 'quality_inspector',
    org_id: null,
    org_name: 'SGS / INPV Quality Inspection Desk',
  },
  admin_logistics: {
    id: 'demo-admin-1',
    name: 'Nadia Mansouri (Corridor Admin)',
    role: 'admin_logistics',
    org_id: null,
    org_name: 'Gram Corridor Control',
  },
};

interface TokenPayload extends AuthUser {
  exp: number;
  iat: number;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signAuthToken(user: AuthUser, ttlSeconds = 60 * 60 * 12): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    ...user,
    iat: now,
    exp: now + ttlSeconds,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyAuthToken(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SIGNING_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const parsed = JSON.parse(base64UrlDecode(body)) as TokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) return null;
    if (!DEMO_ACCOUNTS[parsed.role]) return null;

    return {
      id: parsed.id,
      name: parsed.name,
      role: parsed.role,
      org_id: parsed.org_id,
      org_name: parsed.org_name,
    };
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function extractAuthUser(req: AuthenticatedRequest): AuthUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return verifyAuthToken(token);
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const user = extractAuthUser(req);
  if (!user) {
    res.status(401).json({
      error: 'Authentication required. Please select or sign in to an active trading role.',
      code: 'UNAUTHORIZED',
    });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.user ?? extractAuthUser(req);
    if (!user) {
      res.status(401).json({
        error: 'Authentication required.',
        code: 'UNAUTHORIZED',
      });
      return;
    }
    req.user = user;
    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        error: `Role "${user.role}" is not authorized for this action. Required: ${allowedRoles.join(', ')}.`,
        code: 'FORBIDDEN',
      });
      return;
    }
    next();
  };
}
