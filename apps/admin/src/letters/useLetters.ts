import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import type { Letter, Recipient, Template } from "./types";

export function useLetters() {
  const [letters, setLetters] = useState<Letter[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [editing, setEditing] = useState<Letter | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [bulkNotice, setBulkNotice] = useState("");
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [notice, setNotice] = useState("");

  const load = useCallback(() => api<Letter[]>("/letters").then(setLetters).catch((e) => setError(e.message)), []);
  const loadTemplates = useCallback(() => api<Template[]>("/templates").then(setTemplates).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); loadTemplates(); api<Recipient[]>("/users").then(setRecipients); }, [load, loadTemplates]);
  useEffect(() => { const t = setInterval(load, 1000); return () => clearInterval(t); }, [load]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const body = { title: f.get("title"), body: f.get("body"), recipientId: Number(f.get("recipient")) };
    try {
      if (editing) {
        await api(`/letters/${editing.id}`, { method: "PUT", body });
        setEditing(null);
      } else {
        await api("/letters", { method: "POST", body });
      }
      form.reset();
      setError("");
      await load();
    } catch (err) { setError((err as Error).message); }
  }
  async function saveTemplate(f: FormData) {
    setNotice("");
    try {
      await api("/templates", { method: "POST", body: { name: f.get("title"), title: f.get("title"), body: f.get("body") } });
      setError("");
      setNotice("Template saved");
      await loadTemplates();
    } catch (err) { setError((err as Error).message); }
  }
  async function duplicate(l: Letter) {
    try {
      await api("/letters", { method: "POST", body: { title: `Copy of ${l.title}`, body: l.body, recipientId: l.recipientId } });
      setError("");
      await load();
    } catch (err) { setError((err as Error).message); }
  }
  async function publish(l: Letter) {
    // test hook: ?forceFail=1 on the admin URL makes renders fail (API needs TEST_MODE=1)
    const q = new URLSearchParams(location.search).get("forceFail") === "1" ? "?forceFail=1" : "";
    try { await api(`/letters/${l.id}/publish${q}`, { method: "POST" }); await load(); } catch (err) { setError((err as Error).message); }
  }
  async function publishSelected() {
    const ids = selected;
    try {
      for (const id of ids) await api(`/letters/${id}/publish`, { method: "POST" });
      setSelected([]);
      setBulkNotice(`Published ${ids.length} letters`);
      await load();
    } catch (err) { setError((err as Error).message); }
  }
  const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  async function remove(l: Letter) {
    try {
      await api(`/letters/${l.id}`, { method: "DELETE" });
      setConfirmingId(null);
      if (editing?.id === l.id) setEditing(null);
      await load();
    } catch (err) { setError((err as Error).message); }
  }

  return {
    letters, recipients, templates, editing, setEditing, error, notice, selected, bulkNotice, confirmingId, setConfirmingId,
    save, saveTemplate, duplicate, publish, publishSelected, toggle, remove,
  };
}
