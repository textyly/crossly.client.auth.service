import { Telemetry } from './telemetry.js';
import { instrumentedImports } from './consts.js';
import { register, supportsSyncHooks } from 'import-in-the-middle/register-hooks.mjs';

if (supportsSyncHooks()) {
    const hooked = { include: instrumentedImports };
    register(hooked);
}

export const telemetry = new Telemetry();
telemetry.start();
