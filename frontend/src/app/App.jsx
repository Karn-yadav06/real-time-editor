
import React, { useRef, useMemo, useState, useEffect } from "react";
import "./App.css";

import { Editor } from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import * as Y from "yjs";
import { SocketIOProvider } from "y-socket.io";

function App() {
  const editorRef = useRef(null);
  const bindingRef = useRef(null);

  // User name
  const [userName, setUserName] = useState(() => {
    return new URLSearchParams(window.location.search).get("userName") || "";
  });

  // Connected users
  const [users, setUsers] = useState([]);

  // Yjs document
  const ydoc = useMemo(() => new Y.Doc(), []);

  // Shared text
  const ytext = useMemo(() => {
    return ydoc.getText("monaco");
  }, [ydoc]);

  // Monaco editor mount
  const handleMount = (editor) => {
    editorRef.current = editor;

    const model = editor.getModel();

    if (!model) return;

    bindingRef.current = new MonacoBinding(
      ytext,
      model,
      new Set([editor])
    );
  };

  // Join user
  const handleJoin = (e) => {
    e.preventDefault();

    const name = e.target.userName.value.trim();

    if (!name) return;

    setUserName(name);

    window.history.pushState(
      {},
      "",
      "?userName=" + encodeURIComponent(name)
    );
  };

  // Socket connection and awareness
  useEffect(() => {
    if (!userName) return;

    const provider = new SocketIOProvider(
      "/",
      "Monaco",
      ydoc,
      {
        autoconnect: true,
      }
    );

    // Set current user
    provider.awareness.setLocalStateField("user", {
      username: userName,
    });

    // Update connected users
    const updateUsers = () => {
      const states = Array.from(
        provider.awareness.getStates().values()
      );

      setUsers(
        states
          .filter((state) => state?.user?.username)
          .map((state) => state.user)
      );
    };

    updateUsers();

    provider.awareness.on("change", updateUsers);

    // Before unload
    const handleBeforeUnload = () => {
      provider.awareness.setLocalStateField("user", null);
    };

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    // Cleanup
    return () => {
      provider.awareness.off("change", updateUsers);

      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );

      provider.disconnect();
    };

  }, [userName, ydoc]);

  // Destroy Monaco binding
  useEffect(() => {
    return () => {
      bindingRef.current?.destroy();
    };
  }, []);

  // Join screen
  if (!userName) {
    return (
      <main className="h-screen w-full bg-gray-950 flex justify-center items-center p-4">

        <form
          onSubmit={handleJoin}
          className="flex flex-col gap-4"
        >
          <input
            type="text"
            placeholder="Enter Your Name"
            className="p-2 rounded-lg bg-gray-800 text-white"
            name="userName"
            required
          />

          <button
            type="submit"
            className="p-2 rounded-lg bg-amber-50 text-gray-950 font-bold"
          >
            Join
          </button>

        </form>

      </main>
    );
  }

  // Main editor screen
  return (
    <main className="h-screen w-full bg-gray-950 flex gap-4 p-4">

      {/* Users Sidebar */}
      <aside className="h-full w-1/4 bg-amber-50 rounded-lg">

        <h2 className="text-gray-950 font-bold text-lg p-4">
          Users ({users.length})
        </h2>

        <ul className="p-4">

          {users.map((user, index) => (
            <li
              key={index}
              className="p-2 bg-gray-800 text-white rounded mb-2"
            >
              {user.username}
            </li>
          ))}

        </ul>

      </aside>

      {/* Monaco Editor */}
      <section className="w-3/4 bg-neutral-800 rounded-lg overflow-hidden">

        <Editor
          height="100%"
          language="javascript"
          theme="vs-dark"
          defaultValue="// Write your code here"
          onMount={handleMount}
        />

      </section>

    </main>
  );
}

export default App;
