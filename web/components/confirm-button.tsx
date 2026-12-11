"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Props = React.ComponentProps<typeof Button> & { confirmText: string; onConfirm: () => void };

/** A button that asks for a second click before an action that moves money. */
export function ConfirmButton({ confirmText, onConfirm, children, variant, ...props }: Props) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 6000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Button
      {...props}
      variant={armed ? "dark" : variant}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmText : children}
    </Button>
  );
}
