import { useRef, type FormEvent } from "react";
import type { Letter, Recipient, Template } from "./types";

type Props = {
  editing: Letter | null;
  recipients: Recipient[];
  templates: Template[];
  error: string;
  notice: string;
  onSave: (e: FormEvent<HTMLFormElement>) => void;
  onSaveTemplate: (f: FormData) => void;
  onCancel: () => void;
};

export default function LetterForm({ editing, recipients, templates, error, notice, onSave, onSaveTemplate, onCancel }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  function pickTemplate(id: string) {
    const t = templates.find((x) => String(x.id) === id);
    const els = formRef.current!.elements as unknown as Record<string, HTMLInputElement>;
    els.title.value = t?.title ?? "";
    els.body.value = t?.body ?? "";
  }
  return (
    <>
      <h2>{editing ? `Edit letter #${editing.id}` : "Compose letter"}</h2>
      <label>Template
        <select defaultValue="" onChange={(e) => pickTemplate(e.target.value)}>
          <option value="">Start from scratch</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <form ref={formRef} key={editing?.id ?? "new"} onSubmit={onSave} aria-label={editing ? "Edit letter" : "Compose letter"}>
        <label>Title <input name="title" required defaultValue={editing?.title} /></label>
        <label>Body <textarea name="body" rows={4} required defaultValue={editing?.body} /></label>
        <label>Recipient
          <select name="recipient" required defaultValue={editing?.recipientId ?? ""}>
            <option value="" disabled>Select a recipient</option>
            {recipients.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.email})</option>)}
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="ok" role="status">{notice}</p>}
        <div>
          <button type="submit">{editing ? "Save changes" : "Save draft"}</button>{" "}
          {!editing && <button type="button" className="secondary" onClick={() => onSaveTemplate(new FormData(formRef.current!))}>Save as template</button>}{" "}
          {editing && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </>
  );
}
