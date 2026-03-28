const { PrismaClient } = require('@prisma/client');
const readline = require('readline');
const prisma = new PrismaClient();

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function gerenciar() {
  console.log('\n--- 🛠️ GESTÃO DE ATENDIMENTOS ---');
  
  try {
    // 1. Lista os agendamentos "Pendentes" com um ID para você escolher
    const agendamentos = await prisma.booking.findMany({
      where: { status: 'Agendado' },
      include: { pet: true }
    });

    if (agendamentos.length === 0) {
      console.log('📭 Não há agendamentos pendentes.');
      return;
    }

    agendamentos.forEach(a => {
      console.log(`[ID: ${a.id}] Pet: ${a.pet.name} | Serviço: ${a.service}`);
    });

    // 2. Pergunta qual ID você quer mexer
    const idEscolhido = await question('\nDigite o ID do agendamento para concluir (ou "0" para sair): ');

    if (idEscolhido === '0') return;

    // 3. Atualiza o status no Banco de Dados
    await prisma.booking.update({
      where: { id: parseInt(idEscolhido) },
      data: { status: 'Concluído' }
    });

    console.log(`\n✅ SUCESSO! Atendimento ${idEscolhido} marcado como CONCLUÍDO.`);

  } catch (err) {
    console.error("❌ Erro:", err.message);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

gerenciar();