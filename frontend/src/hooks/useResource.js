import { useEffect, useState } from "react";
import { api, errorText } from "../services/api.js";
export function useResource(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({});
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api
      .get(path, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted)
          setResult({ path, version, value: data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ path, version, error: errorText(error) });
      });
    return () => controller.abort();
  }, [path, version]);
  const current = result.path === path && result.version === version;
  return {
    value: current ? result.value : undefined,
    error: current ? result.error : undefined,
    loading: Boolean(path && !current),
    refresh: () => setVersion((value) => value + 1),
  };
}
