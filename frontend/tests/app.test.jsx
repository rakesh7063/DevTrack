import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import App from "../src/App.jsx";
import { api } from "../src/services/api.js";

const developer = {
  _id: "developer",
  name: "Test Developer",
  role: "developer",
  email: "developer@example.test",
};
const response = (data) => ({ data: { data } });
const visit = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("redirects a signed-out visitor and signs in using the form", async () => {
  vi.spyOn(api, "get").mockImplementation((path) =>
    path === "/auth/me"
      ? Promise.reject({ response: { status: 401 } })
      : Promise.resolve(
          response({
            total: 0,
            byStatus: { Open: 0, "In Progress": 0, Resolved: 0, Closed: 0 },
            byPriority: { Low: 0, Medium: 0, High: 0, Critical: 0 },
            recent: [],
          }),
        ),
  );
  const post = vi.spyOn(api, "post").mockResolvedValue(response(developer));
  visit("/issues");
  await screen.findByRole("heading", { name: "Sign in to DevTrack" });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: developer.email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "test-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("heading", { name: "Dashboard" }),
  ).toBeInTheDocument();
  expect(post).toHaveBeenCalledWith("/auth/login", {
    email: developer.email,
    password: "test-password",
  });
});
it("filters the personal issue list while preserving assignee scope", async () => {
  const get = vi.spyOn(api, "get").mockImplementation((path) =>
    path === "/auth/me"
      ? Promise.resolve(response(developer))
      : Promise.resolve({
          data: { data: [], pagination: { page: 1, pages: 0, total: 0 } },
        }),
  );
  visit("/assigned");
  await screen.findByText("No issues match these filters.");
  fireEvent.change(screen.getByLabelText("Priority"), {
    target: { value: "Critical" },
  });
  await screen.findByText("No issues match these filters.");
  expect(get).toHaveBeenCalledWith(
    "/issues?priority=Critical&assignee=me",
    expect.anything(),
  );
});
it("posts issue details and opens the new issue", async () => {
  const issue = {
    _id: "issue",
    key: "DT-EXAMPLE",
    title: "Database alert",
    description: "Read latency increased.",
    category: "Incident",
    priority: "High",
    status: "Open",
    createdBy: { _id: developer._id, name: developer.name },
  };
  vi.spyOn(api, "get").mockImplementation((path) =>
    Promise.resolve(
      response(
        path === "/auth/me" ? developer : path === "/issues/issue" ? issue : [],
      ),
    ),
  );
  const post = vi.spyOn(api, "post").mockResolvedValue(response(issue));
  visit("/issues/new");
  await screen.findByRole("heading", { name: "Create issue" });
  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: issue.title },
  });
  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: issue.description },
  });
  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: issue.category },
  });
  fireEvent.change(screen.getByLabelText("Priority"), {
    target: { value: issue.priority },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save issue" }));
  expect(
    await screen.findByRole("heading", { name: issue.title }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Delete issue" }),
  ).not.toBeInTheDocument();
  expect(post).toHaveBeenCalledWith("/issues", {
    title: issue.title,
    description: issue.description,
    category: issue.category,
    priority: issue.priority,
    dueDate: null,
  });
});
