import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { adminRouter } from "./routes/adminRoutes.js";
import { attachmentRouter } from "./routes/attachmentRoutes.js";
import { authRouter } from "./routes/authRoutes.js";
import { chatRouter } from "./routes/chatRoutes.js";
import { conversationRouter } from "./routes/conversationRoutes.js";
import { healthRouter } from "./routes/healthRoutes.js";
import { userRouter } from "./routes/userRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimiters.js";

export const app = express();

app.set("trust proxy", 1);
app.use((req, res, next) => {
  const requestUrl = new URL(req.url, "http://localhost");
  const route = requestUrl.searchParams.get("route");

  if (requestUrl.pathname === "/index.js" && route) {
    requestUrl.searchParams.delete("route");
    const query = requestUrl.searchParams.toString();
    req.url = `/api/${route}${query ? `?${query}` : ""}`;
  }

  next();
});
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
if (!env.isTest) app.use(morgan(env.isProduction ? "combined" : "dev"));
app.use("/api", apiLimiter);

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/conversations", conversationRouter);
app.use("/api/chat", chatRouter);
app.use("/api/attachments", attachmentRouter);
app.use("/api/admin", adminRouter);

app.use(notFound);
app.use(errorHandler);
