import { useEffect, useState } from "react";
import { cancelInvite, getAdmins, inviteAdmin, removeAdmin } from "../services/api";

const card = "rounded-2xl border border-gray-200 bg-white p-5";
const danger = "rounded-lg border border-red-200 px-4 py-2 font-semibold text-red-700 hover:bg-red-50";

export default function AdminsSection() {
  const [data, setData] = useState({ admins: [], invites: [] });
  const [email, setEmail] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => getAdmins().then(setData).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const run = async (action) => {
    setError("");
    setResult(null);
    setBusy(true);
    try {
      await action();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const invite = (e) => {
    e.preventDefault();
    run(async () => {
      setResult(await inviteAdmin(email));
      setEmail("");
    });
  };

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Admins</h2>
      <p className="text-gray-500">Admins can open every page. Invite someone by email.</p>

      {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">{error}</p>}

      <form onSubmit={invite} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="min-w-52 flex-1 text-sm font-semibold">
          Email address
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal" />
        </label>
        <button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
          Send invitation
        </button>
      </form>

      {result?.sent && <p role="status" className="mt-3 text-green-700">Invitation sent to {result.email}</p>}
      {result && !result.sent && (
        <div role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="font-semibold text-amber-700">The email could not be sent. Send this link to {result.email} yourself:</p>
          <p className="mt-1 break-all text-sm">{result.link}</p>
          <button type="button" onClick={() => navigator.clipboard.writeText(result.link)} className="mt-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-semibold">
            Copy link
          </button>
        </div>
      )}

      <ul className="mt-3 divide-y divide-gray-200">
        {data.admins.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="break-all font-semibold">{a.email}</p>
              <p className="text-sm text-gray-500">{a.you ? "You" : a.username}</p>
            </div>
            {!a.you && (
              <button type="button" disabled={busy} className={danger} onClick={() => window.confirm(`Remove ${a.email} as admin?`) && run(() => removeAdmin(a.id))}>
                Remove
              </button>
            )}
          </li>
        ))}
        {data.invites.map((i) => (
          <li key={`invite-${i.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="break-all font-semibold">{i.email}</p>
              <p className="text-sm text-gray-500">{i.expired ? "Invitation expired. Send it again." : "Invited, not joined yet"}</p>
            </div>
            <button type="button" disabled={busy} className={danger} onClick={() => run(() => cancelInvite(i.id))}>
              Cancel invitation
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
