// src/server.js (final)
import "dotenv/config";
import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import notesRoutes from "./routes/notes.routes.js";
import sharedRoutes from "./routes/shared.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/auth", authRoutes); // public
app.use("/shared", sharedRoutes); // public
app.use("/notes", notesRoutes); // protected
app.use("/dashboard", dashboardRoutes); // protected

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
