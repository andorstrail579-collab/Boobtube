import { Router, type IRouter } from "express";
import crypto from "crypto";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const FOLDER = "twinpeaks";

function cloudinarySignature(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const paramString = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto
    .createHash("sha256")
    .update(paramString + apiSecret)
    .digest("hex");
}

router.post("/upload-signature", async (req, res): Promise<void> => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    logger.error("Cloudinary env vars not configured");
    res.status(503).json({ error: "Image uploads not configured" });
    return;
  }

  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign: Record<string, string | number> = {
    folder: FOLDER,
    timestamp,
  };

  const signature = cloudinarySignature(paramsToSign, apiSecret);

  req.log.info("Upload signature generated");
  res.json({ signature, timestamp, apiKey, cloudName, folder: FOLDER });
});

export default router;
