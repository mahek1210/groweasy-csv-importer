import type { ProcessCsvResponse } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * Sends the confirmed CSV file to the backend for AI-powered CRM extraction.
 * Only called after the user has previewed the file and clicked "Confirm".
 */
export async function processCsvFile(file: File): Promise<ProcessCsvResponse> {
  const formData = new FormData();
  formData.append("file", file);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/csv/process`, {
      method: "POST",
      body: formData,
      // Large files can take a while (multiple AI batches with retries) —
      // this is a generous upper bound so a stalled connection eventually
      // surfaces as an error instead of spinning forever.
      signal: AbortSignal.timeout(180_000),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError("The request took too long and timed out. Please try again.", 0);
    }
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
  }

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // response wasn't JSON — keep default message
    }
    throw new ApiError(message, res.status);
  }

  return res.json();
}
