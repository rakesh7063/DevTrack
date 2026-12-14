export function Feedback({ loading, error, empty, children }) {
  if (loading)
    return (
      <p className="feedback" role="status">
        Loading…
      </p>
    );
  if (error)
    return (
      <p className="feedback error" role="alert">
        {error}
      </p>
    );
  if (empty) return <p className="feedback">{empty}</p>;
  return children;
}
export const Badge = ({ value }) => (
  <span className={`badge badge-${value.toLowerCase().replaceAll(" ", "-")}`}>
    {value}
  </span>
);
export const Field = ({ label, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);
export const Options = ({ values }) =>
  values.map((value) => <option key={value}>{value}</option>);
export const Header = ({ title, children }) => (
  <div className="heading">
    <h1>{title}</h1>
    {children}
  </div>
);
