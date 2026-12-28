import { useNavigate } from "react-router-dom";
import { ClipboardCheck, Users, GraduationCap, BarChart3 } from "lucide-react";
import logo from "../assets/handler.png";

const features = [
  { Icon: ClipboardCheck, title: "Daily attendance", text: "Mark students and teachers present, absent or on leave." },
  { Icon: Users, title: "Student records", text: "Keep class, family and contact details, and search them by name or class." },
  { Icon: GraduationCap, title: "Teacher details", text: "Record qualifications, subjects and assigned classes." },
  { Icon: BarChart3, title: "Attendance trends", text: "See today's numbers and each student's month-by-month record." },
];

const sample = [
  ["Student A", "PPPAP"],
  ["Student B", "PPPPP"],
  ["Student C", "PLPPP"],
  ["Student D", "APPPP"],
];

const marks = {
  P: ["Present", "bg-green-100 text-green-800"],
  A: ["Absent", "bg-red-100 text-red-700"],
  L: ["Leave", "bg-amber-100 text-amber-800"],
};

export default function Landing() {
  const navigate = useNavigate();
  const primary = "rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700";

  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" className="h-11 w-11" />
          <span className="font-display text-xl font-semibold text-indigo-900">Handler</span>
        </div>
        <button onClick={() => navigate("/login")} className={primary}>Log in</button>
      </header>

      <section className="bg-gray-50">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <h1 className="max-w-xl text-4xl font-semibold leading-tight text-indigo-900 md:text-5xl">
              The school register, without the paper
            </h1>
            <p className="mt-5 max-w-md text-lg text-gray-600">
              Mark attendance for students and teachers, and keep their details where you can find them.
            </p>
            <button onClick={() => navigate("/login")} className={`mt-8 ${primary}`}>Open your dashboard</button>
          </div>

          <figure className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xl shadow-indigo-900/10">
            <figcaption className="mb-3 flex items-baseline justify-between">
              <span className="font-display font-semibold">Class register</span>
              <span className="text-sm text-gray-500">Sample data</span>
            </figcaption>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-indigo-900 text-sm text-gray-500">
                  <th className="py-2 font-semibold">Name</th>
                  {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
                    <th key={d} className="py-2 text-center font-semibold">{d}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sample.map(([name, week]) => (
                  <tr key={name} className="border-b border-gray-200">
                    <td className="py-3 font-semibold">{name}</td>
                    {[...week].map((m, i) => (
                      <td key={i} className="py-3 text-center">
                        <abbr title={marks[m][0]} className={`inline-block w-7 rounded py-0.5 text-sm font-bold no-underline ${marks[m][1]}`}>{m}</abbr>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-gray-500">P present, A absent, L leave</p>
          </figure>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-semibold text-indigo-900">What you can do</h2>
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {features.map(({ Icon, title, text }) => (
            <div key={title} className="flex gap-4 border-t border-gray-200 pt-5">
              <Icon className="shrink-0 text-indigo-600" aria-hidden="true" />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-gray-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-indigo-900 px-5 py-8 text-center text-indigo-200">
        Handler student management system
      </footer>
    </div>
  );
}
