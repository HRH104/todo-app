import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

export default function App() {
  // Load + persist tasks
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem("tasks");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [input, setInput] = useState("");
  const [removingIds, setRemovingIds] = useState(() => new Set());

  // Keep track of delete timeouts to avoid leaks
  const timeoutsRef = useRef({});

  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    return () => {
      // Cleanup any pending delete animations
      Object.values(timeoutsRef.current).forEach(clearTimeout);
      timeoutsRef.current = {};
    };
  }, []);

  const addTask = () => {
    const text = input.trim();
    if (!text) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setTasks((prev) => [...prev, { id, text, completed: false }]);
    setInput("");
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const deleteTask = (id) => {
    // Trigger CSS fade-out by adding 'removing' class
    setRemovingIds((prev) => new Set(prev).add(id));

    // After animation, remove from state
    const timeout = setTimeout(() => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      delete timeoutsRef.current[id];
    }, 300); // matches CSS fadeOut duration

    timeoutsRef.current[id] = timeout;
  };

  const onInputKeyDown = (e) => {
    if (e.key === "Enter") addTask();
  };

  const completedCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );

  const taskCountLabel = useMemo(() => {
    const total = tasks.length;
    const plural = total !== 1 ? "s" : "";
    const completed = completedCount > 0 ? ` (${completedCount} completed)` : "";
    return `${total} task${plural}${completed}`;
  }, [tasks.length, completedCount]);

  return (
    <div className="container">
      {/* Header */}
      <div className="header">
        <h1 className="title">My Tasks</h1>
        <p className="subtitle">Stay organized and productive</p>
      </div>

      {/* Input block */}
      <div className="input-container">
        <div className="input-wrapper">
          <input
            type="text"
            className="task-input"
            placeholder="Add a new task..."
            id="taskInput"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onInputKeyDown}
          />
          <button className="add-btn" onClick={addTask}>
            Add Task
          </button>
        </div>
      </div>

      {/* Tasks list */}
      <div className="tasks-container">
        <div className="tasks-header">
          <h2 className="tasks-title">Today's Tasks</h2>
          <span className="task-count" id="taskCount">
            {taskCountLabel}
          </span>
        </div>

        <div id="tasksList">
          {tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <div className="empty-text">No tasks yet</div>
              <div className="empty-subtext">
                Add your first task above to get started
              </div>
            </div>
          ) : (
            tasks.map((task) => {
              const isRemoving = removingIds.has(task.id);
              return (
                <div
                  key={task.id}
                  data-task-id={task.id}
                  className={[
                    "task-item",
                    task.completed ? "completed" : "",
                    isRemoving ? "removing" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div
                    className={[
                      "task-checkbox",
                      task.completed ? "checked" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    role="checkbox"
                    aria-checked={task.completed}
                    tabIndex={0}
                    onClick={() => toggleTask(task.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ")
                        toggleTask(task.id);
                    }}
                  />
                  <div className="task-text">{task.text}</div>
                  <button
                    className="delete-btn"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.text}`}
                  >
                    Delete
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
