import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useCallTool } from "@/helpers.js";

export default function NoteDetails() {
  const { id } = useParams();
  const { callTool, data, isPending } = useCallTool("read_note");

  useEffect(() => {
    if (id) callTool({ id });
  }, [id, callTool]);

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-6 sm:px-10 sm:py-10 lg:px-14">
      <Link
        to="/"
        className="mb-7 inline-block rounded-md border border-border px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current md:hidden"
      >
        All notes
      </Link>
      {isPending || !data ? (
        <p role="status" className="py-8 text-sm text-muted-foreground">Loading note…</p>
      ) : (
        <article>
          <h2 className="text-3xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-4xl">
            {data.structuredContent.note.title}
          </h2>
          <p className="mt-9 max-w-[70ch] whitespace-pre-wrap text-base leading-8 wrap-anywhere">
            {data.structuredContent.note.content || "This note is empty."}
          </p>
        </article>
      )}
    </div>
  );
}
