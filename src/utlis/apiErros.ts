import axios from "axios";

const GENERIC_ERROR = "Something went wrong. Please try again.";

// One readable message for any API error.
// Prefers the backend's own `detail` (e.g. "Only admins can publish content.").
export const getApiErrorMessage = (error: unknown, fallback: string = GENERIC_ERROR): string => {
  if (!axios.isAxiosError(error)) return fallback;

  // no response at all: offline, server down, CORS
  if (!error.response) {
    return "Couldn't reach Unbox. Check your connection and try again.";
  }

  const status = error.response.status;
  const data = error.response.data as Record<string, unknown> | undefined;

  if (status === 429) {
    return "Too many attempts. Please wait a while and try again.";
  }

  if (status >= 500) {
    return "Something went wrong on the server. Please try again later.";
  }

  // the backend's own explanation, when it gives one
  if (data && typeof data.detail === "string") {
    return data.detail;
  }

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "You don't have permission to perform this action.";
  }

  // validation errors: "field: message" per field
  if (data && typeof data === "object") {
    const message = Object.entries(data)
      .filter(([field]) => field !== "code")
      .map(([field, messages]) => {
        const text = Array.isArray(messages) ? messages.join(", ") : String(messages);
        return field === "non_field_errors" ? text : `${field}: ${text}`;
      })
      .join("\n");
    if (message) return message;
  }

  return fallback;
};

// First message per field from a 400, e.g. {"email": ["..."]} -> {email: "..."}
export const getFieldErrors = (error: unknown): Record<string, string> => {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) return {};
  const data = error.response.data;
  if (!data || typeof data !== "object") return {};

  const fields: Record<string, string> = {};
  Object.entries(data as Record<string, unknown>).forEach(([field, value]) => {
    if (field === "detail" || field === "code" || field === "non_field_errors") return;
    const message = Array.isArray(value) ? value[0] : value;
    if (typeof message === "string") fields[field] = message;
  });
  return fields;
};

// The backend's reason code, e.g. "email_unverified" on login
export const getErrorCode = (error: unknown): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const code = (error.response?.data as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? code : undefined;
};