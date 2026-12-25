import "@testing-library/jest-dom";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Sharing with a foster home reads the signed-in account; tests run as the breeder unless they say otherwise.
vi.mock('@/hooks/useFoster', () => ({
  useFosterAccount: () => ({ isFoster: false, userId: 'user', isLoading: false }),
  useFosterShares: () => ({ data: [], isLoading: false, isError: false }),
  useEnteredBy: () => () => null,
  useSharingPeople: () => ({ data: {} }),
  useInviteFoster: () => ({ mutate: () => undefined, isPending: false }),
  useRevokeFoster: () => ({ mutate: () => undefined, isPending: false }),
}));

vi.mock('@/hooks/useFosterAccess', () => ({
  useFosterAccess: () => ({ isFoster: false, userId: 'user', isLoading: false }),
}));
