/**
 * ASSUMPTION: the backend documents no resend delay and returns none, so this one is ours.
 * Change it with NEXT_PUBLIC_OTP_RESEND_SECONDS (fixed at build time). A Retry-After from the
 * backend always wins. Code expiry and attempt limits are unknown, so nothing here shows them.
 */
const seconds = Number(process.env.NEXT_PUBLIC_OTP_RESEND_SECONDS);
export const OTP_RESEND_SECONDS = Number.isFinite(seconds) && seconds > 0 ? seconds : 60;
