import AppError from "../utils/AppError.js";

export const validate = (schema, part = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[part]);
  if (!result.success) return next(new AppError(400, result.error.issues[0]?.message || "Invalid request"));
  if (part === "query") req.validatedQuery = result.data;
  else req[part] = result.data;
  next();
};
