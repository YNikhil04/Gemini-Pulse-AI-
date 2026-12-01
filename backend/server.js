// Entry point: load .env -> connect MongoDB -> start listening.
// "dotenv/config" MUST be the first import so env vars exist before other files read them.
import "dotenv/config";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Backend running at http://localhost:${PORT}`));
});
