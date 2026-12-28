/**
 * Authentication Tests
 * Tests for user authentication, registration, and password management
 */

const request = require('supertest');
const app = require('../app');
const { executeQuery } = require('../config/db');

describe('Authentication API', () => {
  beforeEach(async () => {
    // Clean up test data
    await executeQuery('DELETE FROM users WHERE is_admin = FALSE');
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        phone: '+12025550123',
        dateOfBirth: '1990-01-01',
        riskAppetite: 'moderate'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('registered successfully');
      expect(response.body.data.email).toBe(userData.email);
      expect(response.body.data.firstName).toBe(userData.firstName);
      expect(response.body.data.lastName).toBe(userData.lastName);
    });

    it('should fail to register with invalid email', async () => {
      const userData = {
        email: 'invalid-email',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Validation failed');
    });

    it('should fail to register with weak password', async () => {
      const userData = {
        email: 'test2@example.com',
        password: 'weak',
        firstName: 'Test',
        lastName: 'User'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should fail to register with duplicate email', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User'
      };

      // First registration
      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      // Second registration with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a test user for login tests
      const userData = {
        email: 'logintest@example.com',
        password: 'TestPassword123!',
        firstName: 'Login',
        lastName: 'Test'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData);
      await executeQuery('UPDATE users SET is_verified = TRUE WHERE email = ?', [userData.email]);
    });

    it('should login successfully with valid credentials', async () => {
      const credentials = {
        email: 'logintest@example.com',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe(credentials.email);
    });

    it('should fail to login with invalid email', async () => {
      const credentials = {
        email: 'nonexistent@example.com',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should fail to login with invalid password', async () => {
      const credentials = {
        email: 'logintest@example.com',
        password: 'WrongPassword123!'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid email or password');
    });
  });

  describe('Email verification and password reset', () => {
    const user = {
      email: 'flow@example.com',
      password: 'TestPassword123!',
      firstName: 'Flow',
      lastName: 'Test',
      phone: '',
      dateOfBirth: ''
    };

    it('should block login until verified, then reset the password by token', async () => {
      await request(app).post('/api/auth/register').send(user).expect(201);
      await request(app).post('/api/auth/login').send(user).expect(401);

      const [{ verification_token: verifyToken }] = await executeQuery(
        'SELECT verification_token FROM users WHERE email = ?', [user.email]
      );
      await request(app).get(`/api/auth/verify-email/${verifyToken}`).expect(200);
      await request(app).post('/api/auth/login').send(user).expect(200);

      await request(app).post('/api/auth/request-password-reset').send({ email: user.email }).expect(200);
      const [{ reset_token: resetToken }] = await executeQuery(
        'SELECT reset_token FROM users WHERE email = ?', [user.email]
      );
      await request(app).post(`/api/auth/reset-password/${resetToken}`).send({ newPassword: 'weak' }).expect(400);
      await request(app).post(`/api/auth/reset-password/${resetToken}`).send({ newPassword: 'NewPassword123!' }).expect(200);
      await request(app).post('/api/auth/login').send({ ...user, password: 'NewPassword123!' }).expect(200);
    });

    it('should not store credentials in the transaction logs', async () => {
      await request(app).post('/api/auth/login')
        .send({ email: 'admin@example.com', password: 'AdminPassword123!' }).expect(200);
      await testUtils.wait(200); // the log row is written after the response

      const [log] = await executeQuery(
        "SELECT request_body, response_body FROM transaction_logs WHERE endpoint = '/api/auth/login' ORDER BY id DESC LIMIT 1"
      );
      expect(log.request_body).toContain('[REDACTED]');
      expect(log.request_body).not.toContain('AdminPassword123!');
      expect(JSON.parse(log.response_body).data.token).toBe('[REDACTED]');
    });
  });

  describe('POST /api/auth/analyze-password-strength', () => {
    it('should analyze password strength successfully', async () => {
      const passwordData = {
        password: 'StrongPassword123!'
      };

      const response = await request(app)
        .post('/api/auth/analyze-password-strength')
        .send(passwordData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.score).toBeDefined();
      expect(response.body.data.level).toBeDefined();
      expect(response.body.data.suggestions).toBeDefined();
    });

    it('should fail without password', async () => {
      const response = await request(app)
        .post('/api/auth/analyze-password-strength')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Password is required');
    });
  });

  describe('GET /api/auth/profile', () => {
    let authToken;

    beforeEach(async () => {
      // Create and login a test user
      const userData = {
        email: 'profiletest@example.com',
        password: 'TestPassword123!',
        firstName: 'Profile',
        lastName: 'Test'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData);
      await executeQuery('UPDATE users SET is_verified = TRUE WHERE email = ?', [userData.email]);

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      authToken = loginResponse.body.data.token;
    });

    it('should get user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('profiletest@example.com');
      expect(response.body.data.firstName).toBe('Profile');
      expect(response.body.data.lastName).toBe('Test');
    });

    it('should fail without token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Access token required');
    });

    it('should fail with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid token');
    });
  });

  describe('PUT /api/auth/profile', () => {
    let authToken;

    beforeEach(async () => {
      // Create and login a test user
      const userData = {
        email: 'updateprofiletest@example.com',
        password: 'TestPassword123!',
        firstName: 'Update',
        lastName: 'Test'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData);
      await executeQuery('UPDATE users SET is_verified = TRUE WHERE email = ?', [userData.email]);

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      authToken = loginResponse.body.data.token;
    });

    it('should update user profile successfully', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        phone: '+12025550123',
        riskAppetite: 'aggressive'
      };

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.firstName).toBe(updateData.firstName);
      expect(response.body.data.lastName).toBe(updateData.lastName);
      expect(response.body.data.phone).toBe(updateData.phone);
      expect(response.body.data.riskAppetite).toBe(updateData.riskAppetite);
    });

    it('should fail with invalid risk appetite', async () => {
      const updateData = {
        riskAppetite: 'invalid'
      };

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/auth/change-password', () => {
    let authToken;

    beforeEach(async () => {
      // Create and login a test user
      const userData = {
        email: 'changepasswordtest@example.com',
        password: 'TestPassword123!',
        firstName: 'Change',
        lastName: 'Password'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData);
      await executeQuery('UPDATE users SET is_verified = TRUE WHERE email = ?', [userData.email]);

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      authToken = loginResponse.body.data.token;
    });

    it('should change password successfully', async () => {
      const passwordData = {
        currentPassword: 'TestPassword123!',
        newPassword: 'NewPassword123!'
      };

      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Password changed successfully');
    });

    it('should fail with incorrect current password', async () => {
      const passwordData = {
        currentPassword: 'WrongPassword123!',
        newPassword: 'NewPassword123!'
      };

      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Current password is incorrect');
    });

    it('should fail with weak new password', async () => {
      const passwordData = {
        currentPassword: 'TestPassword123!',
        newPassword: 'weak'
      };

      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/request-password-reset', () => {
    beforeEach(async () => {
      // Create a test user
      const userData = {
        email: 'resetpasswordtest@example.com',
        password: 'TestPassword123!',
        firstName: 'Reset',
        lastName: 'Password'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData);
      await executeQuery('UPDATE users SET is_verified = TRUE WHERE email = ?', [userData.email]);
    });

    it('should request password reset successfully', async () => {
      const response = await request(app)
        .post('/api/auth/request-password-reset')
        .send({ email: 'resetpasswordtest@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('reset link has been sent');
    });

    it('should return success even for non-existent email (security)', async () => {
      const response = await request(app)
        .post('/api/auth/request-password-reset')
        .send({ email: 'nonexistent@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('reset link has been sent');
    });
  });
});
