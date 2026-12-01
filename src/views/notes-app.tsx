import { MemoryRouter, Route, Routes } from "react-router";
import NoteDetails from "@/components/note-details.js";
import NotesLayout from "@/components/notes-layout.js";
import SelectNote from "@/components/select-note.js";

export default function NotesApp() {
  return (
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<NotesLayout />}>
          <Route index element={<SelectNote />} />
          <Route path="notes/:id" element={<NoteDetails />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}
