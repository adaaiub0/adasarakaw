# Roadmap

- [x] Move the math calculator into a handheld-style right-side popup and verify desktop and mobile use.

- [x] Add and verify a scientific calculator keyboard on the math page.

- [ ] Add selectable seminar templates and verify switching and PowerPoint export.

- [x] Add handwritten-photo math submissions and verify photo-only solving and follow-up questions.

- [x] Add auth page at `/auth` with `?mode=signup` and `?mode=login` (matches live site design)
- [x] Enable email/password sign-in on the backend
- [x] Create `public.profiles` table (display name, username, avatar) with RLS + signup trigger
- [x] Wire session listener in `__root.tsx` and make header nav reflect signed-in state
- [x] Add forgot-password + `/reset-password` page
- [x] Verify signed-in dashboard and seminar flow with a temporary test account
- [x] Add professional seminar slide layouts and background palette selection
- [x] Rename brand to "Sarakaw Dev" everywhere (visible brand + page titles)
- [ ] Fix Kurdish seminar slide overlap and improve PowerPoint-style wording
- [ ] Add animated 3D slide entrances and AI-generated example illustrations
- [ ] Verify real seminar generation, navigation, colors, fullscreen and PDF printing
- [x] Add a mobile-friendly seminar player sidebar for slide navigation, timing and presenter notes
- [x] Verify the seminar player at desktop and mobile sizes
- [x] Replace seminar downloading with an editable PowerPoint (.pptx) export and verify the downloaded file
- [x] Generate a photo for every seminar slide, including first, last and continuation slides
