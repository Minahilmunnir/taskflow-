import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

export interface TokenPayload {
  userId: string;
  email: string;
  username: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
}

const ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET || 'access-secret-change-in-prod';
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret-change-in-prod';
const ACCESS_TOKEN_EXPIRES = process.env.JWT_ACCESS_EXPIRES || '15m';
const REFRESH_TOKEN_EXPIRES = process.env.JWT_REFRESH_EXPIRES || '7d';

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES,
    issuer: 'taskflow-api',
    audience: 'taskflow-client',
  } as jwt.SignOptions);
}

export function signRefreshToken(userId: string): { token: string; tokenId: string; expiresAt: Date } {
  const tokenId = uuidv4();
  const token = jwt.sign(
    { userId, tokenId } as RefreshTokenPayload,
    REFRESH_TOKEN_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRES,
      issuer: 'taskflow-api',
    } as jwt.SignOptions
  );

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  return { token, tokenId, expiresAt };
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, ACCESS_TOKEN_SECRET, {
    issuer: 'taskflow-api',
    audience: 'taskflow-client',
  }) as TokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, REFRESH_TOKEN_SECRET, {
    issuer: 'taskflow-api',
  }) as RefreshTokenPayload;
}
