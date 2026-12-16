import { crashMessage } from './consts.js';

await Promise.reject(new Error(crashMessage));
