// The fault assistant and /ac-troubleshooting are a trial: they show only when this is switched on. Off by default, so merging the code changes nothing.
export const ASSISTANT_TRIAL = process.env.NEXT_PUBLIC_ASSISTANT_TRIAL === "1";
