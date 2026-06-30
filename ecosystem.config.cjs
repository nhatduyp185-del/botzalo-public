module.exports = {
  apps: [
    {
      name: "zalo-bot",

      script: "./index.js",

      cwd: __dirname,

      interpreter: "node",

      node_args: "--enable-source-maps",

      watch: false,

      autorestart: true,

      max_restarts: 20,

      restart_delay: 5000,

      min_uptime: "10s",

      instances: 1,

      exec_mode: "fork",

      max_memory_restart: "512M",

      env: {
        NODE_ENV: "production"
      },

      error_file: "./logs/error.log",
      out_file: "./logs/out.log",
      log_file: "./logs/combined.log",
      time: true,

      merge_logs: true,

      ignore_watch: [
        "node_modules",
        "logs",
        "pictures",
        ".git"
      ]
    }
  ]
};