import axios from "axios";

const GENERIC_ERROR = "Something went wrong. Please try again.";

// The backend's `detail` reason, or null. DRF sends it as a string, or as a list
// when raised as ValidationError({'detail': '...'}), e.g. {"detail": ["..."]}.
export const getDetailMessage = (data: unknown): string | null => {
  if (!data || typeof data !== "object" || !("detail" in data)) return null;

  const detail = (data as { detail: unknown }).detail;
  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    const messages = detail.filter((item): item is string => typeof item === "string" && item !== "");
    if (messages.length) return messages.join(", ");
  }

  return null;
};

interface ApiErrorMessageOptions {
  // A single field error is shown as just its message ("Unsupported image type."),
  // for places where the field is obvious, like an uploader. Several fields keep
  // their names, so each message stays clear.
  omitSingleFieldName?: boolean;
}

// One readable message for any API error (forms, inline messages, upload hooks).
// Prefers the backend's own `detail` (e.g. "Only admins can publish content.").
export const getApiErrorMessage = (
  error: unknown,
  fallback: string = GENERIC_ERROR,
  { omitSingleFieldName = false }: ApiErrorMessageOptions = {},
): string => {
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
  const detail = getDetailMessage(data);
  if (detail) return detail;

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "You don't have permission to perform this action.";
  }

  // validation errors: "field: message" per field
  if (data && typeof data === "object") {
    const fields = Object.entries(data).filter(([field]) => field !== "code" && field !== "detail");
    const showNames = !(omitSingleFieldName && fields.length === 1);

    const message = fields
      .map(([field, messages]) => {
        const text = Array.isArray(messages) ? messages.join(", ") : String(messages);
        return field === "non_field_errors" || !showNames ? text : `${field}: ${text}`;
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