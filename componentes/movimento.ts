import { useEffect, type RefObject } from "react";

const entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
/** Movimento das prévias, ligado por atributos:
 *  data-r entra ao aparecer · data-p foto que desliza (--p de -1 a 1) · data-f frase que acende palavra por palavra ·
 *  data-h faixa que anda de lado enquanto a página desce · data-troca lista que troca a foto · data-segue foto que segue o mouse · data-ima botão que puxa para o mouse */
export function useMovimento(raiz: RefObject<HTMLElement | null>, chave: string) {
  useEffect(() => {
    const el = raiz.current; if (!el) return;
    const todos = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    const parado = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover) and (pointer: fine)").matches, largo = matchMedia("(min-width: 900px)");
    const listas = todos("[data-troca]"), solta: (() => void)[] = [];
    const ouvir = <K extends keyof HTMLElementEventMap>(a: HTMLElement, k: K, f: (e: HTMLElementEventMap[K]) => void) => { a.addEventListener(k, f); solta.push(() => a.removeEventListener(k, f)); };
    const mostrar = (l: HTMLElement, i: number) => { if (l.dataset.on === `${i}`) return; l.dataset.on = `${i}`; const fotos = l.querySelectorAll<HTMLElement>("[data-foto]"); fotos.forEach((f, n) => f.classList.toggle("on", n === i % fotos.length)); l.querySelectorAll<HTMLElement>("[data-i]").forEach((x, n) => x.classList.toggle("on", n === i)); };
    listas.forEach((l) => { mostrar(l, 0); if (mouse) l.querySelectorAll<HTMLElement>("[data-i]").forEach((x, n) => ouvir(x, "pointerenter", () => mostrar(l, n))); });
    if (parado) { el.classList.add("parado"); return () => { el.classList.remove("parado"); solta.forEach((f) => f()); }; }

    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("v"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    todos("[data-r]").forEach((x) => io.observe(x));
    const fotos = todos("[data-p]"), frases = todos("[data-f]").map((f) => ({ f, w: [...f.children] as HTMLElement[] })), faixas = todos("[data-h]").map((s) => ({ s, t: s.querySelector<HTMLElement>("[data-trilho]")! }));
    const medir = () => { for (const { s, t } of faixas) { t.style.transform = ""; s.style.height = largo.matches ? `${t.scrollWidth - t.clientWidth + innerHeight}px` : ""; } passo(); };
    let quadro = 0;
    function passo() {
      quadro = 0; const vh = innerHeight;
      for (const f of fotos) { const r = f.getBoundingClientRect(); if (r.bottom > -vh && r.top < vh * 2) f.style.setProperty("--p", entre((r.top + r.height / 2 - vh / 2) / vh, -1, 1).toFixed(4)); }
      for (const { f, w } of frases) { const r = f.getBoundingClientRect(), n = entre((vh * 0.88 - r.top) / (r.height + vh * 0.38), 0, 1) * w.length; w.forEach((x, i) => { x.style.opacity = `${entre(n - i, 0.16, 1)}`; }); }
      if (largo.matches) for (const { s, t } of faixas) { const r = s.getBoundingClientRect(), m = r.height - vh; t.style.transform = `translate3d(${(-entre(-r.top / (m || 1), 0, 1) * (t.scrollWidth - t.clientWidth)).toFixed(1)}px,0,0)`; }
      if (!mouse) for (const l of listas) { let perto = 0, d = Infinity; l.querySelectorAll<HTMLElement>("[data-i]").forEach((x, i) => { const r = x.getBoundingClientRect(), y = Math.abs(r.top + r.height / 2 - vh * 0.6); if (y < d) { d = y; perto = i; } }); mostrar(l, perto); }
    }
    const rolar = () => { quadro ||= requestAnimationFrame(passo); };
    if (mouse) {
      todos("[data-ima]").forEach((b) => { ouvir(b, "pointermove", (e) => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.28}px`; }); ouvir(b, "pointerleave", () => { b.style.translate = ""; }); });
      todos("[data-segue]").forEach((l) => { const q = l.querySelector<HTMLElement>("[data-quadro]")!; ouvir(l, "pointermove", (e) => { const r = l.getBoundingClientRect(); q.style.setProperty("--x", `${e.clientX - r.left}px`); q.style.setProperty("--y", `${e.clientY - r.top}px`); }); });
    }
    addEventListener("scroll", rolar, { passive: true }); addEventListener("resize", medir); medir(); document.fonts?.ready.then(medir);
    return () => { io.disconnect(); cancelAnimationFrame(quadro); removeEventListener("scroll", rolar); removeEventListener("resize", medir); solta.forEach((f) => f()); };
  }, [raiz, chave]);
}
