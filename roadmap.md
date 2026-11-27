# Roadmap

- [x] Add auth page at `/auth` with `?mode=signup` and `?mode=login` (matches live site design)
- [x] Enable email/password sign-in on the backend
- [x] Create `public.profiles` table (display name, username, avatar) with RLS + signup trigger
- [x] Wire session listener in `__root.tsx` and make header nav reflect signed-in state
- [x] Add forgot-password + `/reset-password` page
- [ ] Verify sign-in with a confirmed account end to end (email confirmation stays on, so the
      confirmation link must be clicked from a real inbox)
