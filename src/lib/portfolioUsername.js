import mongoose from "mongoose";

export const RESERVED_PORTFOLIO_USERNAMES = new Set([
  "admin",
  "api",
  "builder",
  "card",
  "contact",
  "resume",
  "services",
  "work",
  "edit",
  "new",
  "create",
  "settings",
  "login",
  "register",
  "portfolio",
  "portfolios",
]);

/**
 * Validates and normalizes a custom portfolio username.
 * @param {string} raw
 * @returns {{ valid: boolean, normalized?: string, error?: string }}
 */
export function validatePortfolioUsername(raw) {
  if (typeof raw !== "string") {
    return { valid: false, error: "Username must be a string" };
  }

  const normalized = raw.trim().toLowerCase();

  if (normalized.length < 3 || normalized.length > 30) {
    return {
      valid: false,
      error: "Username must be between 3 and 30 characters",
    };
  }

  if (!/^[a-z0-9_-]+$/.test(normalized)) {
    return {
      valid: false,
      error:
        "Username can only contain lowercase English letters, numbers, hyphens (-), and underscores (_)",
    };
  }

  if (RESERVED_PORTFOLIO_USERNAMES.has(normalized)) {
    return { valid: false, error: "This username is reserved" };
  }

  return { valid: true, normalized };
}

/**
 * Finds a portfolio by custom username or MongoDB ObjectId.
 * Preserves backward compatibility for legacy ID-based links.
 */
export async function findPortfolioBySlugOrId(PortfolioModel, slugOrId) {
  if (!slugOrId || typeof slugOrId !== "string") return null;

  const trimmed = slugOrId.trim();
  const normalized = trimmed.toLowerCase();

  // 1. Try custom username first
  const byUsername = await PortfolioModel.findOne({ username: normalized }).populate(
    "userId",
    "name email image username role profile socialLinks",
  );
  if (byUsername) return byUsername;

  // 2. Fallback to ObjectId for legacy links
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return await PortfolioModel.findById(trimmed).populate(
      "userId",
      "name email image username role profile socialLinks",
    );
  }

  return null;
}
