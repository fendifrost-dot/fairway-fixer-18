# Architecture rules

- Keep sensitive identity display in a client-keyed, read-only profile component with local reveal state; switching clients or leaving the profile must discard reveals.