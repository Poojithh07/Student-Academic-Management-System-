
import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [serverStatus, setServerStatus] = useState("Checking...");
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkBackend() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/health"
        );

        if (!response.ok) {
          throw new Error("Backend request failed");
        }

        const data = await response.json();
        setServerStatus(data.status);
      } catch (err) {
        setError(err.message);
        setServerStatus("Unavailable");
      }
    }

    checkBackend();
  }, []);

  return (
    <main>
      <h1>Student Academic Management System</h1>
      <p>Welcome to SAMS</p>

      <h2>Backend Connection</h2>
      <p>Status: {serverStatus}</p>

      {error && <p>Error: {error}</p>}
    </main>
  );
}

export default App;