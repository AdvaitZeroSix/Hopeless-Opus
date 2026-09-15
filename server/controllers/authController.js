import crypto from "crypto";
import bcrypt from "bcrypt";
import User from "../models/user.js";
import { sendResetPasswordEmail } from "../utils/sendEmail.js";

// Request Reset Link
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await User.findOne({ "teamLeader.email": email.toLowerCase() });

    if (!user) {
      return res.status(200).json({
        message: "If an account with that email exists, a password reset link has been sent."
      });
    }

    // Generate random 32-byte raw token
    const rawToken = crypto.randomBytes(32).toString("hex");

    // Hash token to safely store in DB
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

    // Save hashed token and set 15-minute expiration
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);

    await user.save();

    // Construct reset link with unhashed raw token
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

    // Send email via Resend
    await sendResetPasswordEmail(user.teamLeader.email, resetUrl);

    res.status(200).json({
      message: "If an account with that email exists, a password reset link has been sent."
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ message: "An error occurred while processing your request." });
  }
};

// Reset Password using Token
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }

    // Hash the token from URL parameter to find matching user in DB
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find user where token matches AND expiration date is in the future (> now)
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired password reset token." });
    }

    // Hash the new password with bcrypt
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    // Clear reset token and expiry fields
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();

    res.status(200).json({ message: "Password reset successful! You can now log in with your new password." });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ message: "An error occurred while resetting password." });
  }
};