import { StreamClient } from "@stream-io/node-sdk";
import process from "node:process";

let streamClient: StreamClient | undefined;

export function getStreamClient(): StreamClient {
  const apiKey = process.env.STREAM_API_KEY;
  const apiSecret = process.env.STREAM_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new Error("Stream credentials are missing");
  }

  if (!streamClient) {
    streamClient = new StreamClient(apiKey, apiSecret, {
      timeout: 10000,
    });
  }

  return streamClient;
}