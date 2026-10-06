import { Resend } from "resend";
import AppError from "./AppError.js";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const CORS_ORIGINS = process.env.CORS_ORIGINS || "http://localhost:5173";
// Use the first origin from the comma-separated list as the frontend URL
const FRONTEND_URL = CORS_ORIGINS.split(",")[0].trim();

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

export async function sendPasswordResetEmail(email, resetToken) {
  const resetLink = `${FRONTEND_URL}/reset-password/${resetToken}`;
  
  // Test mode - no Resend connected
  if (!resend) {
    console.log("\n========================================");
    console.log("PASSWORD RESET EMAIL (TEST MODE)");
    console.log("========================================");
    console.log("To:", email);
    console.log("Reset Link:", resetLink);
    console.log("Token expires in: 15 minutes");
    console.log("========================================\n");
    return { success: true, mode: "test" };
  }

  // Production mode - send via Resend
  try {
    const { data, error } = await resend.emails.send({
      from: 'onboarding@resend.dev', // Change this to your verified domain
      to: [email],
      subject: "Reset Your Password",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { 
              display: inline-block; 
              padding: 12px 24px; 
              background-color: #007bff; 
              color: #ffffff; 
              text-decoration: none; 
              border-radius: 4px; 
              margin: 20px 0;
            }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Reset Your Password</h2>
            <p>You requested to reset your password. Click the button below to create a new password:</p>
            <a href="${resetLink}" class="button">Reset Password</a>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #007bff;">${resetLink}</p>
            <p>This link will expire in 15 minutes.</p>
            <p>If you didn't request a password reset, please ignore this email.</p>
            <div class="footer">
              <p>Hopeless Opus Team</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error("Resend error:", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Email sending failed:", error);
    return { success: false, error: error.message };
  }
}


// Admin resets require a real provider and a verified sender. Never log credentials.
export function assertTeamEmailConfigured() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    throw new AppError(503, "Password reset email is not configured. Set RESEND_API_KEY and EMAIL_FROM before resetting a team password.", "EMAIL_NOT_CONFIGURED");
  }
}

export async function sendTeamPasswordEmail(email, teamId, password) {
  assertTeamEmailConfigured();
  const client = new Resend(process.env.RESEND_API_KEY);
  const frontend = (process.env.CORS_ORIGINS || "http://localhost:5173").split(",")[0].trim();
  const { data, error } = await client.emails.send({
    from: process.env.EMAIL_FROM,
    to: [email],
    subject: "Hopeless Opus: your new shared team password",
    text: `An administrator reset the shared password for team ${teamId}.\n\nTemporary password: ${password}\n\nBoth team members use this same password with their own email address. Existing sessions have ended. Sign in at ${frontend}/login and choose a new shared password when prompted. Tell your teammate when you change it.\n\nHopeless Opus Team`,
  });
  if (error || !data?.id) throw new AppError(502, "The email provider did not accept the password email", "EMAIL_SEND_FAILED");
  return { email, status: "accepted" };
}
