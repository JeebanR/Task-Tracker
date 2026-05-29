const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );

  const refreshToken = jwt.sign(
    { userId, tokenId: uuidv4() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
};

const register = async ({ name, email, password, organizationName, organizationId }) => {
  const hashedPassword = await bcrypt.hash(password, 12);

  let orgId = organizationId;

  if (organizationName) {
    // Create new org, first user becomes ADMIN
    const org = await prisma.organization.create({ data: { name: organizationName } });
    orgId = org.id;

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role: 'ADMIN', organizationId: orgId },
      select: { id: true, name: true, email: true, role: true, organizationId: true },
    });

    const { accessToken, refreshToken } = generateTokens(user.id);
    await storeRefreshToken(user.id, refreshToken);
    return { user, accessToken, refreshToken };
  }

  // Join existing org as MEMBER
  const org = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!org) throw new AppError('Organization not found', 404, 'NOT_FOUND');

  const user = await prisma.user.create({
    data: { name, email, password: hashedPassword, role: 'MEMBER', organizationId: orgId },
    select: { id: true, name: true, email: true, role: true, organizationId: true },
  });

  const { accessToken, refreshToken } = generateTokens(user.id);
  await storeRefreshToken(user.id, refreshToken);
  return { user, accessToken, refreshToken };
};

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

  const { accessToken, refreshToken } = generateTokens(user.id);
  await storeRefreshToken(user.id, refreshToken);

  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId },
    accessToken,
    refreshToken,
  };
};

const refreshAccessToken = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_TOKEN');
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token } });
  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError('Refresh token expired or revoked', 401, 'TOKEN_EXPIRED');
  }

  // Rotate: delete old, issue new
  await prisma.refreshToken.delete({ where: { token } });

  const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.userId);
  await storeRefreshToken(decoded.userId, newRefreshToken);

  return { accessToken, refreshToken: newRefreshToken };
};

const logout = async (token) => {
  if (token) {
    await prisma.refreshToken.deleteMany({ where: { token } }).catch(() => {});
  }
};

const storeRefreshToken = async (userId, token) => {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
};

module.exports = { register, login, refreshAccessToken, logout };
