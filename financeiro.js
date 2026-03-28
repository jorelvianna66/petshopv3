const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function verFinanceiro() {
  console.log('\n--- 💰 RELATÓRIO DE PRODUTIVIDADE ---');
  
  try {
    // 1. Busca todos os agendamentos concluídos
    const concluidos = await prisma.booking.count({
      where: { status: 'Concluído' }
    });

    // 2. Busca todos os que ainda faltam fazer
    const pendentes = await prisma.booking.count({
      where: { status: 'Agendado' }
    });

    // 3. Vamos imaginar um valor médio de R$ 50,00 por banho
    const faturamentoEstimado = concluidos * 50;

    console.log(`
      ✅ Atendimentos Realizados: ${concluidos}
      ⏳ Atendimentos Pendentes: ${pendentes}
      -----------------------------------------
      💵 Faturamento Estimado: R$ ${faturamentoEstimado.toFixed(2)}
      -----------------------------------------
    `);

  } catch (err) {
    console.error("❌ Erro ao gerar financeiro:", err.message);
  } finally {
    await prisma.$disconnect();
  }
}

verFinanceiro();