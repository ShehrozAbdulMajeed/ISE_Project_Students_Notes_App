
export async function sendVerificationEmail(
  email: string,
  verificationToken: string
): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("EMAIL_PROVIDER_NOT_CONFIGURED");
  }

  const backendUrl =
    process.env.BACKEND_PUBLIC_URL || "http://localhost:5000";

  const verificationUrl =
    `${backendUrl}/api/auth/verify-email?token=` +
    encodeURIComponent(verificationToken);

  console.log("\n========== EMAIL VERIFICATION ==========");
  console.log(`Recipient: ${email}`);
  console.log(`Verification link: ${verificationUrl}`);
  console.log("========================================\n");
}
