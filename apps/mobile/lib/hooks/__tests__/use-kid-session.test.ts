import { useKidSession } from "../use-kid-session";

describe("useKidSession", () => {
  beforeEach(() => {
    useKidSession.setState({ memberId: null, memberName: null });
  });

  it("starts with no selected kid", () => {
    const state = useKidSession.getState();
    expect(state.memberId).toBeNull();
    expect(state.memberName).toBeNull();
  });

  it("selects a kid", () => {
    useKidSession.getState().select("kid-1", "Kid 1");
    const state = useKidSession.getState();
    expect(state.memberId).toBe("kid-1");
    expect(state.memberName).toBe("Kid 1");
  });

  it("clears the selected kid", () => {
    const { select, clear } = useKidSession.getState();
    select("kid-1", "Kid 1");
    clear();
    const state = useKidSession.getState();
    expect(state.memberId).toBeNull();
    expect(state.memberName).toBeNull();
  });
});
