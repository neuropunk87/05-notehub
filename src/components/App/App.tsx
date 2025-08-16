import { useState, useEffect, useRef } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useDebounce, useDebouncedCallback } from "use-debounce";
import { fetchNotes } from "../../services/noteService";
import SearchBox from "../SearchBox/SearchBox";
import NoteList from "../NoteList/NoteList";
import NoteForm from "../NoteForm/NoteForm";
import Modal from "../Modal/Modal";
import Pagination from "../Pagination/Pagination";
import { Loading } from "notiflix/build/notiflix-loading-aio";
import { Toaster, toast } from "react-hot-toast";
import css from "./App.module.css";

export default function App() {
  const [query, setQuery] = useState<string>("");
  const [debouncedQuery] = useDebounce(query, 300);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);

  const {
    data: notes,
    isSuccess,
    isLoading,
  } = useQuery({
    queryKey: ["notes", debouncedQuery, page],
    queryFn: () => fetchNotes(debouncedQuery, page),
    placeholderData: keepPreviousData,
  });

  const totalPages = notes?.totalPages ?? 1;

  const onQueryChange = useDebouncedCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setPage(1);
      setQuery(e.target.value);
    },
    300
  );

  const handleClose = () => {
    setIsModalOpen(false);
  };

  useEffect(() => {
    if (isLoading) {
      Loading.hourglass();
    } else {
      Loading.remove();
    }
  }, [isLoading]);

  const lastToastQuery = useRef<string>("");

  useEffect(() => {
    const trimmedQuery = debouncedQuery.trim();

    if (
      isSuccess &&
      notes &&
      Array.isArray(notes.notes) &&
      notes.notes.length === 0 &&
      trimmedQuery !== "" &&
      lastToastQuery.current !== trimmedQuery
    ) {
      toast.dismiss();
      toast.error("Nothing found for your request!");
      // toast("Nothing found for your request!", { icon: "🔍" });
      lastToastQuery.current = trimmedQuery;
    }

    if (
      isSuccess &&
      notes &&
      Array.isArray(notes.notes) &&
      notes.notes.length > 0
    ) {
      lastToastQuery.current = "";
    }
  }, [isSuccess, notes, debouncedQuery]);

  return (
    <div className={css.app}>
      <Toaster />
      <header className={css.toolbar}>
        <SearchBox onChange={onQueryChange} />
        {totalPages > 1 && (
          <Pagination totalPages={totalPages} page={page} setPage={setPage} />
        )}
        <button className={css.button} onClick={() => setIsModalOpen(true)}>
          Create note +
        </button>
      </header>
      {isSuccess && notes && (
        <NoteList query={debouncedQuery} page={page} notes={notes.notes} />
      )}
      {isModalOpen && (
        <Modal onClose={handleClose}>
          <NoteForm
            query={debouncedQuery}
            page={page}
            onSubmit={handleClose}
            onCancel={handleClose}
          />
        </Modal>
      )}
    </div>
  );
}
