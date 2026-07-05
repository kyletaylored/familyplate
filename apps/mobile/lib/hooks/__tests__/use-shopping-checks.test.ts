import { useShoppingChecks } from "../use-shopping-checks";

function reset() {
  useShoppingChecks.setState({ weekStart: null, checked: {} });
}

describe("useShoppingChecks", () => {
  beforeEach(reset);

  it("toggles an item on for the given week", () => {
    useShoppingChecks.getState().toggle("2025-01-06", "chicken breast");
    const state = useShoppingChecks.getState();
    expect(state.weekStart).toBe("2025-01-06");
    expect(state.checked["chicken breast"]).toBe(true);
  });

  it("toggles an item back off", () => {
    const { toggle } = useShoppingChecks.getState();
    toggle("2025-01-06", "chicken breast");
    toggle("2025-01-06", "chicken breast");
    expect(useShoppingChecks.getState().checked["chicken breast"]).toBe(false);
  });

  it("tracks multiple items independently within the same week", () => {
    const { toggle } = useShoppingChecks.getState();
    toggle("2025-01-06", "chicken breast");
    toggle("2025-01-06", "rice");
    const state = useShoppingChecks.getState();
    expect(state.checked["chicken breast"]).toBe(true);
    expect(state.checked["rice"]).toBe(true);
  });

  it("resets the checklist when the visible week changes", () => {
    const { toggle } = useShoppingChecks.getState();
    toggle("2025-01-06", "chicken breast");
    toggle("2025-01-13", "rice");
    const state = useShoppingChecks.getState();
    expect(state.weekStart).toBe("2025-01-13");
    expect(state.checked["chicken breast"]).toBeUndefined();
    expect(state.checked["rice"]).toBe(true);
  });
});
