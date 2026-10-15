import { publicLeaderboard } from "../services/leaderboardService.js";
import "dotenv/config";
import User from "../models/user.js";
import jwt from "jsonwebtoken";
import { hashPassword, comparePassword } from "../utils/password.js";
import crypto from "crypto";
import { sendPasswordResetEmail } from "../utils/email.js";
import { isBlocked, loginMember } from "../services/accountAccess.js";
import publicUser from "../utils/publicUser.js";
import teamIdAllowlist from "../data/teamID_check.json" with { type: "json" };

const ALLOWED_TEAM_IDS = new Set(
    teamIdAllowlist.teamID_check.map((id) => id.toUpperCase())
);

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is required");
}
const isProduction = process.env.NODE_ENV === "production";
const generateSessionId = () => `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 10)}`;

// ---------------- Register User (Team) ----------------
async function registerUser(req, res) {
    try {
        let { teamId, teamLeader, player2, password } = req.body || {};

        // Support case variations from different forms
        teamId = teamId || req.body?.TeamID;
        teamLeader = teamLeader || req.body?.TeamLeader;

        // 1. Validate required base fields
        if (!teamId || !teamLeader || !password) {
            return res.status(400).json({
                message: "Team ID, Team Leader details, and password are required",
            });
        }

        // 2. Validate and normalize Team Leader details
        const leaderName = teamLeader.name || teamLeader.Name;
        const leaderEmail = teamLeader.email || teamLeader.Email || teamLeader.EmailID;
        const leaderPhone = teamLeader.phone || teamLeader.Phone;
        const leaderRegNo = teamLeader.registrationNumber || teamLeader.RegistrationNumber || teamLeader.registrationNo;
        const leaderInstitute = teamLeader.institute || teamLeader.Institute;
        const leaderDelegateId = teamLeader.delegateId || teamLeader.DelegateId || teamLeader.DelegateID;

        if (!leaderName || !leaderEmail || !leaderPhone || !leaderRegNo || !leaderInstitute || !leaderDelegateId) {
            return res.status(400).json({
                message: "All Team Leader fields (name, email, phone, registration number, institute, delegate ID) are required",
            });
        }

        const normalizedLeader = {
            name: String(leaderName).trim(),
            email: String(leaderEmail).trim().toLowerCase(),
            phone: String(leaderPhone).trim(),
            registrationNumber: String(leaderRegNo).trim(),
            institute: String(leaderInstitute).trim(),
            delegateId: String(leaderDelegateId).trim(),
        };

        const cleanTeamId = String(teamId).trim();

        // 2b. Team ID must be on the pre-approved list (case-insensitive)
        if (!ALLOWED_TEAM_IDS.has(cleanTeamId.toUpperCase())) {
            return res.status(400).json({
                message: "Registration failed: contact the admin",
            });
        }

        // 3. Check for existing Team ID
        const existingTeam = await User.findOne({ teamId: cleanTeamId });
        if (existingTeam) {
            return res.status(400).json({ message: "Team ID is already registered" });
        }

        // 4. Check if Team Leader email or delegate ID is already taken
        const existingLeader = await User.findOne({
            $or: [
                { "teamLeader.email": normalizedLeader.email },
                { "player2.email": normalizedLeader.email },
                { "teamLeader.delegateId": normalizedLeader.delegateId },
                { "player2.delegateId": normalizedLeader.delegateId },
            ],
        });

        if (existingLeader) {
            return res.status(400).json({
                message: "Team Leader email or Delegate ID is already registered",
            });
        }

        // 5. Optional: Validate and normalize Player 2 if provided
        let finalPlayer2 = undefined;
        const hasPlayer2 = player2 && Object.values(player2).some((v) => v && String(v).trim() !== "");

        if (hasPlayer2) {
            const p2Name = player2.name || player2.Name;
            const p2Email = player2.email || player2.Email || player2.EmailID;
            const p2Phone = player2.phone || player2.Phone;
            const p2RegNo = player2.registrationNumber || player2.RegistrationNumber;
            const p2Institute = player2.institute || player2.Institute;
            const p2DelegateId = player2.delegateId || player2.DelegateId || player2.DelegateID;

            const normalizedP2 = {
                name: p2Name ? String(p2Name).trim() : undefined,
                email: p2Email ? String(p2Email).trim().toLowerCase() : undefined,
                phone: p2Phone ? String(p2Phone).trim() : undefined,
                registrationNumber: p2RegNo ? String(p2RegNo).trim() : undefined,
                institute: p2Institute ? String(p2Institute).trim() : undefined,
                delegateId: p2DelegateId ? String(p2DelegateId).trim() : undefined,
            };

            // Remove undefined fields so MongoDB sparse unique indexes are not polluted
            Object.keys(normalizedP2).forEach(
                (key) => normalizedP2[key] === undefined && delete normalizedP2[key]
            );

            // A partial player 2 without an email could never log in and is
            // hidden from the admin directory, which lists members by email.
            if (!normalizedP2.name || !normalizedP2.email || !normalizedP2.registrationNumber) {
                return res.status(400).json({
                    message: "Player 2 name, email, and registration number are required when adding a second player",
                });
            }

            // Disallow player 2 duplicating team leader credentials
            if (
                (normalizedP2.email && normalizedP2.email === normalizedLeader.email) ||
                (normalizedP2.delegateId && normalizedP2.delegateId === normalizedLeader.delegateId)
            ) {
                return res.status(400).json({
                    message: "Player 2 cannot have the same email or Delegate ID as Team Leader",
                });
            }

            // Check if player 2 email or delegate ID is already taken by another team
            const p2DuplicateConditions = [];
            if (normalizedP2.email) {
                p2DuplicateConditions.push({ "teamLeader.email": normalizedP2.email });
                p2DuplicateConditions.push({ "player2.email": normalizedP2.email });
            }
            if (normalizedP2.delegateId) {
                p2DuplicateConditions.push({ "teamLeader.delegateId": normalizedP2.delegateId });
                p2DuplicateConditions.push({ "player2.delegateId": normalizedP2.delegateId });
            }

            if (p2DuplicateConditions.length > 0) {
                const existingP2 = await User.findOne({ $or: p2DuplicateConditions });
                if (existingP2) {
                    return res.status(400).json({
                        message: "Player 2 email or Delegate ID is already registered",
                    });
                }
            }

            finalPlayer2 = normalizedP2;
        }

        // 6. Hash password using bcrypt utility (server/utils/password.js)
        const hashedPassword = await hashPassword(password);

        // 7. Create User document matching UserSchema
        const newUserData = {
            teamId: cleanTeamId,
            teamLeader: normalizedLeader,
            password: hashedPassword,
        };

        if (finalPlayer2) {
            newUserData.player2 = finalPlayer2;
        }

        const user = await User.create(newUserData);
        if (!user) {
            return res.status(400).json({ message: "Failed to create user" });
        }

        // 8. Generate session ID (stored directly on user)
        const sessionId = generateSessionId();
        user.sessionId = sessionId;
        await user.save();

        // 9. Generate refresh & access tokens, tagged by type + sessionId so
        // logout (which clears sessionId) actually revokes both.
        const refreshtoken = jwt.sign(
            { userId: user._id, sessionId, member: "teamLeader", type: "refresh" },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        const accessToken = jwt.sign(
            { userId: user._id, sessionId, member: "teamLeader", type: "access" },
            JWT_SECRET,
            { expiresIn: "15m" }
        );

        // 10. Send HTTP-only cookie & return sanitized response
        res.cookie("refreshtoken", refreshtoken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "strict",
            maxAge: 1 * 24 * 60 * 60 * 1000,
        });

        const userResponse = publicUser(user);

        return res.status(201).json({
            message: "User registered successfully",
            user: userResponse,
            accessToken,
        });
    } catch (err) {
        console.error("Registration error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Login User ----------------
async function loginUser(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email / Team ID and password are required" });
        }

        const cleanEmail = String(email).trim().toLowerCase();
        const user = await User.findOne({
            $or: [
                { "teamLeader.email": cleanEmail },
                { "player2.email": cleanEmail },
                { teamId: String(email).trim() },
            ],
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        // Verify password using bcrypt utility (server/utils/password.js)
        const isMatch = await comparePassword(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        const member = loginMember(user, cleanEmail);
        if (isBlocked(user, member)) {
            return res.status(403).json({ message: "This member or team is blacklisted. Use an unblocked member email or contact an administrator.", code: "ACCOUNT_BLACKLISTED" });
        }

        const sessionId = generateSessionId();
        user.sessionId = sessionId;
        await user.save();

        const refreshtoken = jwt.sign(
            { userId: user._id, sessionId, member, type: "refresh" },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        const accessToken = jwt.sign(
            { userId: user._id, sessionId, member, type: "access" },
            JWT_SECRET,
            { expiresIn: "15m" }
        );

        res.cookie("refreshtoken", refreshtoken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "strict",
            maxAge: 1 * 24 * 60 * 60 * 1000,
        });

        const userResponse = publicUser(user);

        return res.status(200).json({
            message: "Logged in successfully",
            user: userResponse,
            accessToken,
        });
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Change / Reset Password ----------------
async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body;
        if (typeof currentPassword !== "string" || typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) {
            return res.status(400).json({ message: "Provide the current password and a new password of 8 characters or more, up to 72 bytes" });
        }

        const userId = req.user?.id || req.body?.userId;
        if (!userId) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Compare old password with bcrypt
        const isMatch = await comparePassword(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Incorrect current password" });
        }

        // Hash new password with bcrypt
        user.password = await hashPassword(newPassword);
        user.mustChangePassword = false;
        user.sessionId = "";
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save();

        return res.status(200).json({ message: "Password updated successfully" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Get Current Logged-in User ----------------
async function getme(req, res) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({ message: "Authentication token is missing from user request" });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.type !== "access") {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        const user = await User.findById(decoded.userId).select("-password -resetPasswordToken -resetPasswordExpires");

        if (!user || decoded.sessionId !== user.sessionId) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        return res.status(200).json({ user: publicUser(user) });
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
}

// ---------------- Refresh Access Token ----------------
async function refreshtoken(req, res) {
    try {
        const token = req.cookies?.refreshtoken;
        if (!token) {
            return res.status(401).json({ message: "Refresh token is missing" });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.type !== "refresh") {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        const user = await User.findById(decoded.userId).select("-password -resetPasswordToken -resetPasswordExpires");
        if (!user || decoded.sessionId !== user.sessionId) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        if (isBlocked(user, decoded.member)) return res.status(403).json({ message: "This member or team is blacklisted", code: "ACCOUNT_BLACKLISTED" });

        const accessToken = jwt.sign(
            { userId: user._id, sessionId: user.sessionId, member: decoded.member || "team", type: "access" },
            JWT_SECRET,
            { expiresIn: "15m" }
        );

        const newRefreshToken = jwt.sign(
            { userId: user._id, sessionId: user.sessionId, member: decoded.member || "team", type: "refresh" },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.cookie("refreshtoken", newRefreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "strict",
            maxAge: 1 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({ user: publicUser(user), accessToken });
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
}

// ---------------- Logout ----------------
async function logout(req, res) {
    try {
        const token = req.cookies?.refreshtoken;
        if (token) {
            try {
                const decoded = jwt.verify(token, JWT_SECRET);
                await User.findByIdAndUpdate(decoded.userId, { sessionId: "" });
            } catch (_) { }
        }

        res.clearCookie("refreshtoken", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "strict",
        });

        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Server error during logout" });
    }
}

// ---------------- Get All Users (Admin / Internal) ----------------
async function getAllUsers(req, res) {
    try {
        const users = await User.find().select("-password -resetPasswordToken -resetPasswordExpires");
        return res.status(200).json(users.map(publicUser));
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Get Single User By ID ----------------
async function getUserById(req, res) {
    try {
        if (!req.params.id) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const user = await User.findById(req.params.id).select("-password -resetPasswordToken -resetPasswordExpires");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(publicUser(user));
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Update User ----------------
async function updateUser(req, res) {
    try {
        if (!req.params.id) {
            return res.status(400).json({ message: "User ID is required" });
        }

        // Allow-list only: score/security fields (points, inventory, role,
        // currentStoryId, globalStartTime, sessionId, teamId) are server-authoritative
        // and must never be written from a request body. Password changes go
        // through POST /change-password, which verifies the current password.
        // Use dot-notation $set so a partial teamLeader/player2 patch merges
        // into the existing subdocument instead of replacing it wholesale.
        const ALLOWED_UPDATE_FIELDS = ["teamLeader", "player2"];
        const updates = {};
        for (const key of ALLOWED_UPDATE_FIELDS) {
            if (req.body[key] && typeof req.body[key] === "object") {
                for (const [field, value] of Object.entries(req.body[key])) {
                    if (value === undefined) continue;
                    // Match registerUser's normalization so login lookups keep matching
                    const normalized = (field === "email")
                        ? String(value).trim().toLowerCase()
                        : String(value).trim();
                    updates[`${key}.${field}`] = normalized;
                }
            }
        }

        // Cross-team uniqueness check (registerUser enforces this on create;
        // an edit must not be allowed to collide with another team's email/delegateId
        // even across the teamLeader/player2 field boundary).
        const conflictConditions = [];
        if (updates["teamLeader.email"]) conflictConditions.push({ "teamLeader.email": updates["teamLeader.email"] }, { "player2.email": updates["teamLeader.email"] });
        if (updates["teamLeader.delegateId"]) conflictConditions.push({ "teamLeader.delegateId": updates["teamLeader.delegateId"] }, { "player2.delegateId": updates["teamLeader.delegateId"] });
        if (updates["player2.email"]) conflictConditions.push({ "teamLeader.email": updates["player2.email"] }, { "player2.email": updates["player2.email"] });
        if (updates["player2.delegateId"]) conflictConditions.push({ "teamLeader.delegateId": updates["player2.delegateId"] }, { "player2.delegateId": updates["player2.delegateId"] });

        if (conflictConditions.length > 0) {
            const conflict = await User.findOne({
                _id: { $ne: req.params.id },
                $or: conflictConditions,
            });
            if (conflict) {
                return res.status(400).json({ message: "Email or Delegate ID is already registered to another team" });
            }
        }

        const updatedUser = await User.findByIdAndUpdate(req.params.id, { $set: updates }, {
            new: true,
            runValidators: true,
        }).select("-password -resetPasswordToken -resetPasswordExpires");

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(publicUser(updatedUser));
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Delete User ----------------
async function deleteUser(req, res) {
    try {
        if (!req.params.id) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const deletedUser = await User.findByIdAndDelete(req.params.id);
        if (!deletedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ message: "User deleted successfully" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal server error" });
    }
}


// ---------------- Forgot Password ----------------
async function forgotPassword(req, res) {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        const cleanEmail = String(email).trim().toLowerCase();
        
        // Find user by email (teamLeader or player2)
        const user = await User.findOne({
            $or: [
                { "teamLeader.email": cleanEmail },
                { "player2.email": cleanEmail },
            ],
        });

        // Always return success message (security: don't reveal if email exists)
        const successMessage = "If that email is registered, you will receive a password reset link shortly";

        if (!user) {
            return res.status(200).json({ message: successMessage });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString("hex");
        
        // Hash token before storing (so raw token isn't in DB)
        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Set token and expiry (15 minutes from now)
        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        // Send email with raw token (not hashed)
        const emailResult = await sendPasswordResetEmail(cleanEmail, resetToken);

        if (!emailResult.success && emailResult.mode !== "test") {
            console.error("Failed to send reset email:", emailResult.error);
            // Roll back — don't leave a dangling token the user can't use
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;
            await user.save();
        }

        return res.status(200).json({ message: successMessage });
    } catch (err) {
        console.error("Forgot password error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Verify Reset Token (Optional - for frontend to check validity) ----------------
async function verifyResetToken(req, res) {
    try {
        const { token } = req.params;
        if (!token) {
            return res.status(400).json({ message: "Token is required" });
        }

        // Hash the token from URL
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find user with valid token
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ 
                message: "Invalid or expired reset token",
                expired: true 
            });
        }

        return res.status(200).json({ 
            message: "Token is valid",
            valid: true 
        });
    } catch (err) {
        console.error("Verify token error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

// ---------------- Reset Password ----------------
async function resetPassword(req, res) {
    try {
        const { token } = req.params;
        const { newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ message: "Token and new password are required" });
        }

        if (typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        // Hash the token from URL
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find user with valid token and not expired
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ 
                message: "Invalid or expired reset token" 
            });
        }

        // Hash new password
        user.password = await hashPassword(newPassword);
        
        user.mustChangePassword = false;

        // Clear reset token fields
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        
        // Clear session (logout from all devices)
        user.sessionId = "";
        
        await user.save();

        return res.status(200).json({ 
            message: "Password reset successfully. You can now login with your new password." 
        });
    } catch (err) {
        console.error("Reset password error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}


// ---------------- Get Leaderboard ----------------
async function getLeaderboard(req, res) {
    try {
        const leaderboard = await publicLeaderboard();

        return res.status(200).json({ leaderboard });
    } catch (err) {
        console.error("Leaderboard error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}


export {
    registerUser,
    loginUser,
    changePassword,
    getme,
    refreshtoken,
    logout,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    forgotPassword,
    verifyResetToken,
    resetPassword,
    getLeaderboard,
};

