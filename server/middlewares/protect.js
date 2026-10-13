import "dotenv/config";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { isBlocked } from "../services/accountAccess.js";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required");
}

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication token is missing from user request" });
    }

    const token = authHeader.split(" ")[1];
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

    if (isBlocked(user, decoded.member)) return res.status(403).json({ message: "This member or team is blacklisted. Contact an administrator.", code: "ACCOUNT_BLACKLISTED" });
    const canChangePassword = req.baseUrl === "/api/users" && ["/me", "/change-password"].includes(req.path);
    if (user.mustChangePassword && !canChangePassword) return res.status(403).json({ message: "Change the shared team password before continuing", code: "PASSWORD_CHANGE_REQUIRED" });

    req.user = user;
    req.member = decoded.member || "team";
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ message: "You do not have permission to perform this action" });
  }
  next();
};

// Allows access if the authenticated user owns the resource (:id param) or is an admin
export const selfOrAdmin = (req, res, next) => {
  if (req.user?.role === "admin" || String(req.user?._id) === String(req.params.id)) {
    return next();
  }
  return res.status(403).json({ message: "You do not have permission to perform this action" });
};

export default protect;
