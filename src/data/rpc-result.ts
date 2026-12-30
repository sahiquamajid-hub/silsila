/** Pure RPC result parsing — no SDK import, so tests run SDK-free. */
/**
 * RPCs return a single jsonb object {ok:true,...} | {ok:false,error,...},
 * but the SDK/Data API shape for a scalar jsonb function is not pinned down
 * in the docs I checked, so accept the plausible wrappings: the object
 * itself, a one-element array, a JSON string, or {<function_name>: object}.
 */
export function parseRpcResult<T extends { ok: boolean }>(
  data: unknown,
  functionName: string,
): T | null {
  let value: unknown = data;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) value = value[0];
  if (value && typeof value === "object" && !( "ok" in value)) {
    value = (value as Record<string, unknown>)[functionName];
    if (typeof value === "string") {
      try {
        value = JSON.parse(value);
      } catch {
        return null;
      }
    }
    if (Array.isArray(value)) value = value[0];
  }
  return value && typeof value === "object" && "ok" in value
    ? (value as T)
    : null;
}

