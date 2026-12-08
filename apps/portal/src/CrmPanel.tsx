import { useCallback, useState } from "react";
import { api } from "./api";
import { usePoll } from "./usePoll";

type Crm = { connected: boolean; clients: { id: string; name: string; email: string }[] };

const CRM_URL = import.meta.env.VITE_CRM_URL as string;
export const REDIRECT_URI = `${location.origin}/crm/callback`;

export default function CrmPanel() {
  const fetchCrm = useCallback(() => api<Crm>("/crm/connection"), []);
  const { data, run: refreshCrm } = usePoll(fetchCrm, 5000);
  const [q, setQ] = useState("");
  const fetchClients = useCallback(() => api<Crm["clients"]>(`/crm/clients?q=${encodeURIComponent(q)}`), [q]);
  const { data: found } = usePoll(fetchClients, 5000);
  const connect = () => {
    const q = new URLSearchParams({ client_id: "portal-app", response_type: "code", redirect_uri: REDIRECT_URI, state: crypto.randomUUID() });
    sessionStorage.setItem("crm_state", q.get("state")!);
    location.href = `${CRM_URL}/authorize?${q}`;
  };
  const disconnect = () => api("/crm/connection", { method: "DELETE" }).then(refreshCrm);
  return (
    <main>
      <h2>CRM</h2>
      {data?.connected ? (
        <>
          <p className="ok" role="status">Your CRM is connected</p>
          <button className="secondary" onClick={disconnect}>Disconnect CRM</button>
          <h3>Clients ({data.clients.length})</h3>
          <label>Search clients <input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {found?.length === 0 && <p>No clients found.</p>}
          <ul aria-label="CRM clients">{found?.map((c) => <li key={c.id}>{c.name} ({c.email})</li>)}</ul>
        </>
      ) : (
        <button onClick={connect}>Connect your CRM</button>
      )}
    </main>
  );
}
