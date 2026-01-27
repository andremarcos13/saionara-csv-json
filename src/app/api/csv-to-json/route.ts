import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge'; // Para deploy rápido na Vercel

// Função para arredondar números e evitar problemas de precisão de ponto flutuante
function roundToDecimal(num: number, decimals: number = 3): number {
  // Se o número for muito próximo de zero, retorna 0
  if (Math.abs(num) < 1e-10) {
    return 0;
  }
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(num * factor) / factor;
  // Se após arredondar ficar muito próximo de zero, retorna 0
  return Math.abs(rounded) < 1e-10 ? 0 : rounded;
}

function parseValue(str: string): number {
  // Remove % e troca vírgula por ponto
  const clean = str.replace('%', '').replace(',', '.');
  const num = parseFloat(clean) / 100;
  // Arredonda para evitar problemas de precisão
  return roundToDecimal(num, 3);
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get('file') as File;
  const distribuidor = formData.get('distribuidor') as string || 'BRAZMAX / BA';
  const envelope = formData.get('envelope') as string || 'CONTRATADO';

  if (!file) {
    return NextResponse.json({ error: 'Arquivo não enviado.' }, { status: 400 });
  }

  const text = await file.text();
  // Detecta delimitador (padrão ;)
  const lines = text.split(/\r?\n/).filter(Boolean);
  const delimiter = lines[0].includes(';') ? ';' : ',';
  const [header, ...rows] = lines;
  const [mbCol, feeCol] = header.split(delimiter).map(h => h.trim().toLowerCase());

  if (mbCol !== 'mb' || feeCol !== 'fee') {
    return NextResponse.json({ error: 'Cabeçalho do CSV deve ser: mb;fee' }, { status: 400 });
  }

  const itens = rows.map(row => {
    const [mb, fee] = row.split(delimiter).map(s => s.trim());
    return {
      mb: parseValue(mb),
      fee: parseValue(fee)
    };
  });

  // Retorna no formato esperado com distribuidor, envelope e itens
  return NextResponse.json({
    distribuidor,
    envelope,
    itens
  });
} 