import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";
import Navbar from "./components/Navbar";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://todo-backend-d049.onrender.com/api/todos",
});

const FILTERS = {
  All: () => true,
  Active: (t) => !t.isCompleted,
  Done: (t) => t.isCompleted,
};

const button = "bg-blue-400 rounded-full px-4 py-2 cursor-pointer disabled:opacity-50";

function App() {
  const [text, setText] = useState("");
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState(null); // { id, text }
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // runs a request and shows a message if it fails
  const run = async (request, message) => {
    setError("");
    try {
      await request();
      return true;
    } catch (err) {
      console.error(err);
      setError(message);
      return false;
    }
  };

  useEffect(() => {
    api
      .get("")
      .then(({ data }) => setTodos(data))
      .catch((err) => {
        console.error(err);
        setLoadFailed(true);
        setError("Couldn't load your todos. Refresh the page to try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  const replace = (updated) =>
    setTodos((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));

  const update = (id, changes) =>
    run(async () => {
      const { data } = await api.patch(`/${id}`, changes);
      replace(data);
    }, "Couldn't update that todo. Try again.");

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!text.trim() || saving) return;
    setSaving(true);
    await run(async () => {
      const { data } = await api.post("", { todo: text });
      setTodos((prev) => [...prev, data]);
      setText("");
    }, "Couldn't save your todo. Try again.");
    setSaving(false);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editing.text.trim()) return;
    if (await update(editing.id, { todo: editing.text })) setEditing(null);
  };

  const handleDelete = (id) =>
    run(async () => {
      await api.delete(`/${id}`);
      setTodos((prev) => prev.filter((t) => t._id !== id));
    }, "Couldn't delete that todo. Try again.");

  const clearCompleted = () =>
    run(async () => {
      await api.delete("/completed");
      setTodos((prev) => prev.filter((t) => !t.isCompleted));
    }, "Couldn't clear completed todos. Try again.");

  const visible = todos.filter(FILTERS[filter]);
  const left = todos.filter(FILTERS.Active).length;

  return (
    <>
      <Navbar />
      <main className="mx-auto my-6 sm:my-10 w-[94%] sm:w-3/4 md:w-2/3 lg:w-1/2 text-gray-800 text-lg">
        <form onSubmit={handleAdd} className="bg-gray-200 rounded-full flex">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            aria-label="New todo"
            placeholder="What do you need to do?"
            className="p-2 pl-4 w-full min-w-0 rounded-l-full"
          />
          <button className={button} disabled={saving || loading}>
            {saving ? "Saving…" : "Save"}
          </button>
        </form>

        {error && <p role="alert" className="mt-3 text-center text-red-700">{error}</p>}

        <section className="mt-8 rounded-3xl bg-slate-200 p-3 sm:p-4">
          <h2 className="text-center text-3xl my-3">Your Todos</h2>

          <div className="flex justify-center gap-2 mb-4">
            {Object.keys(FILTERS).map((name) => (
              <button
                key={name}
                onClick={() => setFilter(name)}
                aria-pressed={filter === name}
                className={`rounded-full px-4 py-1 cursor-pointer ${filter === name ? "bg-blue-400" : "bg-slate-300"}`}
              >
                {name}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-center">Loading your todos…</p>
          ) : loadFailed && todos.length === 0 ? null : visible.length === 0 ? (
            <p className="text-center">No todos to display</p>
          ) : (
            <ul>
              {visible.map((item) => (
                <li key={item._id} className="flex flex-col sm:flex-row sm:items-center gap-2 py-3 sm:px-2 border-b border-slate-300 last:border-0">
                  {editing?.id === item._id ? (
                    <form onSubmit={handleEdit} className="flex flex-1 gap-2 min-w-0">
                      <input
                        autoFocus
                        value={editing.text}
                        maxLength={500}
                        aria-label="Edit todo"
                        onChange={(e) => setEditing({ id: item._id, text: e.target.value })}
                        onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                        className="flex-1 min-w-0 bg-white rounded-full px-3"
                      />
                      <button className={button}>Save</button>
                    </form>
                  ) : (
                    <>
                      <label className="flex flex-1 min-w-0 items-center gap-3">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0"
                          checked={item.isCompleted}
                          onChange={() => update(item._id, { isCompleted: !item.isCompleted })}
                        />
                        <span className={`wrap-anywhere min-w-0 ${item.isCompleted ? "line-through" : ""}`}>
                          {item.todo}
                        </span>
                      </label>
                      <div className="flex justify-end gap-2">
                        <button className={button} onClick={() => setEditing({ id: item._id, text: item.todo })}>
                          Edit
                        </button>
                        <button className={button} onClick={() => handleDelete(item._id)}>
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          {todos.length > 0 && (
            <div className="flex justify-between items-center mt-4">
              <span>{left} left</span>
              {left < todos.length && (
                <button onClick={clearCompleted} className="underline cursor-pointer">
                  Clear completed
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

export default App;
