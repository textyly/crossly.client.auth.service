import { secretIdBytes } from './consts.js';
import { createHash, randomBytes } from 'node:crypto';

export function createSecretId(): string {
    return randomBytes(secretIdBytes).toString('base64url');
}

export function hashSecretId(secretId: string): Buffer {
    return createHash('sha256').update(secretId).digest();
}
