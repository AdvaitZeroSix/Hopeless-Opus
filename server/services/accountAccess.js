export const MEMBER_TARGETS = ["teamLeader", "player2"];

// A Team ID cannot identify a member. Require an unblocked member's email if
// either member is blacklisted, including for older tokens without a member claim.
export function isBlocked(user, member = "team") {
  if (user.blacklist?.team?.active) return true;
  if (MEMBER_TARGETS.includes(member)) return Boolean(user.blacklist?.[member]?.active);
  return MEMBER_TARGETS.some((key) => user.blacklist?.[key]?.active);
}

export function loginMember(user, identity) {
  if (user.teamLeader?.email === identity) return "teamLeader";
  if (user.player2?.email === identity) return "player2";
  return "team";
}
