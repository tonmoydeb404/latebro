import React from "react"
import ReactDOM from "react-dom/client"
import { PageBridgeProvider } from "@workspace/tools/lib/page-bridge"
import { extensionBridge } from "../../lib/page-bridge"
import App from "./app"
import "./style.css"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <PageBridgeProvider bridge={extensionBridge}>
      <App />
    </PageBridgeProvider>
  </React.StrictMode>
)
