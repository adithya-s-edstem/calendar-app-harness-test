export interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  description?: string | null;
}

export type NewEvent = Omit<CalendarEvent, "id">;

const BASE = "/api";

export async function listEvents(): Promise<CalendarEvent[]> {
  const res = await fetch(`${BASE}/events`);
  if (!res.ok) throw new Error("Failed to load events");
  return res.json();
}

export async function createEvent(event: NewEvent): Promise<CalendarEvent> {
  const res = await fetch(`${BASE}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(event),
  });
  if (!res.ok) throw new Error("Failed to create event");
  return res.json();
}
