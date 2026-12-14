import {
  CircleAlert,
  CircleCheck,
  ClipboardList,
  FolderOpen,
  Timer,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { useResource } from "../hooks/useResource.js";
import { Feedback, Header } from "../components/ui.jsx";
import { activityText, formatDate } from "../utils/issues.js";
function Chart({ title, values, color }) {
  const data = Object.entries(values).map(([name, count]) => ({ name, count }));
  return (
    <section className="panel">
      <h2>{title}</h2>
      <ul className="sr-only">
        {data.map(({ name, count }) => (
          <li key={name}>
            {name}: {count}
          </li>
        ))}
      </ul>
      <ResponsiveContainer width="100%" height={215} minWidth={0}>
        <BarChart data={data} margin={{ left: -22, top: 12, right: 8 }}>
          <CartesianGrid vertical={false} stroke="#e7ecf4" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar
            dataKey="count"
            name="Issues"
            fill={color}
            radius={[5, 5, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}
export default function Dashboard() {
  const state = useResource("/dashboard/stats");
  const data = state.value?.data;
  const cards = data && [
    ["Total issues", data.total, ClipboardList],
    ["Open", data.byStatus.Open, FolderOpen],
    ["In progress", data.byStatus["In Progress"], Timer],
    ["Resolved", data.byStatus.Resolved, CircleCheck],
    ["Critical", data.byPriority.Critical, CircleAlert],
  ];
  return (
    <>
      <Header title="Dashboard" />
      <Feedback {...state}>
        {data && (
          <>
            <div className="summary">
              {cards.map(([label, count, Icon]) => (
                <section className="panel metric" key={label}>
                  <Icon size={19} />
                  <span>{label}</span>
                  <strong>{count}</strong>
                </section>
              ))}
            </div>
            <div className="split">
              <Chart
                title="Issues by status"
                values={data.byStatus}
                color="#635bdb"
              />
              <Chart
                title="Issues by priority"
                values={data.byPriority}
                color="#3e829a"
              />
            </div>
            <section className="panel">
              <h2>Recent activity</h2>
              <Feedback
                empty={
                  !data.recent.length &&
                  "Activity will appear here when the team works on issues."
                }
              >
                <ul className="feed">
                  {data.recent.map((item) => (
                    <li key={item._id}>
                      <div>
                        <strong>{item.actor?.name}</strong> {activityText(item)}{" "}
                        {item.issue && (
                          <>
                            {" "}
                            ·{" "}
                            <Link to={`/issues/${item.issue._id}`}>
                              {item.issue.title}
                            </Link>
                          </>
                        )}
                      </div>
                      <small>{formatDate(item.createdAt)}</small>
                    </li>
                  ))}
                </ul>
              </Feedback>
            </section>
          </>
        )}
      </Feedback>
    </>
  );
}
