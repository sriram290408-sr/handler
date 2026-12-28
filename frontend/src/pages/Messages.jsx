import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { getAbsentStudents, getMessageSettings, saveMessageSettings } from "../services/api";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const card = "rounded-2xl border border-gray-200 bg-white p-5";
const field = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2";

// wa.me needs the country code; 10-digit numbers are treated as Indian
function whatsappNumber(phone) {
  const digits = (phone || "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `91${digits}`;
  return digits.length > 10 ? digits : null;
}

export default function Messages() {
  const [today] = useState(() => new Date());
  const todayStr = today.toLocaleDateString("en-CA");
  const [date, setDate] = useState(todayStr);
  const [settings, setSettings] = useState(null);
  const [list, setList] = useState(null);
  const [opened, setOpened] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getMessageSettings().then(setSettings).catch((e) => setError(e.message));
  }, []);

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
    const weekday = today.getDay() || 7;
    if (!settings.working_days.includes(weekday)) status = "Today is not a working day.";
    else if (today.toTimeString().slice(0, 5) < settings.send_time) status = `Send after ${settings.send_time} today.`;
    else status = "It's time to send today's messages.";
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
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-gray-500">Grade {s.standard} | {s.phone}</p>
                </div>
                {number ? (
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
                ) : (
                  <span className="text-sm text-red-600">Phone number is not valid</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {settings && (
        <form onSubmit={save} className={`${card} space-y-4`}>
          <h2 className="text-lg font-semibold">Message settings</h2>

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
            Send after
            <input type="time" required value={settings.send_time} onChange={(e) => update({ send_time: e.target.value })} className={field} />
          </label>

          <label className="block text-sm font-semibold">
            Message
            <textarea required maxLength={500} rows={3} value={settings.template} onChange={(e) => update({ template: e.target.value })} className={`${field} font-normal`} />
            <span className="font-normal text-gray-500">{"{name}, {standard} and {date} are filled in for each student."}</span>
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
