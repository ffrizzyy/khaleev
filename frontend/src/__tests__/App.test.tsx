import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { App } from "../App";

afterEach(() => {
  window.history.pushState({}, "", "/");
});

describe("App", () => {
  it("renders the application name as a heading", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Khaleev" })).toBeInTheDocument();
  });

  it("states the page-cited answer promise", () => {
    render(<App />);

    expect(
      screen.getByText("Ask your PDFs. Check every answer against the page."),
    ).toBeInTheDocument();
  });

  it("links to the three routes of the app shell", () => {
    render(<App />);

    expect(screen.getByRole("link", { name: "Step 1: Library" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Step 2: Ask" })).toHaveAttribute("href", "/chat");
    expect(screen.getByRole("link", { name: "Step 3: Evaluate" })).toHaveAttribute(
      "href",
      "/evals",
    );
  });

  it("renders the library at /", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Library" })).toBeInTheDocument();
  });

  it("renders the chat page at /chat", () => {
    window.history.pushState({}, "", "/chat");

    render(<App />);

    expect(screen.getByRole("heading", { name: "Ask" })).toBeInTheDocument();
  });

  it("renders the eval dashboard at /evals", () => {
    window.history.pushState({}, "", "/evals");

    render(<App />);

    expect(screen.getByRole("heading", { name: "Evaluate" })).toBeInTheDocument();
  });

  it("navigates between routes through the primary navigation", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Step 2: Ask" }));

    expect(screen.getByRole("heading", { name: "Ask" })).toBeInTheDocument();
  });

  it("renders a not-found page for an unknown route", () => {
    window.history.pushState({}, "", "/nope");

    render(<App />);

    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
