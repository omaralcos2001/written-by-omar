import { startTransition, type FormEvent } from "react";

/** Submits to a server action without React clearing the fields, so an error never loses typing. */
export const keep = (action: (form: FormData) => void) => (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  startTransition(() => action(form));
};
