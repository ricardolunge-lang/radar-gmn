// Liga a página do sistema à extensão. Só existe em radar-gmn.vercel.app.
document.documentElement.dataset.brazaExt = chrome.runtime.getManifest().version;
addEventListener("message", (e) => {
  const m = e.data;
  if (e.source !== window || e.origin !== location.origin || m?.para !== "braza-ext" || typeof m.id !== "string") return;
  const dizer = (x) => postMessage({ de: "braza-ext", id: m.id, ...x }, location.origin);
  let porta; try { porta = chrome.runtime.connect({ name: "trabalho" }); } catch { return dizer({ fim: true, erro: "A extensão foi atualizada. Recarregue esta página." }); }
  let fim = false;
  porta.onMessage.addListener((x) => { if (x.fim) fim = true; dizer(x); });
  porta.onDisconnect.addListener(() => { if (!fim) dizer({ fim: true, erro: "A extensão parou no meio. Tente de novo." }); });
  porta.postMessage({ tipo: m.tipo, ...m.dados });
});
