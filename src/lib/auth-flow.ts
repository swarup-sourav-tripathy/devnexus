const EMAIL_STORAGE_KEY =
  "devnexus:pending-verification-email";

export function rememberVerificationEmail(
  email: string,
) {
  try {
    sessionStorage.setItem(
      EMAIL_STORAGE_KEY,
      email,
    );
  } catch {
    // The verification form allows manual email entry.
  }
}

export function getVerificationEmail(): string {
  try {
    return (
      sessionStorage.getItem(EMAIL_STORAGE_KEY) ?? ""
    );
  } catch {
    return "";
  }
}

export function clearVerificationEmail() {
  try {
    sessionStorage.removeItem(EMAIL_STORAGE_KEY);
  } catch {
    // Storage may be unavailable.
  }
}

export function enterApplication() {
  clearVerificationEmail();

  window.location.replace("/home");
}
