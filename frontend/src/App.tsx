import { useEffect, useState } from "react";
import { createEvent, listEvents, type CalendarEvent } from "./api";

export default function App() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listEvents().then(setEvents).catch((e) => setError(String(e)));
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date();
    const later = new Date(now.getTime() + 60 * 60 * 1000);
    try {
      const created = await createEvent({
        title: title.trim(),
        start: now.toISOString(),
        end: later.toISOString(),
      });
      setEvents((prev) => [...prev, created]);
      setTitle("");
    } catch (err) {
      setError(String(err));
    }
  }

  return (
    <main className="app">
      <h1>Calendar</h1>

      <form className="add-form" onSubmit={handleAdd}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New event title"
        />
        <button type="submit">Add</button>
      </form>

      {error && <p className="error">{error}</p>}

      <ul className="event-list">
        {events.length === 0 && <li className="empty">No events yet.</li>}
        {events.map((ev) => (
          <li key={ev.id}>
            <strong>{ev.title}</strong>
            <span>{new Date(ev.start).toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
