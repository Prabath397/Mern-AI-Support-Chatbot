import express from "express";
import { app } from "./src/app.js";
import { connectDatabase } from "./src/config/db.js";
import { validateEnv } from "./src/config/env.js";

const vercelApp = express();
let databasePromise;

vercelApp.use((req, res, next) => {
  const requestUrl = new URL(req.url, "http://localhost");
  const route = requestUrl.searchParams.get("route");

  if (requestUrl.pathname === "/index.js" && route) {
    requestUrl.searchParams.delete("route");
    const query = requestUrl.searchParams.toString();
    req.url = `/api/${route}${query ? `?${query}` : ""}`;
  }

  next();
});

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

vercelApp.use(async (req, res, next) => {
  if (req.path === "/api/health") {
    return next();
  }

  try {
    await ensureDatabase();
    return next();
  } catch (error) {
    return next(error);
  }
});

vercelApp.use(app);

export default vercelApp;
