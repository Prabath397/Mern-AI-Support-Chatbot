import { app } from "../server/src/app.js";
import { connectDatabase } from "../server/src/config/db.js";
import { validateEnv } from "../server/src/config/env.js";

let databasePromise;

async function ensureDatabase() {
  if (!databasePromise) {
    validateEnv();
    databasePromise = connectDatabase().catch((error) => {
      databasePromise = undefined;
      throw error;
    });
  }

  return databasePromise;
}

export default async function handler(req, res) {
  const requestUrl = new URL(req.url, "http://localhost");
  const route = requestUrl.searchParams.get("route") || "";
  requestUrl.searchParams.delete("route");

  if (!route) {
    res.status(400).json({ success: false, message: "API route is required." });
    return;
  }

  const query = requestUrl.searchParams.toString();
  req.url = `/api/${route}${query ? `?${query}` : ""}`;

  if (!(req.method === "GET" && route === "health")) {
    try {
      await ensureDatabase();
    } catch (error) {
      console.error("Database connection failed:", error.message);
      res.status(503).json({
        success: false,
        message: "The database is unavailable. Check the MONGO_URI deployment setting.",
      });
      return;
    }
  }

  return app(req, res);
}
