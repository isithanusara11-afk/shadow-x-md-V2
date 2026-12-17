/**
 * Shadow X MD - bot-hosting.net entry point
 * Maps the panel's SERVER_PORT to PORT and boots the Next.js standalone server.
 */
const port = process.env.SERVER_PORT || process.env.PORT || 3000;
process.env.PORT = String(port);
process.env.HOSTNAME = process.env.HOSTNAME || '0.0.0.0';

console.log(`[Shadow X MD] Starting on port ${process.env.PORT}...`);

try {
  require('./.next/standalone/server.js');
} catch (e) {
  console.error('[Shadow X MD] Failed to start:', e);
  process.exit(1);
}
