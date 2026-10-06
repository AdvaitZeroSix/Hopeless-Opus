export default function errorHandler(error, _req, res, _next) {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: "Invalid request data" });
  }
  if (error.code === 11000) return res.status(409).json({ message: "This record already exists" });
  if (!error.status) console.error(error);
  return res.status(error.status || 500).json({
    message: error.status ? error.message : "Internal server error",
    ...(typeof error.code === "string" ? { code: error.code } : {}),
  });
}
