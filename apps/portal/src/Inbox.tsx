import { useCallback } from "react";
import { api } from "./api";
import { Link } from "./router";
import { usePoll } from "./usePoll";

type Item = { id: number; title: string; status: string; content: string | null };

export default function Inbox() {
  const fetchInbox = useCallback(() => api<Item[]>("/inbox"), []);
  const { data } = usePoll(fetchInbox, 1000);
  return (
    <main>
      <h2>Inbox</h2>
      <table>
        <thead><tr><th>Letter</th><th>Status</th></tr></thead>
        <tbody>
          {data?.map((l) => (
            <tr key={l.id}>
              <td>{l.status === "ready" ? <Link to={`/letters/${l.id}`}>{l.title}</Link> : l.title}</td>
              <td><span className={`status status-${l.status}`}>{l.status}</span></td>
            </tr>
          ))}
          {data?.length === 0 && <tr><td colSpan={2}>No letters yet.</td></tr>}
        </tbody>
      </table>
    </main>
  );
}
