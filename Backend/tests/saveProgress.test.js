const request = require('supertest');
const app = require('../server');

describe('PATCH /api/tests/:id/progress', () => {
  it('should return 401 without auth', async () => {
    await request(app)
      .patch('/api/tests/000000000000000000000000/progress')
      .send({ answers: [] })
      .expect(401);
  });
});


