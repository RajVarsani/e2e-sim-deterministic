import { useEffect, useState } from "react";
import { api } from "./api";
import { REDIRECT_URI } from "./CrmPanel";
import { Link, navigate } from "./router";

export default function CrmCallback() {
  const [msg, setMsg] = useState("Connecting to CRM...");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const code = p.get("code");
    if (p.get("error") === "access_denied") { setFailed(true); setMsg("CRM connection was cancelled."); return; }
    if (p.get("error") || !code || p.get("state") !== sessionStorage.getItem("crm_state")) { setFailed(true); setMsg("CRM connection failed"); return; }
    api("/crm/connect", { method: "POST", body: { code, redirectUri: REDIRECT_URI } })
      .then(() => navigate("/", true))
      .catch(() => { setFailed(true); setMsg("CRM connection failed"); });
  }, []);
  return <main><p role="status">{msg}</p>{failed && <Link to="/">Back to inbox</Link>}</main>;
}
