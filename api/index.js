/**
 * Vercel serverless entry point.
 * Wraps the Express app so all /api/* routes are handled here.
 */
import app from "../server/app.js";

export default app;
