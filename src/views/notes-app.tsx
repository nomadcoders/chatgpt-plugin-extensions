import { useEffect, useRef } from "react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import { useDeepLink } from "skybridge/web";
import NoteForm from "@/components/note-form.js";
import NoteDetails from "@/components/note-details.js";
import NotesLayout from "@/components/notes-layout.js";
import SelectNote from "@/components/select-note.js";

// Opens the note from a conversation link, once per new link.
function DeepLinkNavigation() {
  const deepLink = useDeepLink();
  const navigate = useNavigate();
  const lastDeepLink = useRef("");

  useEffect(() => {
    if (!deepLink || deepLink === lastDeepLink.current) return;
    lastDeepLink.current = deepLink;
    navigate(deepLink);
  }, [deepLink, navigate]);

  return null;
}

export default function NotesApp() {
  return (
    <MemoryRouter>
      <DeepLinkNavigation />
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
