import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import {
  getAbsentStudents,
  getMessageSettings,
  getRemovedStudents,
  getStudents,
  saveMessageSettings,
  setStudentRemoved,
} from "../services/api";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const card = "rounded-2xl border border-gray-200 bg-white p-5";
const field = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2";
const quiet = "rounded-lg border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50";

// wa.me needs the country code; 10-digit numbers are treated as Indian
function whatsappNumber(phone) {
  const digits = (phone || "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `91${digits}`;
  return digits.length > 10 ? digits : null;
}

export default function Messages() {
  const [date, setDate] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [settings, setSettings] = useState(null);
  const [list, setList] = useState(null);
  const [opened, setOpened] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState([]);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState([]);

  useEffect(() => {
    getMessageSettings().then(setSettings).catch((e) => setError(e.message));
    getRemovedStudents().then(setRemoved).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!search.trim()) return;
    let stale = false;
    const timer = setTimeout(() => {
      getStudents({ search: search.trim(), limit: 8 })
        .then((res) => !stale && setFound(res.data))
        .catch((e) => setError(e.message));
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [search]);

  const removedIds = new Set(removed.map((s) => s.id));

  const setRemovedState = async (id, value) => {
    setError("");
    try {
      await setStudentRemoved(id, value);
      setRemoved(await getRemovedStudents());
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    getAbsentStudents(date).then(setList).catch((e) => setError(e.message));
  }, [date]);

  const update = (changes) => {
    setSettings({ ...settings, ...changes });
    setNotice("");
  };

  const toggleDay = (day) =>
    update({
      working_days: settings.working_days.includes(day)
        ? settings.working_days.filter((d) => d !== day)
        : [...settings.working_days, day],
    });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      setSettings(await saveMessageSettings(settings));
      setNotice("Settings saved");
    } catch (err) {
      setError(err.message);
    }
  };

  const messageFor = (s) =>
    settings.template
      .replaceAll("{name}", s.name)
      .replaceAll("{standard}", s.standard)
      .replaceAll("{date}", new Date(`${date}T00:00`).toLocaleDateString("en-IN"));

  let status = "";
  if (settings) {
    if (!settings.auto_enabled) status = "Automatic sending is off.";
    else if (!settings.connected) status = "Automatic sending is on, but WhatsApp is not connected yet, so nothing is sent.";
    else status = `Automatic sending is on: from ${settings.send_time} India time on working days.`;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Parent messages</h1>
        <p className="text-gray-500">{status}</p>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">{error}</p>}

      <section className={card}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Absent students</h2>
          <label className="text-sm font-semibold">
            Attendance date
            <input type="date" value={date} onChange={(e) => { setList(null); setOpened([]); setDate(e.target.value); }} className={field} />
          </label>
        </div>

        {!list && !error && <p className="mt-4 text-gray-500">Loading...</p>}
        {list?.length === 0 && (
          <p className="mt-4 text-gray-500">No students are saved as absent for this date. Mark and save attendance first.</p>
        )}

        <ul className="mt-3 divide-y divide-gray-200">
          {settings && list?.map((s) => {
            const number = whatsappNumber(s.phone);
            const isRemoved = removedIds.has(s.id);
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-gray-500">Grade {s.standard} | {s.phone}</p>
                  {isRemoved && <p className="text-sm text-gray-500">Removed. No messages will be sent.</p>}
                  {!isRemoved && s.status === "sent" && <p className="text-sm text-green-700">Sent automatically</p>}
                  {!isRemoved && s.status === "failed" && <p className="text-sm text-red-600">Not sent: {s.error}</p>}
                  {!isRemoved && !number && s.status !== "failed" && <p className="text-sm text-red-600">Phone number is not valid</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!isRemoved && number && (
                    <a
                      href={`https://wa.me/${number}?text=${encodeURIComponent(messageFor(s))}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setOpened((o) => [...o, s.id])}
                      className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700"
                    >
                      <MessageCircle size={17} aria-hidden="true" />
                      {opened.includes(s.id) ? "Open again" : "Open in WhatsApp"}
                    </a>
                  )}
                  <button type="button" onClick={() => setRemovedState(s.id, !isRemoved)} className={quiet}>
                    {isRemoved ? "Add back" : "Remove"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Removed students</h2>
        <p className="text-gray-500">These students get no messages, even when marked absent.</p>

        <ul className="mt-3 divide-y divide-gray-200">
          {removed.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p><span className="font-semibold">{s.name}</span> <span className="text-sm text-gray-500">Grade {s.standard}</span></p>
              <button type="button" onClick={() => setRemovedState(s.id, false)} className={quiet}>Add back</button>
            </li>
          ))}
        </ul>
        {!removed.length && <p className="mt-3 text-gray-500">No one is removed.</p>}

        <label className="mt-4 block max-w-sm text-sm font-semibold">
          Remove a student
          <input type="search" value={search} onChange={(e) => { setFound([]); setSearch(e.target.value); }} placeholder="Type a student name" className={`${field} font-normal`} />
        </label>
        <ul className="mt-2 max-w-xl divide-y divide-gray-200">
          {search.trim() && found.filter((s) => !removedIds.has(s.id)).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2">
              <p><span className="font-semibold">{s.name}</span> <span className="text-sm text-gray-500">Grade {s.standard}</span></p>
              <button type="button" onClick={() => setRemovedState(s.id, true)} className={quiet}>Remove</button>
            </li>
          ))}
        </ul>
      </section>

      {settings && (
        <form onSubmit={save} className={`${card} space-y-4`}>
          <h2 className="text-lg font-semibold">Message settings</h2>

          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={settings.auto_enabled} onChange={(e) => update({ auto_enabled: e.target.checked })} className="h-5 w-5" />
            Send automatically to parents of absent students
          </label>

          <fieldset>
            <legend className="text-sm font-semibold">Working days</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {DAYS.map((label, i) => {
                const on = settings.working_days.includes(i + 1);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDay(i + 1)}
                    className={`rounded-lg border px-4 py-2 font-semibold ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-gray-300 bg-white text-gray-600"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="block max-w-40 text-sm font-semibold">
            Send time (India)
            <input type="time" required value={settings.send_time} onChange={(e) => update({ send_time: e.target.value })} className={field} />
          </label>

          <label className="block text-sm font-semibold">
            Message for Open in WhatsApp
            <textarea required maxLength={500} rows={3} value={settings.template} onChange={(e) => update({ template: e.target.value })} className={`${field} font-normal`} />
            <span className="font-normal text-gray-500">{"{name}, {standard} and {date} are filled in. Automatic messages use the template approved by Meta instead."}</span>
          </label>

          <button type="submit" disabled={!settings.working_days.length} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
            Save settings
          </button>
          {notice && <span role="status" className="ml-3 text-green-700">{notice}</span>}
        </form>
      )}
    </div>
  );
}
