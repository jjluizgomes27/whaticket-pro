// simple express server to run frontend production build;
const express = require("express");
const path = require("path"); // ✅ ESSENCIAL
const app = express();

app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

app.use(express.static(path.join(__dirname, "build"), {
  etag: false,
  lastModified: false
}));

app.get("/*", function (req, res) {
  res.sendFile(path.join(__dirname, "build", "index.html"));
});

const port = Number(process.env.PORT || process.env.SERVER_PORT || 3251);

app.listen(port, () => {
  console.log(`Frontend running on port ${port}`);
});
