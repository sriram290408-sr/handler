import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getStudentAnalysis } from "../services/api";

export default function StudentAnalysis() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStudentAnalysis(id)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [id]);

  return (
    <div className="mx-auto max-w-4xl py-2 sm:p-6">
      <Link to="/attendance" className="text-sm text-indigo-600">
        ← Back to attendance
      </Link>

      {error && <p className="mt-4 text-red-600">{error}</p>}
      {!data && !error && <p className="mt-4 text-gray-500">Loading...</p>}

      {data && (
        <>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">{data.name}</h1>
          <p className="text-sm text-gray-500">Grade {data.standard}</p>

          <p className="mt-4 rounded-xl bg-white p-4 shadow-sm">
            {data.overall_percentage}% overall · {data.days_present} present ·{" "}
            {data.days_absent} absent · {data.days_leave} leave
          </p>

          <ul className="mt-4 divide-y rounded-xl bg-white shadow-sm">
            {data.monthly_breakdown.map((m) => (
              <li key={`${m.year}-${m.month}`} className="flex justify-between p-4">
                <span>
                  {m.month} {m.year}
                </span>
                <span>
                  {m.present_days}/{m.total_days} days ({m.percentage}%)
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
