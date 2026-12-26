import type { ReactNode } from "react";

// `modal` holds a paper opened from the list, which stays mounted underneath.
export default function PapersLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
