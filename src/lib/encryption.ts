import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-character-secret-key-here!';
const ALGORITHM = 'aes-256-gcm';

if (ENCRYPTION_KEY.length !== 32) {
  throw new Error('ENCRYPTION_KEY must be exactly 32 characters long');
}

export interface EncryptedData {
  encrypted: string;
  iv: string;
  tag: string;
}

/**
 * Encrypts a connection string using AES-256-GCM
 */
export function encryptConnectionString(connectionString: string): EncryptedData {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY);
  cipher.setAAD(Buffer.from('connection-string'));
  
  let encrypted = cipher.update(connectionString, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const tag = cipher.getAuthTag();
  
  return {
    encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex')
  };
}

/**
 * Decrypts a connection string using AES-256-GCM
 */
export function decryptConnectionString(encryptedData: EncryptedData): string {
  const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY);
  decipher.setAAD(Buffer.from('connection-string'));
  decipher.setAuthTag(Buffer.from(encryptedData.tag, 'hex'));
  
  let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Safely stores encrypted data as a JSON string
 */
export function serializeEncryptedData(encryptedData: EncryptedData): string {
  return JSON.stringify(encryptedData);
}

/**
 * Parses encrypted data from a JSON string
 */
export function deserializeEncryptedData(serialized: string): EncryptedData {
  return JSON.parse(serialized);
}

/**
 * Parses a PostgreSQL connection string into components
 */
export function parseConnectionString(connectionString: string) {
  try {
    const url = new URL(connectionString);
    
    return {
      host: url.hostname,
      port: parseInt(url.port) || 5432,
      dbname: url.pathname.slice(1), // remove leading slash
      username: url.username,
      password: url.password,
    };
  } catch (error) {
    throw new Error('Invalid connection string format');
  }
}

/**
 * Redacts sensitive information from error messages
 */
export function redactError(error: any): string {
  const message = error?.message || 'Unknown error';
  
  // Remove any potential passwords or sensitive data
  return message
    .replace(/password[=:]\s*[^\s&]+/gi, 'password=***')
    .replace(/pass[=:]\s*[^\s&]+/gi, 'pass=***')
    .replace(/pwd[=:]\s*[^\s&]+/gi, 'pwd=***')
    .replace(/secret[=:]\s*[^\s&]+/gi, 'secret=***')
    .replace(/token[=:]\s*[^\s&]+/gi, 'token=***');
}