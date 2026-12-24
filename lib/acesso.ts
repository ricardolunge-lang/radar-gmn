import { NextResponse } from "next/server";
/** No ar, nada roda sem senha: a busca usa a cota do Google do dono. */
export function semSenha() {
  return (process.env.GOOGLE_PLACES_API_KEY || process.env.VERCEL) && !process.env.APP_SENHA
    ? NextResponse.json({ erro: "Defina a variável APP_SENHA no Vercel antes de usar." }, { status: 503 }) : null;
}
