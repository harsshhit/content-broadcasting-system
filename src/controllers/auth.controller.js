const AuthService = require('../services/auth.service');
const { successResponse, errorResponse } = require('../utils/response');

class AuthController {
  static async register(req, res) {
    try {
      const { name, email, password, role } = req.body;
      const result = await AuthService.register({ name, email, password, role });
      return successResponse(res, result, 'Registration successful', 201);
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login({ email, password });
      return successResponse(res, result, 'Login successful');
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }

  static async getProfile(req, res) {
    try {
      const profile = await AuthService.getProfile(req.user.id);
      return successResponse(res, profile, 'Profile fetched');
    } catch (err) {
      return errorResponse(res, err.message, err.statusCode || 500);
    }
  }
}

module.exports = AuthController;
