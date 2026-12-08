import { useMemo, useState } from "react";
import { CODE_FILES, PIPELINE_STEPS } from "@/lib/pythonCode";
import { downloadBlob } from "@/lib/download";
import { Chip, Panel, Reveal } from "@/components/ui";
import { Check, Copy, Download, FileCode2, Terminal } from "lucide-react";

const KEYWORDS = new Set([
  "def", "class", "return", "if", "elif", "else", "for", "while", "in", "not", "and", "or",
  "import", "from", "as", "with", "try", "except", "finally", "lambda", "None", "True", "False",
  "pass", "break", "continue", "yield", "global", "raise", "assert", "is", "print", "range",
  "len", "int", "float", "str", "list", "dict", "set", "tuple", "sum", "abs", "max", "min", "round", "zip", "enumerate", "sorted", "np",
]);

const TOKEN = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+\.?\d*(?:e[+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([^\sA-Za-z0-9_]+)/g;

function highlight(code: string) {
  const out: { text: string; cls: string }[] = [];
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code))) {
    const [full, comment, str, num, word, punct] = m;
    if (comment) out.push({ text: full, cls: "text-slate-500 italic" });
    else if (str) out.push({ text: full, cls: "text-amber-300" });
    else if (num) out.push({ text: full, cls: "text-fuchsia-300" });
    else if (word) {
      if (KEYWORDS.has(word)) out.push({ text: full, cls: "text-cyan2 font-semibold" });
      else if (/^[A-Z]/.test(word)) out.push({ text: full, cls: "text-emerald-300" });
      else out.push({ text: full, cls: "text-slate-200" });
    } else if (punct) out.push({ text: full, cls: "text-slate-500" });
  }
  return out;
}

export default function CodeShowcase() {
  const [active, setActive] = useState(CODE_FILES[0].id);
  const [copied, setCopied] = useState(false);
  const file = CODE_FILES.find((f) => f.id === active)!;
  const tokens = useMemo(() => highlight(file.code), [file]);
  const lines = file.code.split("\n").length;

  return (
    <div className="space-y-6">
      {/* pipeline */}
      <Reveal>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PIPELINE_STEPS.map((s, i) => (
            <div key={s.n} className="glass glass-hover group relative overflow-hidden rounded-2xl p-4" style={{ animationDelay: `${i * 70}ms` }}>
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-spot/25 to-cyan2/10 font-black text-spot"
                  style={{ boxShadow: "inset 0 0 0 1px rgba(30,215,96,.3)" }}>
                  {s.n}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{s.title}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{s.detail}</div>
                </div>
              </div>
              <div className="absolute -right-8 -bottom-8 h-24 w-24 rounded-full bg-spot/10 blur-2xl transition group-hover:bg-cyan2/20" />
            </div>
          ))}
        </div>
      </Reveal>

      {/* code browser */}
      <Reveal>
        <Panel glow="magenta" className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3">
            <Terminal size={14} className="text-magenta" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase">source</span>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              {CODE_FILES.map((f) => (
                <Chip key={f.id} active={f.id === active} onClick={() => setActive(f.id)} color="#f0338c">
                  {f.id === "reqs" ? "requirements" : f.name.replace(/^0\d_/, "").replace(".py", "")}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-black/25 px-4 py-2.5">
            <FileCode2 size={13} className="text-spot" />
            <span className="font-mono text-[11px] text-white">{file.name}</span>
            <span className="text-[10px] text-slate-500">{lines} lines</span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(file.code);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-[10px] font-bold text-slate-300 transition hover:border-spot/50 hover:text-spot"
              >
                {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? "copied" : "copy"}
              </button>
              <button
                onClick={() => downloadBlob(file.code, file.name, "text/x-python")}
                className="flex items-center gap-1.5 rounded-lg border border-spot/40 bg-spot/10 px-2.5 py-1.5 text-[10px] font-bold text-spot transition hover:bg-spot/20"
              >
                <Download size={11} /> download
              </button>
            </div>
          </div>

          <p className="px-4 py-3 text-[11px] leading-relaxed text-slate-400">{file.blurb}</p>

          <div className="max-h-[560px] overflow-auto bg-[#05070e]">
            <pre className="flex text-[11px] leading-[1.65]">
              <code className="sticky left-0 shrink-0 border-r border-white/6 bg-[#05070e] px-3 py-4 text-right font-mono text-slate-700 select-none">
                {new Array(lines).fill(0).map((_, i) => <div key={i}>{i + 1}</div>)}
              </code>
              <code className="px-4 py-4 font-mono whitespace-pre">
                {tokens.map((t, i) => (
                  <span key={i} className={t.cls}>{t.text}</span>
                ))}
              </code>
            </pre>
          </div>
        </Panel>
      </Reveal>

      <Reveal>
        <div className="glass flex flex-wrap items-center gap-4 rounded-3xl px-5 py-4">
          <div className="flex-1">
            <div className="text-sm font-bold text-white">Grab the whole project</div>
            <div className="text-[11px] text-slate-400">
              6 Python modules + the 650 × 23 CSV + requirements — everything you need to run `python 01_build_dataset.py` onwards.
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {CODE_FILES.map((f) => (
              <button
                key={f.id}
                onClick={() => downloadBlob(f.code, f.name, f.id === "reqs" ? "text/plain" : "text/x-python")}
                className="rounded-xl border border-white/12 bg-white/5 px-3 py-2 font-mono text-[10px] text-slate-300 transition hover:border-cyan2/60 hover:text-cyan2"
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
