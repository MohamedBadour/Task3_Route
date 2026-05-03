const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { pipeline } = require("stream");

// ─── Part 1 ───────────────────────────────────────────────────────────────────

// 1
function readInChunks(filePath) {
  const readable = fs.createReadStream(filePath);
  readable.on("data", (chunk) => console.log(chunk.toString()));
}

// 2
function copyFile(src, dest) {
  const readable = fs.createReadStream(src);
  const writable = fs.createWriteStream(dest);
  readable.pipe(writable);
  writable.on("finish", () => console.log("File copied using streams"));
}

// 3
function compressFile(src, dest) {
  pipeline(
    fs.createReadStream(src),
    zlib.createGzip(),
    fs.createWriteStream(dest),
    (err) => {
      if (err) console.error(err);
      else console.log("File compressed successfully");
    }
  );
}

// ─── Part 2 ───────────────────────────────────────────────────────────────────

const USERS_FILE = "./users.json";

function readUsers() {
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]");
  return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function getBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => resolve(JSON.parse(body || "{}")));
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url;
  const method = req.method;
  res.setHeader("Content-Type", "application/json");

  // POST /user
  if (method === "POST" && url === "/user") {
    const body = await getBody(req);
    const users = readUsers();
    if (users.find((u) => u.email === body.email)) {
      res.writeHead(400);
      return res.end(JSON.stringify({ message: "Email already exists." }));
    }
    const newUser = { id: Date.now(), ...body };
    users.push(newUser);
    writeUsers(users);
    res.writeHead(201);
    return res.end(JSON.stringify({ message: "User added successfully." }));
  }

  // GET /user
  if (method === "GET" && url === "/user") {
    const users = readUsers();
    res.writeHead(200);
    return res.end(JSON.stringify(users));
  }

  // GET /user/:id
  if (method === "GET" && url.startsWith("/user/")) {
    const id = Number(url.split("/")[2]);
    const users = readUsers();
    const user = users.find((u) => u.id === id);
    if (!user) {
      res.writeHead(404);
      return res.end(JSON.stringify({ message: "User not found." }));
    }
    res.writeHead(200);
    return res.end(JSON.stringify(user));
  }

  // PATCH /user/:id
  if (method === "PATCH" && url.startsWith("/user/")) {
    const id = Number(url.split("/")[2]);
    const body = await getBody(req);
    const users = readUsers();
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      res.writeHead(404);
      return res.end(JSON.stringify({ message: "User ID not found." }));
    }
    users[index] = { ...users[index], ...body };
    writeUsers(users);
    res.writeHead(200);
    return res.end(JSON.stringify({ message: "User age updated successfully." }));
  }

  // DELETE /user/:id
  if (method === "DELETE" && url.startsWith("/user/")) {
    const id = Number(url.split("/")[2]);
    const users = readUsers();
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      res.writeHead(404);
      return res.end(JSON.stringify({ message: "User ID not found." }));
    }
    users.splice(index, 1);
    writeUsers(users);
    res.writeHead(200);
    return res.end(JSON.stringify({ message: "User deleted successfully." }));
  }

  res.writeHead(404);
  res.end(JSON.stringify({ message: "Route not found." }));
});

server.listen(3000, () => console.log("Server running on port 3000"));
