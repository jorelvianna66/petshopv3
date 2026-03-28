const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function verAgendaAtiva() {
  console.log('\n--- 📋 PRÓXIMOS ATENDIMENTOS (PENDENTES) ---');
  
  try {
    const agendamentos = await prisma.booking.findMany({
      where: { 
        status: 'Agendado' // 👈 O SEGREDO: Só mostra quem não foi concluído ainda
      },
      include: {
        pet: {
          include: {
            owner: true
          }
        }
      },
      orderBy: {
        date: 'asc'
      }
    });

    if (agendamentos.length === 0) {
      console.log('✅ Tudo limpo! Não há mais atendimentos para agora.');
      return;
    }

    agendamentos.forEach(reserva => {
      const dataFormatada = reserva.date.toLocaleString('pt-BR');
      console.log(`
      ⏰ Horário: ${dataFormatada}
      🐾 Pet: ${reserva.pet.name}
      👤 Dono: ${reserva.pet.owner.name}
      ✂️ Serviço: ${reserva.service}
      🆔 ID para Gestão: ${reserva.id}
      -----------------------------------------`);
    });

  } catch (err) {
    console.error("❌ Erro ao ler agenda:", err.message);
  } finally {
    await prisma.$disconnect();
  }
}

verAgendaAtiva();