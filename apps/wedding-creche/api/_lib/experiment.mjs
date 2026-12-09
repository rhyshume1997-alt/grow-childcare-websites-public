// Design Experiment Rev 1 (docs/EXPERIMENT-REV1.md). This branch never sends, stores or books anything, whatever the environment
// variables say: every function's Vercel entry runs with an empty environment (no Resend, Turnstile, store or admin settings) and
// a fetch that refuses every request. So /api/enquiry answers "not live", /api/availability 503 and /api/admin "not set up".
export const EXPERIMENT = true;
export const EXPERIMENT_ENV = Object.freeze({});
export const noNetwork = async () => { throw new Error('Design Experiment Rev 1: no network from the functions'); };
export const experimentOptions = () => ({ env: EXPERIMENT_ENV, fetchImpl: noNetwork });
