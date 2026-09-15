import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendResetPasswordEmail = async (toEmail, resetUrl) => {
  const { data, error } = await resend.emails.send({
    from: process.env.FROM_EMAIL || "onboarding@resend.dev",
    to: [toEmail],
    subject: "Password Reset Request | Hopeless Opus",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2>Password Reset Request</h2>
        <p>You requested to reset your password. Click the button below to choose a new password:</p>
        <a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; display: inline-block; border-radius: 5px; margin: 15px 0;">Reset Password</a>
        <p>Or copy and paste this link into your browser:</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p><strong>Note:</strong> This link will expire in 15 minutes.</p>
        <p>If you did not request this change, please ignore this email.</p>
      </div>
    `
  });

  if (error) {
    console.error("Resend Sending Error:", error);
    throw new Error(error.message);
  }

  return data;
};