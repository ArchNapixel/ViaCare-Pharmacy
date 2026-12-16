import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { env } from "../config/env.js";

let filesClient: Files | null = null;

export function isObjectStorageConfigured(): boolean {
  return Boolean(
    env.AWS_ACCESS_KEY_ID &&
      env.AWS_SECRET_ACCESS_KEY &&
      env.AWS_ENDPOINT_URL_S3
  );
}

export function getStorageClient(): Files {
  if (!isObjectStorageConfigured()) {
    throw new Error(
      "Neon Object Storage is not configured. Ensure AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_ENDPOINT_URL_S3 are set."
    );
  }
  if (!filesClient) {
    filesClient = new Files({
      adapter: neon({ bucket: env.NEON_STORAGE_BUCKET }),
    });
  }
  return filesClient;
}
