import express from "express";
import { MongoClient } from "mongodb";
import { validOption, tally, describeVersion, VERSION } from "./lib.js";

const PORT = parseInt(process.env.PORT || "3000", 10);
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017";

const app = express();
app.use(express.json());

let db = null;
let client = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connectWithRetry(attempts = 30) {
  client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 2000 });
  for (let i = 1; i <= attempts; i++) {
    try {
      await client.connect();
      await client.db("admin").command({ ping: 1 });
      db = client.db("ete");
      console.log(`connected to MongoDB at ${MONGO_URL}`);
      return;
    } catch (err) {
      console.log(`waiting for MongoDB (${i}/${attempts})...`);
      await sleep(2000);
    }
  }
  throw new Error(`MongoDB not reachable at ${MONGO_URL}`);
}

async function counts() {
  const rows = await db.collection("votes")
    .aggregate([{ $group: { _id: "$option", count: { $sum: 1 } } }])
    .toArray();
  return tally(rows);
}

app.get("/healthz", async (_req, res) => {
  try {
    if (!db) throw new Error("no database");
    await db.command({ ping: 1 });
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    res.status(503).json({ status: "unavailable", error: String(err.message || err) });
  }
});

app.get("/api/version", (_req, res) => {
  res.json({ version: VERSION, description: describeVersion() });
});

app.get("/api/votes", async (_req, res) => {
  try {
    res.json(await counts());
  } catch (err) {
    res.status(503).json({ error: String(err.message || err) });
  }
});

app.post("/api/vote/:option", async (req, res) => {
  const option = String(req.params.option || "").toLowerCase();
  if (!validOption(option)) {
    return res.status(400).json({ error: `unknown option '${option}'`, valid: ["cats", "dogs"] });
  }
  try {
    await db.collection("votes").insertOne({ option, at: new Date() });
    res.json(await counts());
  } catch (err) {
    res.status(503).json({ error: String(err.message || err) });
  }
});

app.get("/", (_req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cats vs Dogs (Node + MongoDB)</title>
<style>
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#0b0d12;color:#f2f4f8;
       min-height:100vh;display:grid;place-items:center}
  main{text-align:center;padding:32px}
  h1{font-size:clamp(30px,7vw,56px);margin:0 0 6px} .vs{color:#ff5a5f}
  p.sub{color:#8b93a7;margin:0 0 28px}
  .opts{display:flex;gap:18px;justify-content:center;flex-wrap:wrap}
  button{all:unset;cursor:pointer;background:#151924;border:1px solid #252b3a;border-radius:20px;padding:22px 34px;text-align:center;transition:transform .12s,border-color .12s}
  button:hover{transform:translateY(-3px);border-color:#ff5a5f}
  .emoji{font-size:64px;line-height:1} .label{font-size:18px;font-weight:700;margin-top:6px}
  .count{font-size:38px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}
  footer{color:#8b93a7;font-size:13px;margin-top:26px}
</style></head><body><main>
  <h1>Cats <span class="vs">vs</span> Dogs</h1>
  <p class="sub">A Node.js poll, with every vote stored in MongoDB.</p>
  <div class="opts">
    <button data-option="cats"><div class="emoji">🐱</div><div class="label">Cats</div><div class="count" id="cats">0</div></button>
    <button data-option="dogs"><div class="emoji">🐶</div><div class="label">Dogs</div><div class="count" id="dogs">0</div></button>
  </div>
  <footer>total votes: <b id="total">0</b> · served by <b id="host">?</b></footer>
</main>
<script>
async function refresh(){
  const r = await fetch('/api/votes'); const d = await r.json();
  cats.textContent=d.cats; dogs.textContent=d.dogs; total.textContent=d.total;
}
document.querySelectorAll('button[data-option]').forEach(b=>{
  b.onclick = async ()=>{ await fetch('/api/vote/'+b.dataset.option,{method:'POST'}); refresh(); };
});
document.getElementById('host').textContent = location.host;
refresh(); setInterval(refresh, 3000);
</script></body></html>`);
});

async function main() {
  await connectWithRetry();
  app.listen(PORT, "0.0.0.0", () => console.log(`cats-dogs-node listening on :${PORT}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
