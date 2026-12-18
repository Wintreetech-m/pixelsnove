import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });

export const mongoEnabled = process.env.DATABASE_ENABLED === 'true'
  || (process.env.DATABASE_ENABLED !== 'false' && Boolean(process.env.MONGODB_URI));

export function deploymentConfigurationIssue() {
  if (process.env.NODE_ENV !== 'production') return null;
  const uri = process.env.MONGODB_URI?.trim();
  if (!mongoEnabled || !uri || uri.includes('YOUR_NEW_ATLAS_PASSWORD') || uri.includes('YOUR_CLUSTER')) {
    return 'Set MONGODB_URI to your actual MongoDB Atlas connection string.';
  }
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32 || secret.startsWith('replace-with-')) {
    return 'Set JWT_SECRET to a unique random value of at least 32 characters.';
  }
  if (process.env.ADMIN_PASSWORD?.startsWith('replace-with-')) {
    return 'Replace the example ADMIN_PASSWORD with a unique password.';
  }
  return null;
}
