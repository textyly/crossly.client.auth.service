import { ExpressLayerType } from '@opentelemetry/instrumentation-express';

export const instrumentedImports = ['express'];
export const secretQueryParameters = ['code', 'state'];
export const untracedLayers = [ExpressLayerType.MIDDLEWARE, ExpressLayerType.ROUTER];
