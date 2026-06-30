import dotenv from "dotenv";
dotenv.config();

export default {
  cookie: process.env.ZALO_COOKIE,
  imei: process.env.ZALO_IMEI,
  userAgent: process.env.ZALO_UA
};