// The fault assistant (the floating button and /ac-troubleshooting). On the live site; NEXT_PUBLIC_ASSISTANT="0" at build time takes it off.
export const ASSISTANT_ON = process.env.NEXT_PUBLIC_ASSISTANT !== "0";
