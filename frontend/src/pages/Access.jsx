import { useEffect, useState } from "react";
import { createAccess, endAccess, getAccessList } from "../services/api";
import AdminsSection from "../components/AdminsSection";

const card = "rounded-2xl border border-gray-200 bg-white p-5";
const field = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal";

const time = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

const describe = (a) =>
  ({
    waiting: `Waiting for login. OTP works until ${time(a.until)}`,
    active: `Logged in. Access ends at ${time(a.until)}`,
    expired: "OTP expired before login",
    locked: "Locked after too many wrong tries",
    ended: "Ended",
  })[a.state];

export default function Access() {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [created, setCreated] = useState(null);
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const load = () => getAccessList().then(setList).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setCreated(null);
    try {
      setCreated(await createAccess(phone, name));
      setPhone("");
      setName("");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const end = async (id) => {
    setError("");
    try {
      await endAccess(id);
      if (created?.id === id) setCreated(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const loginUrl = window.location.origin + import.meta.env.BASE_URL + "login";
  const share =
    created &&
    `https://wa.me/${created.phone.length === 10 ? "91" : ""}${created.phone}?text=${encodeURIComponent(
      `Your attendance OTP is ${created.otp}. Log in within 30 minutes at ${loginUrl} and choose Temporary user.`,
    )}`;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Access</h1>
        <p className="text-gray-500">Manage admins, and let someone mark today's attendance for 30 minutes.</p>
      </div>

      <AdminsSection />

      <h2 className="text-lg font-semibold">Temporary users</h2>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">{error}</p>}

      <form onSubmit={submit} className={`${card} flex flex-wrap items-end gap-3`}>
        <label className="min-w-52 flex-1 text-sm font-semibold">
          Mobile number
          <input type="tel" inputMode="numeric" required value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        </label>
        <label className="min-w-52 flex-1 text-sm font-semibold">
          Name (optional)
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <button type="submit" className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
          Create OTP
        </button>
      </form>

      {created && (
        <section className={card} role="status">
          <p className="text-gray-500">OTP for {created.phone}. It is shown only once.</p>
          <p className="my-2 font-display text-4xl font-semibold tracking-widest">{created.otp}</p>
          <a href={share} target="_blank" rel="noreferrer" className="inline-block rounded-lg bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700">
            Send on WhatsApp
          </a>
        </section>
      )}

      <section className={card}>
        <h2 className="text-lg font-semibold">Recent access</h2>
        {!list.length && <p className="mt-2 text-gray-500">No temporary users yet.</p>}
        <ul className="divide-y divide-gray-200">
          {list.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{a.name ? `${a.name} (${a.phone})` : a.phone}</p>
                <p className="text-sm text-gray-500">{describe(a)}</p>
              </div>
              {(a.state === "waiting" || a.state === "active") && (
                <button type="button" onClick={() => end(a.id)} className="rounded-lg border border-red-200 px-4 py-2 font-semibold text-red-700 hover:bg-red-50">
                  End access
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
