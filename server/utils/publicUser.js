export default function publicUser(user) {
  const result = typeof user.toObject === "function" ? user.toObject() : { ...user };
  for (const field of ["password", "sessionId", "resetPasswordToken", "resetPasswordExpires"]) delete result[field];
  return result;
}
