const fs = require("fs");
const path = require("path");

const root = __dirname;

const loadEnvFile = filePath => {
  const env = {};

  if (!fs.existsSync(filePath)) {
    return env;
  }

  fs.readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .forEach(line => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        return;
      }

      const equalsAt = trimmed.indexOf("=");
      if (equalsAt === -1) {
        return;
      }

      const key = trimmed.slice(0, equalsAt).trim();
      let value = trimmed.slice(equalsAt + 1).trim();
      value = value.replace(/^["']|["']$/g, "");
      env[key] = value;
    });

  return env;
};

const backendEnv = loadEnvFile(path.join(root, "backend", ".env"));
const frontendEnv = loadEnvFile(path.join(root, "frontend", ".env"));

const backendPort = backendEnv.PORT || process.env.BACKEND_PORT || "8091";
const frontendPort = frontendEnv.SERVER_PORT || frontendEnv.PORT || process.env.FRONTEND_PORT || "3251";
const dbPort = backendEnv.DB_PORT || process.env.DB_PORT || "5440";

module.exports = [
  {
    name: `whaticket-pro-postgres-${dbPort}`,
    cwd: root,
    script: "./start-local-postgres.sh",
    interpreter: "bash",
    autorestart: true,
    watch: false,
    env: {
      DB_PORT: dbPort
    }
  },
  {
    name: `whaticket-pro-backend-${backendPort}`,
    cwd: path.join(root, "backend"),
    script: "dist/server.js",
    interpreter: "node",
    autorestart: true,
    watch: false,
    env: {
      ...backendEnv,
      NODE_ENV: backendEnv.NODE_ENV || "production"
    }
  },
  {
    name: `whaticket-pro-frontend-${frontendPort}`,
    cwd: path.join(root, "frontend"),
    script: "server.js",
    interpreter: "node",
    autorestart: true,
    watch: false,
    env: {
      ...frontendEnv,
      NODE_ENV: "production",
      PORT: frontendEnv.SERVER_PORT || frontendEnv.PORT || frontendPort,
      SERVER_PORT: frontendEnv.SERVER_PORT || frontendEnv.PORT || frontendPort
    }
  }
];
