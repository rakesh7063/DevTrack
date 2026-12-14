import { createContext, useContext, useEffect, useState } from "react";
import { api, errorText } from "../services/api.js";
const Session = createContext();
export const useSession = () => useContext(Session);
export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [sessionError, setSessionError] = useState("");
  const [notice, toast] = useState("");
  useEffect(() => {
    const request = new AbortController();
    api
      .get("/auth/me", { signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted) setUser(data.data);
      })
      .catch((error) => {
        if (request.signal.aborted) return;
        if (error.response?.status !== 401) setSessionError(errorText(error));
        setUser(null);
      });
    const interceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (
          error.response?.status === 401 &&
          !error.config?.url?.startsWith("/auth/")
        )
          setUser(null);
        return Promise.reject(error);
      },
    );
    return () => {
      request.abort();
      api.interceptors.response.eject(interceptor);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => toast(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <Session.Provider value={{ user, setUser, sessionError, toast }}>
      {children}
      {notice && (
        <div className="toast" role="status">
          {notice}{" "}
          <button aria-label="Dismiss notification" onClick={() => toast("")}>
            ×
          </button>
        </div>
      )}
    </Session.Provider>
  );
}
