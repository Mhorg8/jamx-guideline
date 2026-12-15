"use client";
import { Button } from "@heroui/react";
import { useState } from "react";

export function CopyExample({ title, code }: { title: string; code: string }) {
  const [message, setMessage] = useState("");
  return <section className="panel"><div className="bar split"><h2>{title}</h2>
    <Button variant="secondary" onPress={async () => {
      try { await navigator.clipboard.writeText(code); setMessage("کپی شد."); }
      catch { setMessage("متن را انتخاب و دستی کپی کنید."); }
    }}>کپی کد</Button></div>
    <pre className="example" dir="ltr"><code>{code}</code></pre><span role="status">{message}</span>
  </section>;
}
