const UserModel = require('../models/user.model');
const { generateToken } = require('../utils/jwt');

class AuthService {
  static async register({ name, email, password, role }) {
    // Check if email already exists
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      const err = new Error('An account with this email already exists.');
      err.statusCode = 409;
      throw err;
    }

    const user = await UserModel.create({ name, email, password, role });
    const token = generateToken({ id: user.id, email: user.email, role: user.role });

    return { user, token };
  }

  static async login({ email, password }) {
    const user = await UserModel.findByEmail(email);
    if (!user) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    const isValid = await UserModel.verifyPassword(password, user.password_hash);
    if (!isValid) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    const { password_hash, ...safeUser } = user;
    const token = generateToken({ id: safeUser.id, email: safeUser.email, role: safeUser.role });

    return { user: safeUser, token };
  }

  static async getProfile(userId) {
    return UserModel.findById(userId);
  }
}

module.exports = AuthService;
