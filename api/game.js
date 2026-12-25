import { createEndpoint } from '../lib/endpoint.js';
import story from '../story/game.js';
import phone from '../story/phone.js';

export const POST = createEndpoint({ ...story, phone });
