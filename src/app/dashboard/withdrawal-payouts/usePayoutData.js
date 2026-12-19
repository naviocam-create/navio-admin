import { useEffect, useState } from "react";
import { apiCall } from "@/lib/apiCall";

export function usePayoutData(path, params, revision) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const query = JSON.stringify(params);

  useEffect(() => {
    if (!path) return;
    let current = true;

    async function load() {
      setState((previous) => ({ ...previous, loading: true, error: "" }));
      try {
        const result = await apiCall({ method: "GET", url: path, params: JSON.parse(query) });
        if (result?.status === false) throw new Error(result.message);
        if (current) setState({ data: result.data, loading: false, error: "" });
      } catch (error) {
        if (current) setState({ data: null, loading: false, error: error.message });
      }
    }

    load();
    return () => { current = false; };
  }, [path, query, revision]);

  return state;
}
