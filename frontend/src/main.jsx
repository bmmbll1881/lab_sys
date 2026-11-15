import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/base.css";
import "./styles/refinements.css";

createRoot(document.getElementById("root")).render(<App />);
