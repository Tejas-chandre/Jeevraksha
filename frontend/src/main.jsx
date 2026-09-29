import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import "./App.css";
import "./styles/common/Brand.css";
import "./styles/common/Pages.css";
import "./styles/roles/Farmer.css";
import "./styles/roles/FarmerProfessional.css";
import "./styles/roles/FarmerUnifiedPolish.css";
import "./styles/roles/Paraveterinary.css";
import "./styles/roles/Veterinarian.css";
import "./styles/roles/Laboratory.css";
import "./styles/roles/Government.css";
import "./styles/roles/System.css";
import "./components/common/UnifiedProfileSettings.css";
import "./styles/common/ProfessionalFinish.css";

import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);