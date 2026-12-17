// Test processes must never inherit a production database or deployment lease.
delete process.env.DATABASE_URL;
delete process.env.RENDER_SERVICE_ID;
// Admin authorization tests configure their own credentials explicitly.
delete process.env.ADMIN_TOKEN;
process.env.NODE_ENV = 'test';
delete process.env.APP_DISTRIBUTION;
