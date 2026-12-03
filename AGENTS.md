
- Storage uploads to `litter-receipts` go under `<user id>/...`: storage policies only allow inserts into the caller's own folder and deletes of their own files.
- Compose the litter navigation icon from the existing Lucide Cat in `LitterIcon` so parent and kitten symbols stay consistent with the cat navigation icon.
- Litter milestone dates are computed in `src/lib/litterSchedule.ts` from birth date plus per-litter overrides in `litters.deadline_dates` (jsonb, id -> yyyy-MM-dd); the handover checklist lives in `litters.handover_checklist`. Why: one tested source for the schedule, editable per litter without new tables.
- Tests run with Vitest 2.x (`bunx vitest run`); Vitest 3+ needs Vite 6 and fails on this project's Vite 5.
- Mount the litter editor only after its litter, cats and kittens have loaded; initialize the form once from that data, without resetting on background refetch. Why: saved information and unsaved edits must survive editing.
- Photographed kitten notes are read by the `parse-kitten-note` edge function (AI Gateway SDK, types in `supabase/functions/_shared/ai-gateway`) and merged in `src/lib/weightNote.ts`; a `weight_log` entry keeps `weight` as the day's weight and optional `weights` for every weighing that day. Why: charts and warnings read one weight per day, while no weighing from the note is lost.
