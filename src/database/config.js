require("dotenv").config();

module.exports = {
  development: {
    username: process.env.DB_USER || "chatuser",
    password: process.env.DB_PASSWORD || "chatpass",
    database: process.env.DB_NAME || "chatdb",
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 15432,
    dialect: "postgres",
    logging: console.log,
  },
  test: {
    username: process.env.DB_USER || "chatuser",
    password: process.env.DB_PASSWORD || "chatpass",
    database: process.env.DB_NAME || "chatdb_test",
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 15432,
    dialect: "postgres",
    logging: false,
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 15432,
    dialect: "postgres",
    logging: false,
  },
};
