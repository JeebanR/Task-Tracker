const { asyncHandler } = require('../middleware/errorHandler');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json({ status: 201, data: result });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json({ status: 200, data: result });
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshAccessToken(req.body.refreshToken);
  res.json({ status: 200, data: result });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.body.refreshToken);
  res.json({ status: 200, message: 'Logged out successfully' });
});

const me = asyncHandler(async (req, res) => {
  res.json({ status: 200, data: { user: req.user } });
});

module.exports = { register, login, refresh, logout, me };
