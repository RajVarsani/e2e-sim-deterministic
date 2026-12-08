import Login from "./Login";
import LetterForm from "./letters/LetterForm";
import LettersTable from "./letters/LettersTable";
import { useLetters } from "./letters/useLetters";
import { useSession } from "./useSession";

export default function App() {
  const { user, setUser, loading, logout } = useSession();
  if (loading) return <main><p>Loading...</p></main>;
  if (!user) return <Login role="admin" onLogin={setUser} />;
  return (
    <>
      <header>
        <h1>Letter Studio</h1>
        <span>{user.name} ({user.role}) <button className="secondary" onClick={logout}>Sign out</button></span>
      </header>
      <Letters canPublish={user.role === "admin"} />
    </>
  );
}

function Letters({ canPublish }: { canPublish: boolean }) {
  const s = useLetters();
  return (
    <main>
      <LetterForm
        editing={s.editing}
        recipients={s.recipients}
        templates={s.templates}
        error={s.error}
        notice={s.notice}
        onSave={s.save}
        onSaveTemplate={s.saveTemplate}
        onCancel={() => s.setEditing(null)}
      />
      <LettersTable
        letters={s.letters}
        recipients={s.recipients}
        selected={s.selected}
        bulkNotice={s.bulkNotice}
        confirmingId={s.confirmingId}
        canPublish={canPublish}
        onToggle={s.toggle}
        onPublishSelected={s.publishSelected}
        onEdit={s.setEditing}
        onDuplicate={s.duplicate}
        onPublish={s.publish}
        onConfirmDelete={s.setConfirmingId}
        onDelete={s.remove}
      />
    </main>
  );
}
