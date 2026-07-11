jest.mock('../../repositories/user.repository');
jest.mock('../../repositories/refreshToken.repository');

const bcrypt = require('bcrypt');
const userRepository = require('../../repositories/user.repository');
const refreshTokenRepository = require('../../repositories/refreshToken.repository');
const authService = require('../../services/auth.service');
const AppError = require('../../utils/AppError');

describe('authService.login', () => {
  afterEach(() => jest.clearAllMocks());

  it('throws AppError for unknown email', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    await expect(authService.login({ email: 'nope@test.com', password: 'x' })).rejects.toThrow(AppError);
  });

  it('throws AppError for wrong password', async () => {
    const passwordHash = await bcrypt.hash('correct-password1', 4);
    userRepository.findByEmail.mockResolvedValue({
      id: 1,
      email: 'user@test.com',
      role: 'user',
      password_hash: passwordHash,
    });
    await expect(
      authService.login({ email: 'user@test.com', password: 'wrong-password' }),
    ).rejects.toThrow(AppError);
  });

  it('returns tokens for correct credentials', async () => {
    const passwordHash = await bcrypt.hash('correct-password1', 4);
    userRepository.findByEmail.mockResolvedValue({
      id: 1,
      email: 'user@test.com',
      role: 'user',
      password_hash: passwordHash,
    });
    refreshTokenRepository.create.mockResolvedValue(1);

    const result = await authService.login({ email: 'user@test.com', password: 'correct-password1' });

    expect(result.user.password_hash).toBeUndefined();
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.refreshToken).toEqual(expect.any(String));
    expect(refreshTokenRepository.create).toHaveBeenCalledTimes(1);
  });
});
