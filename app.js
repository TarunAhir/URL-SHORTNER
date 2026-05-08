import http from "http";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { stringify } from "querystring";

const DATA_FILE = path.join("data", "links.json");

const loadLinks = async () => {
  try {
    const data = await readFile(DATA_FILE, "utf-8");
    if (!data.trim()) {
      return {};
    }
    return JSON.parse(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      await writeFile(DATA_FILE, JSON.stringify({}));
      return {};
    }
    throw error;
  }
};

const saveLinks = async (links) => {
  await writeFile(DATA_FILE, JSON.stringify(links, null, 2));
};

const server = http.createServer(async (req, res) => {
  if (req.method === "GET") {
    if (req.url === "/") {
      try {
        const data = await readFile(path.join("public", "index.html"));

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(data);
      } catch (error) {
        res.writeHead(404, { "Content-Type": "text/html" });
        res.end("<h1>404 page not found</h1>");
      }
    } else if (req.method === "GET" && req.url === "/style.css") {
      try {
        const cssData = await readFile(path.join("public", "style.css"));
        res.writeHead(200, { "Content-Type": "text/css" }); // CSS ka header dena zaroori hai
        res.end(cssData);
      } catch (err) {
        res.writeHead(404);
        res.end("CSS not found");
      }
    } else if (req.url === "/links") {
      const links = await loadLinks();

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(links));
    }
    else{
      const links = await loadLinks();
      const shortCode = req.url.slice(1);
      if(links[shortCode]){
            res.writeHead(302, {location : links[shortCode]});
            return res.end();
      }
    }
  }

  if (req.method === "POST" && req.url === "/shorten") {
    const links = await loadLinks();

    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      const { url, shortCode } = JSON.parse(body);
      if (!url) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("URL is required");
      }
      const finalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

      if (links[finalShortCode]) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        return res.end("ShortCode already exist. Please chose another.");
      }
      links[finalShortCode] = url;
      await saveLinks(links);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, shortCode: finalShortCode }));
    });
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🔥👍Server running at http://localhost:${PORT}`);
});
