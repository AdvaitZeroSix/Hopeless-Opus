// Must run before anything touches libuv's threadpool (DB connect, first
// bcrypt hash): the default is 4 threads, so under concurrent registration
// load (bcrypt.hash per request) most requests queue behind just 4 slots,
// producing multi-second latency that has nothing to do with CPU or DB
// capacity. Raising it lets far more hashes run in parallel. Respects an
// operator-set value if one already exists.
if (!process.env.UV_THREADPOOL_SIZE) {
  process.env.UV_THREADPOOL_SIZE = "128";
}

import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./db/db.js";

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
