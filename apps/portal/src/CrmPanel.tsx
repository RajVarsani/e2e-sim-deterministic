import { useCallback } from "react";
import { api } from "./api";
import { usePoll } from "./usePoll";

type Crm = { connected: boolean; clients: { id: string; name: string; email: string }[] };

const CRM_URL = import.meta.env.VITE_CRM_URL as string;
export const REDIRECT_URI = `${location.origin}/crm/callback`;

export default function CrmPanel() {
  const fetchCrm = useCallback(() => api<Crm>("/crm/connection"), []);
  const { data } = usePoll(fetchCrm, 5000);
  const connect = () => {
    const q = new URLSearchParams({ client_id: "portal-app", response_type: "code", redirect_uri: REDIRECT_URI, state: crypto.randomUUID() });
    sessionStorage.setItem("crm_state", q.get("state")!);
    location.href = `${CRM_URL}/authorize?${q}`;
  };
  return (
    <main>
      <h2>CRM</h2>
      {data?.connected ? (
        <>
          <p className="ok" role="status">CRM connected</p>
          <h3>Clients</h3>
          <ul aria-label="CRM clients">{data.clients.map((c) => <li key={c.id}>{c.name} ({c.email})</li>)}</ul>
        </>
      ) : (
        <button onClick={connect}>Connect CRM</button>
      )}
    </main>
  );
}
