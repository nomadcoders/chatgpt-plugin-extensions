import { MemoryRouter, Route, Routes } from "react-router";
import NoteForm from "@/components/note-form.js";
import NoteDetails from "@/components/note-details.js";
import NotesLayout from "@/components/notes-layout.js";
import SelectNote from "@/components/select-note.js";

export default function NotesApp() {
  return (
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<NotesLayout />}>
          <Route index element={<SelectNote />} />
          <Route
            path="new"
            element={
              <div className="mx-auto w-full max-w-4xl px-6 py-6 sm:px-10 sm:py-10 lg:px-14">
                <NoteForm />
              </div>
            }
          />
          <Route path="notes/:id" element={<NoteDetails />} />
          <Route path="notes/:id/edit" element={<NoteDetails edit />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}
