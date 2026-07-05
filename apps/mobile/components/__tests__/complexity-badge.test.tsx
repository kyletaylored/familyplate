import React from "react";
import { render, screen } from "@testing-library/react-native";
import { ComplexityBadge } from "../complexity-badge";

describe("ComplexityBadge", () => {
  it("renders the label for a low complexity", () => {
    render(<ComplexityBadge complexity={1} />);
    expect(screen.getByText("Open & heat")).toBeTruthy();
  });

  it("renders the label for a high complexity", () => {
    render(<ComplexityBadge complexity={5} />);
    expect(screen.getByText("Advanced")).toBeTruthy();
  });

  it("sets an accessibility label describing the complexity", () => {
    render(<ComplexityBadge complexity={3} />);
    expect(screen.getByLabelText("Complexity: Moderate")).toBeTruthy();
  });
});
